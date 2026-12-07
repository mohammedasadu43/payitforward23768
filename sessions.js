// ===== Real session screens backed by Supabase (loaded before script.js) =====
// Overrides the prototype find/details/request/manage/offers screens with
// database-backed versions. Loaded AFTER script.js so these definitions win.

const TOPICS = ['Resume review', 'CV review', 'University enquiries', 'Interview prep', 'Other'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOTS = ['9:00 AM', '10:00 AM', '11:00 AM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'];

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

function topicToDate(day, slot) {
  // Next occurrence of `day` at the given clock time, in local time.
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const now = new Date();
  const target = days.indexOf(day);
  const m = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(slot);
  let hour = parseInt(m[1], 10) % 12;
  if (/pm/i.test(m[3])) hour += 12;
  const d = new Date(now);
  d.setHours(hour, parseInt(m[2], 10), 0, 0);
  let diff = (target - now.getDay() + 7) % 7;
  if (diff === 0 && d <= now) diff = 7;
  d.setDate(d.getDate() + diff);
  return d;
}

// ===== Browse sessions (real offers) =====
async function find() {
  const { data: offers } = await sb.from('offers')
    .select('*, profiles(full_name, program)')
    .eq('status', 'Open')
    .order('created_at', { ascending: false });

  const list = offers || [];
  const cards = list.map(o => `
    <div class="card">
      <div>
        <h3>${esc(o.profiles ? o.profiles.full_name : 'Student')}
          <span class="muted" style="font-weight:400">${o.profiles && o.profiles.program ? esc(o.profiles.program) : 'Algoma University'}</span></h3>
        <span class="pill">${esc(o.day)} ${esc(o.slot)}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
        <div><strong>${esc(o.topic)}</strong></div>
        <div class="muted">${o.blurb ? esc(o.blurb) : ''}</div>
      </div>
      <button class="btn ghost" onclick="openOffer(${o.id})">View details</button>
    </div>`).join('');

  return `
  <h1>Find a free session</h1>
  <p class="muted">Every session is 30 minutes. Pick one that fits your schedule and register.</p>
  ${cards || '<p>No sessions are posted right now. Check back soon.</p>'}
  <div class="row"><button class="btn ghost" onclick="go('myOffers')">Offer help instead</button></div>`;
}

async function openOffer(id) {
  const { data } = await sb.from('offers')
    .select('*, profiles(full_name, program, grad_year)').eq('id', id).single();
  state.offer = data;
  go('details');
}

async function details() {
  const o = state.offer;
  if (!o) return `<h1>Session</h1><p>That session is no longer available.</p>`;
  const at = topicToDate(o.day, o.slot);
  const soon = at <= new Date(Date.now() + 3600 * 1000);
  return `
  <button class="btn ghost" onclick="go('find')">Back to sessions</button>
  <h1 style="margin-top:20px">${esc(o.topic)}</h1>
  <p>With ${esc(o.profiles.full_name)}${o.profiles.program ? ', ' + esc(o.profiles.program) : ''}.</p>
  <span class="pill">${esc(o.day)} ${esc(o.slot)}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
  <h2>What to expect</h2>
  <p>${o.blurb ? esc(o.blurb) : 'A 30-minute one-to-one session with a fellow Algoma student.'}</p>
  <div class="row">
    ${soon
      ? '<button class="btn" disabled>Too late to register</button><span class="muted">Sessions need at least an hour\'s notice.</span>'
      : `<button class="btn" onclick="go('request')">Register for this session</button>`}
  </div>`;
}

function request() {
  const o = state.offer;
  return `
  <h1>Register for this session</h1>
  <div class="sum"><strong>${esc(o.profiles.full_name)}</strong>, ${esc(o.day)} ${esc(o.slot)}<br>
    <span class="muted">${esc(o.topic)} · 30 minutes · Free</span></div>
  <form onsubmit="return submitReq(event)" novalidate>
    <label for="n">Your name</label>
    <input id="n" value="${state.me ? esc(state.me.full_name) : ''}">
    <div class="err" id="en" role="alert"></div>
    <label for="e">Your email (for updates)</label>
    <input id="e" type="email" value="${state.me ? esc(state.me.email) : ''}">
    <div class="err" id="ee" role="alert"></div>
    <label for="q4">What would you like help with? (optional)</label>
    <textarea id="q4" rows="3" placeholder="For example: I need my CV checked before a co-op application."></textarea>
    <div class="row">
      <button class="btn" type="submit">Send registration</button>
      <button class="btn ghost" type="button" onclick="go('details')">Cancel</button>
    </div>
  </form>`;
}

function submitReq(ev) {
  ev.preventDefault();
  const name = document.getElementById('n').value.trim();
  const email = document.getElementById('e').value.trim();
  let ok = true;
  document.getElementById('en').textContent = name ? '' : (ok = false, 'Enter your name.');
  document.getElementById('ee').textContent = /^\S+@\S+\.\S+$/.test(email) ? '' : (ok = false, 'Enter a valid email.');
  if (!ok) return false;

  const o = state.offer;
  const at = topicToDate(o.day, o.slot);
  sb.from('bookings').insert({
    offer_id: o.id, helper_id: o.helper_id,
    student_id: state.me ? state.me.id : null,
    student_name: name, student_email: email,
    note: document.getElementById('q4').value.trim() || null,
    session_at: at.toISOString(), status: 'Requested'
  }).then(({ error }) => {
    if (error) { document.getElementById('ee').textContent = error.message; return; }
    if (o.helper_id !== (state.me && state.me.id)) {
      notify(o.helper_id,
        name + ' registered for your ' + o.topic + ' session on ' + o.day + ' at ' + o.slot + '.', 'received');
    }
    state.booked = { name, at, o };
    go('booked');
  });
  return false;
}

function booked() {
  const b = state.booked;
  return `
  <div class="check" aria-hidden="true">✓</div>
  <h1>Registration sent</h1>
  <p>${esc(b.name)}, your request for ${esc(b.o.day)} at ${esc(b.o.slot)} with ${esc(b.o.profiles.full_name)} has been sent.
  You will get an email once it is accepted or declined.</p>
  <div class="sum"><strong>What happens next</strong><br>
    <span class="muted">The senior accepts or rejects your request. You can cancel or reschedule up to one hour before the session.</span></div>
  <div class="row"><button class="btn" onclick="go('manage')">My sessions</button>
    <button class="btn ghost" onclick="go('home')">Go home</button></div>`;
}

// ===== My sessions (as a student) =====
async function manage() {
  if (!state.me) return `<h1>My sessions</h1><p>Please log in.</p><div class="row"><button class="btn" onclick="go('login')">Log in</button></div>`;
  const { data } = await sb.from('bookings')
    .select('*, offers(day, slot, topic, helper_id, profiles(full_name))')
    .eq('student_id', state.me.id)
    .order('session_at', { ascending: false });

  const list = data || [];
  const cards = list.map(b => {
    const o = b.offers || {};
    const helper = o.profiles ? o.profiles.full_name : 'a student';
    const soon = new Date(b.session_at).getTime() - Date.now() < 3600 * 1000;
    const done = b.status === 'Completed';
    const cancelled = b.status === 'Cancelled' || b.status === 'Rejected';
    let btns = '';
    if (b.status === 'Accepted' || b.status === 'Requested') {
      btns = soon
        ? '<span class="muted">You can no longer change this session.</span>'
        : `<button class="btn ghost" onclick="editBooking(${b.id})">Reschedule</button>
           <button class="btn ghost" onclick="cancelBooking(${b.id})">Cancel</button>`;
    }
    if (done && !b.rated_by_me) {
      btns += `<button class="btn" onclick="rateBooking(${b.id})">Rate this session</button>`;
    }
    return `<div class="card col${cancelled ? ' dim' : ''}">
      <div><h3>${esc(o.topic || 'Session')}</h3>
        <span class="pill">${esc(o.day || '')} ${esc(o.slot || '')}</span>
        <span class="pill status ${cancelled ? 'bad' : ''}">${esc(b.status)}</span>
        <div class="muted">With ${esc(helper)}</div></div>
      <div class="row" style="margin:0">${btns}
        ${done ? `<button class="btn ghost" onclick="viewProfile('${o.helper_id}')">View profile</button>` : ''}</div>
    </div>`;
  }).join('');

  return `
  <h1>My sessions</h1>
  <p class="muted">Sessions you have registered for. You can reschedule or cancel up to one hour before.</p>
  ${cards || '<p>You have not registered for any sessions yet.</p><div class="row"><button class="btn" onclick="go(\'find\')">Find a session</button></div>'}
  <div class="row"><button class="btn ghost" onclick="go('received')">Sessions people booked with me</button></div>`;
}

async function cancelBooking(id) {
  await sb.from('bookings').update({ status: 'Cancelled' }).eq('id', id);
  go('manage');
}

async function editBooking(id) {
  state.editId = id;
  const { data } = await sb.from('offers').select('*, profiles(full_name)').eq('status', 'Open');
  state.editOptions = data || [];
  go('reschedule');
}

function reschedule() {
  const opts = state.editOptions || [];
  return `
  <h1>Reschedule</h1>
  <p class="muted">Pick another open session. Changes must be made at least an hour ahead.</p>
  <label for="rs">New session</label>
  <select id="rs">${opts.map(o =>
    `<option value="${o.id}">${esc(o.profiles.full_name)} — ${esc(o.day)} ${esc(o.slot)} — ${esc(o.topic)}</option>`).join('')}</select>
  <div class="row"><button class="btn" onclick="saveReschedule()">Save change</button>
    <button class="btn ghost" onclick="go('manage')">Cancel</button></div>`;
}

async function saveReschedule() {
  const id = parseInt(document.getElementById('rs').value, 10);
  const o = state.editOptions.find(x => x.id === id);
  const at = topicToDate(o.day, o.slot);
  await sb.from('bookings').update({
    offer_id: o.id, helper_id: o.helper_id, session_at: at.toISOString(), status: 'Requested'
  }).eq('id', state.editId);
  await notify(o.helper_id,
    `A student moved their session to your ${o.topic} slot on ${o.day} at ${o.slot}.`, 'received');
  go('manage');
}

// ===== Sessions people booked with me (as a helper) =====
async function received() {
  if (!state.me) return `<h1>Sessions</h1><p>Please log in.</p>`;
  const { data } = await sb.from('bookings')
    .select('*').eq('helper_id', state.me.id)
    .order('session_at', { ascending: false });
  const list = data || [];
  const cards = list.map(b => {
    const soon = new Date(b.session_at).getTime() - Date.now() < 3600 * 1000;
    let btns = '';
    if (b.status === 'Requested') {
      btns = `<button class="btn" onclick="respondBooking(${b.id},'Accepted')">Accept</button>
              <button class="btn ghost" onclick="respondBooking(${b.id},'Rejected')">Reject</button>`;
    } else if (b.status === 'Accepted') {
      btns = soon ? '' : `<button class="btn ghost" onclick="respondBooking(${b.id},'Cancelled')">Cancel</button>`;
      btns += b.completed_by_helper
        ? '<span class="muted">You marked this complete. Waiting for the student.</span>'
        : `<button class="btn" onclick="markComplete(${b.id},'helper')">Mark completed</button>`;
    } else if (b.status === 'Completed') {
      btns = `<button class="btn ghost" onclick="rateBooking(${b.id})">Rate this student</button>`;
    }
    return `<div class="card col${b.status === 'Rejected' || b.status === 'Cancelled' ? ' dim' : ''}">
      <div><h3>${esc(b.student_name)}</h3>
        <span class="pill">${new Date(b.session_at).toLocaleString()}</span>
        <span class="pill status ${b.status === 'Rejected' ? 'bad' : ''}">${esc(b.status)}</span>
        <div class="muted">${esc(b.student_email)}</div>
        ${b.note ? `<div class="muted">Note: ${esc(b.note)}</div>` : ''}</div>
      <div class="row" style="margin:0">${btns}</div>
    </div>`;
  }).join('');
  return `
  <h1>Sessions booked with me</h1>
  <p class="muted">Accept or reject requests, and mark sessions complete once they happen.</p>
  ${cards || '<p>Nobody has booked a session with you yet.</p><div class="row"><button class="btn" onclick="go(\'offer\')">Post an offer</button></div>'}`;
}

async function respondBooking(id, status) {
  await sb.from('bookings').update({ status }).eq('id', id);
  if (status === 'Rejected' || status === 'Cancelled') {
    const { data: b } = await sb.from('bookings').select('student_id, student_name').eq('id', id).single();
    if (b && b.student_id) {
      await notify(b.student_id,
        `Your session request was ${status.toLowerCase()} by the senior. You can register for another slot.`, 'manage');
    }
  }
  go('received');
}

async function markComplete(id, side) {
  const field = side === 'helper' ? 'completed_by_helper' : 'completed_by_student';
  await sb.from('bookings').update({ [field]: true }).eq('id', id);
  const { data: b } = await sb.from('bookings').select('*').eq('id', id).single();
  const other = side === 'helper' ? b.student_id : b.helper_id;
  if (other) {
    await notify(other,
      side === 'helper'
        ? 'The senior marked your session as completed. Mark it complete on your side to confirm.'
        : 'The student marked your session as completed. Mark it complete on your side to confirm.',
      side === 'helper' ? 'manage' : 'received');
  }
  go(side === 'helper' ? 'received' : 'manage');
}

// ===== Ratings =====
async function rateBooking(id) {
  state.rateId = id;
  const { data: b } = await sb.from('bookings')
    .select('*, offers(profiles(full_name))').eq('id', id).single();
  state.rateTarget = b;
  go('rate');
}

function rate() {
  const b = state.rateTarget;
  const mine = state.me && state.me.id === b.helper_id;
  return `
  <h1>Rate this session</h1>
  <p class="muted">How was your session with ${esc(b.student_name)}?</p>
  <form onsubmit="return submitRating(event)">
    <fieldset><legend>Your rating</legend>
      ${[5, 4, 3, 2, 1].map(n =>
        `<label class="choice"><input type="radio" name="stars" value="${n}"> ${'★'.repeat(n)}${'☆'.repeat(5 - n)}</label>`).join('')}
      <div class="err" id="estars" role="alert"></div>
    </fieldset>
    <label for="rc">Anything to add? (optional)</label>
    <textarea id="rc" rows="3"></textarea>
    <div class="row"><button class="btn" type="submit">Submit rating</button>
      <button class="btn ghost" type="button" onclick="go('manage')">Skip</button></div>
  </form>`;
}

function submitRating(ev) {
  ev.preventDefault();
  const c = document.querySelector('input[name=stars]:checked');
  if (!c) { document.getElementById('estars').textContent = 'Choose a rating.'; return false; }
  const b = state.rateTarget;
  const mine = state.me.id === b.helper_id;
  sb.from('ratings').insert({
    booking_id: b.id,
    rater_id: state.me.id,
    ratee_id: mine ? b.student_id : b.helper_id,
    stars: parseInt(c.value, 10),
    comment: document.getElementById('rc').value.trim() || null
  }).then(() => go('manage'));
  return false;
}

// ===== Post an offer =====
function offer() {
  return `
  <h1>Offer 30 minutes of help</h1>
  <p>Share what you know with another Algoma student. Anyone can help anyone.</p>
  <form onsubmit="return submitOffer(event)" novalidate>
    <label for="od">Day</label>
    <select id="od"><option value="">Choose a day</option>
      ${DAYS.map(d => `<option>${d}</option>`).join('')}</select>
    <div class="err" id="eod" role="alert"></div>
    <label for="ot">Time</label>
    <select id="ot"><option value="">Choose a time</option>
      ${SLOTS.map(s => `<option>${s}</option>`).join('')}</select>
    <div class="err" id="eot" role="alert"></div>
    <label for="op">Topic</label>
    <select id="op">${TOPICS.map(t => `<option>${t}</option>`).join('')}</select>
    <label for="ob">What can you help with?</label>
    <textarea id="ob" rows="3" placeholder="For example: I can review your resume layout and bullet points."></textarea>
    <div class="row"><button class="btn" type="submit">Post my offer</button></div>
  </form>`;
}

function submitOffer(ev) {
  ev.preventDefault();
  const day = document.getElementById('od').value;
  const slot = document.getElementById('ot').value;
  let ok = true;
  document.getElementById('eod').textContent = day ? '' : (ok = false, 'Choose a day.');
  document.getElementById('eot').textContent = slot ? '' : (ok = false, 'Choose a time.');
  if (!ok) return false;
  sb.from('offers').insert({
    helper_id: state.me.id, day, slot,
    topic: document.getElementById('op').value,
    blurb: document.getElementById('ob').value.trim() || null
  }).then(({ error }) => {
    if (error) { document.getElementById('eod').textContent = error.message; return; }
    go('myOffers');
  });
  return false;
}

// ===== My offers =====
async function myOffers() {
  if (!state.me) return `<h1>My offers</h1><p>Please log in.</p>`;
  const { data } = await sb.from('offers').select('*').eq('helper_id', state.me.id)
    .order('created_at', { ascending: false });
  const list = data || [];
  const cards = list.map(o => `
    <div class="card col${o.status === 'Withdrawn' ? ' dim' : ''}">
      <div><h3>${esc(o.topic)}</h3>
        <span class="pill">${esc(o.day)} ${esc(o.slot)}</span>
        <span class="pill status ${o.status === 'Withdrawn' ? 'bad' : ''}">${esc(o.status)}</span>
        ${o.blurb ? `<div class="muted">${esc(o.blurb)}</div>` : ''}</div>
      <div class="row" style="margin:0">
        <button class="btn ghost" onclick="toggleOffer(${o.id},'${o.status === 'Paused' ? 'Open' : 'Paused'}')">
          ${o.status === 'Paused' ? 'Resume offer' : 'Pause offer'}</button>
        <button class="btn ghost" onclick="toggleOffer(${o.id},'Withdrawn')">Withdraw</button>
      </div>
    </div>`).join('');
  return `
  <h1>My offers</h1>
  <p class="muted">Sessions you are offering. Students register, and you accept or reject.</p>
  ${cards || '<p>You have not posted any offers yet.</p>'}
  <div class="row"><button class="btn" onclick="go('offer')">Post a new offer</button>
    <button class="btn ghost" onclick="go('received')">View bookings</button></div>`;
}

async function toggleOffer(id, status) {
  await sb.from('offers').update({ status }).eq('id', id);
  go('myOffers');
}
