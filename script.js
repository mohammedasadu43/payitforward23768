const SESSIONS = [
  {id:1, name:"Jordan M.", year:"Fourth-year student", day:"Tuesday",  time:"3:00 PM",  topic:"Resume clarity and layout", blurb:"I can help you make resume sections easier to read and suggest improvements to formatting."},
  {id:2, name:"Samira K.", year:"Third-year student",  day:"Thursday", time:"4:00 PM",  topic:"Bullet points",             blurb:"I can help you turn duties into short, clear bullet points."},
  {id:3, name:"Riley C.",  year:"Fourth-year student", day:"Saturday", time:"11:00 AM", topic:"Project descriptions",      blurb:"I can help you describe class and personal projects for a first resume."}
];

let state = {filter:"All days", sel:null, booking:null, offer:null, answers:null, bookings:[], nextId:1, editing:null, confirming:null, viewing:null,
               offers:[], nextOfferId:1, incoming:[], nextInId:1, withdrawing:null, openReq:null, msg:null,
               me:null, unread:0, notice:null, booked:null, editId:null, editOptions:null,
               rateId:null, rateTarget:null, viewProfile:null, viewStats:null, viewMedals:null};
const app = document.getElementById('app');

const NOTE = '<div class="note">These offers are fictional examples for prototype evaluation; they are not real appointments. Peer feedback is informal, not expert career advice.</div>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

async function go(view) {
  const screens = {home, find, details, request, questions, booked, manage, myOffers, incoming,
                   offer, offered, how, login, signup, dashboard, profile, received,
                   reschedule, rate, notifications};
  const fn = screens[view];
  if (!fn) { app.innerHTML = `<h1>Not available</h1><p>That screen does not exist yet.</p>`; return; }
  const html = await fn();
  app.innerHTML = html;
  window.scrollTo(0, 0);
  app.focus({preventScroll:true});
  if (typeof updateBadge === 'function') updateBadge();
}

function home() {
  return `
  <h1>Get a second set of eyes on your resume.</h1>
  <p>A student who has been there gives you a free 30-minute review of your resume's clarity and layout. Nothing is owed in return.</p>
  <div class="row">
    <button class="btn" onclick="go('find')">Find a free session</button>
    <button class="btn ghost" onclick="go('offer')">Offer 30 minutes of help</button>
  </div>
  ${NOTE}`;
}

function find() {
  const days = ["All days", ...new Set(SESSIONS.map(s => s.day))];
  const list = SESSIONS.filter(s => state.filter === "All days" || s.day === state.filter);
  return `
  <h1>Find a free resume session</h1>
  <p class="muted">Every session is 30 minutes. Pick a day or browse all sessions.</p>
  <div class="row">
    <div>
      <label for="day" style="margin:0 0 4px">Available day</label>
      <select id="day" onchange="state.filter=this.value;go('find')">
        ${days.map(d => `<option${d === state.filter ? ' selected' : ''}>${d}</option>`).join('')}
      </select>
    </div>
    <button class="btn ghost" style="align-self:flex-end" onclick="state.filter='All days';go('find')">Clear filter</button>
  </div>
  ${list.length ? list.map(s => `
    <div class="card">
      <div>
        <h3>${s.name} <span class="muted" style="font-weight:400">${s.year}</span></h3>
        <span class="pill">${s.day} ${s.time}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
        <div><strong>${s.topic}</strong></div>
        <div class="muted">${s.blurb}</div>
      </div>
      <button class="btn ghost" onclick="state.sel=${s.id};go('details')">View details</button>
    </div>`).join('')
    : '<p>No sessions on that day. Clear the filter to see all sessions.</p>'}
  ${NOTE}`;
}

function details() {
  const s = SESSIONS.find(x => x.id === state.sel);
  return `
  <button class="btn ghost" onclick="go('find')">Back to sessions</button>
  <h1 style="margin-top:20px">${s.topic}</h1>
  <p>With ${s.name}, ${s.year.toLowerCase()}.</p>
  <span class="pill">${s.day} ${s.time}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
  <h2>What to expect</h2>
  <p>${s.blurb} You do not need to upload a resume in this prototype.</p>
  <div class="row"><button class="btn" onclick="go('request')">Request this session</button></div>
  ${NOTE}`;
}

function request() {
  const s = SESSIONS.find(x => x.id === state.sel);
  return `
  <h1>Request this session</h1>
  <div class="sum"><strong>${s.name}</strong>, ${s.day} ${s.time}<br><span class="muted">${s.topic} · 30 minutes · Free</span></div>
  <form onsubmit="return submitReq(event)" novalidate>
    <label for="n">Your name</label>
    <input id="n" autocomplete="off"><div class="err" id="en" role="alert"></div>
    <label for="e">Your email</label>
    <input id="e" type="email" autocomplete="off"><div class="err" id="ee" role="alert"></div>
    <div class="row">
      <button class="btn" type="submit">Continue</button>
      <button class="btn ghost" type="button" onclick="go('details')">Cancel</button>
    </div>
  </form>
  <p class="muted">Use fictional details only. Nothing is sent.</p>`;
}

function submitReq(ev) {
  ev.preventDefault();
  const n = document.getElementById('n').value.trim();
  const e = document.getElementById('e').value.trim();
  let ok = true;
  document.getElementById('en').textContent = n ? '' : (ok = false, 'Enter your name.');
  document.getElementById('ee').textContent = /^\S+@\S+\.\S+$/.test(e) ? '' : (ok = false, 'Enter an email like name@example.com.');
  if (ok) { state.booking = {n, e}; go('questions'); }
  return false;
}

function questions() {
  const s = SESSIONS.find(x => x.id === state.sel);
  const opt = (name, items) => items.map((t, i) =>
    `<label class="choice"><input type="${name === 'q2' ? 'checkbox' : 'radio'}" name="${name}" value="${t}"> ${t}</label>`).join('');
  return `
  <p class="muted">Step 2 of 2 · ${s.name}, ${s.day} ${s.time}</p>
  <h1>Tell ${s.name.split(' ')[0]} what you need</h1>
  <p>A few quick questions so your volunteer can prepare. Questions 1 to 3 are required; the rest are optional.</p>
  <form onsubmit="return submitQs(event)" novalidate>
    <fieldset><legend>1. Where are you with your resume?</legend>
      ${opt('q1', ['I have not started', 'I have a first draft', 'I have a draft I want to polish'])}
      <div class="err" id="eq1" role="alert"></div></fieldset>
    <fieldset><legend>2. What are you unsure about? (choose any)</legend>
      ${opt('q2', ['Layout and spacing', 'Wording and bullet points', 'What to include', 'Length', 'Describing projects'])}
      <div class="err" id="eq2" role="alert"></div></fieldset>
    <fieldset><legend>3. What are you applying for?</legend>
      ${opt('q3', ['Internship or co-op', 'Campus or part-time job', 'Not sure yet'])}
      <div class="err" id="eq3" role="alert"></div></fieldset>
    <label for="q4">4. Describe your biggest doubt in a sentence (optional)</label>
    <textarea id="q4" rows="3" placeholder="For example: I am not sure my projects section is clear."></textarea>
    <label for="q5">5. Anything you want your volunteer to know? (optional)</label>
    <textarea id="q5" rows="2"></textarea>
    <div class="row">
      <button class="btn" type="submit">Confirm booking</button>
      <button class="btn ghost" type="button" onclick="go('request')">Back</button>
    </div>
  </form>
  <p class="muted">Use fictional answers only. Nothing is sent.</p>`;
}

function submitQs(ev) {
  ev.preventDefault();
  const one = n => { const c = document.querySelector(`input[name=${n}]:checked`); return c ? c.value : ''; };
  const many = n => [...document.querySelectorAll(`input[name=${n}]:checked`)].map(c => c.value);
  const a = {stage: one('q1'), doubts: many('q2'), goal: one('q3'),
             note: document.getElementById('q4').value.trim(), extra: document.getElementById('q5').value.trim()};
  let ok = true;
  document.getElementById('eq1').textContent = a.stage ? '' : (ok = false, 'Choose one option.');
  document.getElementById('eq2').textContent = a.doubts.length ? '' : (ok = false, 'Choose at least one option.');
  document.getElementById('eq3').textContent = a.goal ? '' : (ok = false, 'Choose one option.');
  if (ok) {
    state.answers = a;
    state.bookings.push({id: state.nextId++, sessionId: state.sel, name: state.booking.n, email: state.booking.e, answers: a, status: 'Requested'});
    go('booked');
  }
  return false;
}

function booked() {
  const s = SESSIONS.find(x => x.id === state.sel), b = state.booking;
  return `
  <div class="check" aria-hidden="true">✓</div>
  <h1>Request sent</h1>
  <p>${esc(b.n)}, your request for ${s.day} at ${s.time} with ${s.name} is confirmed. This is a simulation: no email was sent.</p>
  <div class="sum"><strong>Shared with your volunteer</strong><br>
    <span class="muted">Focus: ${esc(state.answers.doubts.join(', '))} · Applying for: ${esc(state.answers.goal)}</span></div>
  <div class="sum">
    <strong>Want to pass it on?</strong>
    <p style="margin:6px 0 12px">If you like, offer a free 30-minute session to another student. You can skip this; your session does not depend on it.</p>
    <button class="btn" onclick="go('offer')">Offer help</button>
    <button class="btn ghost" onclick="go('home')">Not now</button>
  </div>
  <div class="row"><button class="btn ghost" onclick="go('manage')">Manage my sessions</button></div>`;
}

function offer() {
  return `
  <h1>Offer 30 minutes of help</h1>
  <p>Share basic resume feedback with another student. This is optional and is not repayment for anything.</p>
  <form onsubmit="return submitOffer(event)" novalidate>
    <label for="on">Your name</label>
    <input id="on" autocomplete="off"><div class="err" id="eon" role="alert"></div>
    <label for="od">Day</label>
    <select id="od"><option value="">Choose a day</option><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select>
    <div class="err" id="eod" role="alert"></div>
    <label for="ot">Time</label>
    <select id="ot"><option value="">Choose a time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select>
    <div class="err" id="eot" role="alert"></div>
    <label for="op">Topic</label>
    <select id="op"><option>Resume clarity and layout</option><option>Bullet points</option><option>Project descriptions</option></select>
    <div class="row"><button class="btn" type="submit">Post my offer</button></div>
  </form>
  <p class="muted">Use fictional details only. Nothing is published.</p>`;
}

function submitOffer(ev) {
  ev.preventDefault();
  const v = id => document.getElementById(id).value.trim();
  let ok = true;
  [['on','Enter your name.'], ['od','Choose a day.'], ['ot','Choose a time.']].forEach(([id, msg]) => {
    document.getElementById('e' + id).textContent = v(id) ? '' : (ok = false, msg);
  });
  if (ok) { state.offer = {n:v('on'), d:v('od'), t:v('ot'), p:v('op')};
    state.offers.push({id: state.nextOfferId++, ...state.offer, status: 'Open'});
    go('offered'); }
  return false;
}

function offered() {
  const o = state.offer;
  return `
  <div class="check" aria-hidden="true">✓</div>
  <h1>Offer posted</h1>
  <p>Thank you, ${esc(o.n)}. Your offer of 30 minutes on ${o.d} ${o.t.toLowerCase()} for “${o.p}” is posted. This is a simulation: nothing was published.</p>
  <div class="row">
    <button class="btn" onclick="go('myOffers')">Manage my offers</button>
    <button class="btn ghost" onclick="go('find')">Find help</button>
    <button class="btn ghost" onclick="go('home')">Go home</button>
  </div>`;
}

function how() {
  return `
  <h1>How it works</h1>
  <h2>Get help</h2>
  <p>Browse free 30-minute sessions, open one that fits your schedule, and send a request.</p>
  <h2>Pass it on</h2>
  <p>Afterward you may offer the same kind of session to someone else. It is always optional. You never need to volunteer to receive help.</p>
  <h2>What this is not</h2>
  <p>Sessions are informal peer feedback, not expert career advice or a replacement for university career services.</p>
  ${NOTE}`;
}

go('home');
