// ===== Auth screens: signup, login, profile (loaded before script.js) =====

function signup() {
  return `
  <h1>Create your account</h1>
  <p class="muted">Use your Algoma University email to join. Anyone at Algoma can give or get help.</p>
  <form onsubmit="return doSignup(event)" novalidate>
    <label for="su-name">Full name</label>
    <input id="su-name" autocomplete="name"><div class="err" id="esu-name" role="alert"></div>
    <label for="su-email">Algoma email</label>
    <input id="su-email" type="email" placeholder="you@algomau.ca" autocomplete="email">
    <div class="err" id="esu-email" role="alert"></div>
    <label for="su-pass">Password</label>
    <input id="su-pass" type="password" autocomplete="new-password">
    <div class="err" id="esu-pass" role="alert"></div>
    <div class="row">
      <button class="btn" type="submit">Sign up</button>
      <button class="btn ghost" type="button" onclick="go('login')">I already have an account</button>
    </div>
  </form>
  <div class="note">Only @algomau.ca addresses can register. Your email is never shown to other students.</div>`;
}

async function doSignup(ev) {
  ev.preventDefault();
  const name = document.getElementById('su-name').value.trim();
  const email = document.getElementById('su-email').value.trim();
  const pass = document.getElementById('su-pass').value;
  let ok = true;
  document.getElementById('esu-name').textContent = name ? '' : (ok = false, 'Enter your full name.');
  document.getElementById('esu-email').textContent =
    isAlgomaEmail(email) ? '' : (ok = false, 'Please register with your Algoma University email (@algomau.ca).');
  document.getElementById('esu-pass').textContent =
    pass.length >= 6 ? '' : (ok = false, 'Use at least 6 characters.');
  if (!ok) return false;

  const res = await signUp(name, email, pass);
  if (res.error) { document.getElementById('esu-email').textContent = res.error; return false; }
  state.notice = res.needsConfirm
    ? 'Check your Algoma inbox for a confirmation link, then log in.'
    : 'Account created. Welcome!';
  go(res.needsConfirm ? 'login' : 'dashboard');
  return false;
}

function login() {
  const notice = state.notice
    ? `<div class="note" role="status" style="margin:0 0 16px">${esc(state.notice)}</div>` : '';
  state.notice = null;
  return `
  <h1>Log in</h1>
  ${notice}
  <form onsubmit="return doLogin(event)" novalidate>
    <label for="li-email">Algoma email</label>
    <input id="li-email" type="email" placeholder="you@algomau.ca" autocomplete="email">
    <label for="li-pass">Password</label>
    <input id="li-pass" type="password" autocomplete="current-password">
    <div class="err" id="eli" role="alert"></div>
    <div class="row">
      <button class="btn" type="submit">Log in</button>
      <button class="btn ghost" type="button" onclick="go('signup')">Create an account</button>
    </div>
  </form>`;
}

async function doLogin(ev) {
  ev.preventDefault();
  const email = document.getElementById('li-email').value.trim();
  const pass = document.getElementById('li-pass').value;
  const res = await signIn(email, pass);
  if (res.error) { document.getElementById('eli').textContent = res.error; return false; }
  await loadMe();
  go('dashboard');
  return false;
}

async function doLogout() {
  await signOut();
  state.me = null;
  go('home');
}

async function loadMe() {
  state.me = await currentProfile();
  state.unread = await unreadCount();
  return state.me;
}

function profile() {
  const p = state.viewProfile || state.me;
  if (!p) return `<h1>Profile</h1><p>Not signed in.</p>`;
  const stats = state.viewStats || {};
  const medals = ['Bronze', 'Silver', 'Gold', 'Platinum'];
  const earned = state.viewMedals || [];
  const medalRow = medals.map(m => {
    const got = earned.some(a => a.medal === m);
    return `<span class="medal${got ? ' earned' : ''}">${m}</span>`;
  }).join('');
  const stars = stats.avg_rating
    ? `${Number(stats.avg_rating).toFixed(1)} ★ <span class="muted">(${stats.rating_count} rating${stats.rating_count === 1 ? '' : 's'})</span>`
    : '<span class="muted">No ratings yet</span>';
  return `
  <h1>${esc(p.full_name)}</h1>
  <p class="muted">${p.program ? esc(p.program) : 'Algoma University'}${p.grad_year ? ' · Class of ' + p.grad_year : ''}</p>
  <div class="sum">
    <strong>${esc(stats.helped_count || 0)}</strong> student${stats.helped_count === 1 ? '' : 's'} helped · ${stars}
  </div>
  <h2>Medals</h2>
  <div class="medals">${medalRow}</div>
  <p class="muted">Bronze 3 · Silver 10 · Gold 20 · Platinum 30 completed sessions.</p>
  ${state.me && state.me.id === p.id ? `
    <h2>Your details</h2>
    <form onsubmit="return saveProfile(event)">
      <label for="pf-name">Full name</label>
      <input id="pf-name" value="${esc(p.full_name)}">
      <label for="pf-program">Program</label>
      <input id="pf-program" value="${p.program ? esc(p.program) : ''}" placeholder="e.g. Computer Science">
      <label for="pf-year">Graduation year</label>
      <input id="pf-year" type="number" value="${p.grad_year || ''}" placeholder="2027">
      <div class="row"><button class="btn" type="submit">Save</button></div>
    </form>` : ''}`;
}

async function saveProfile(ev) {
  ev.preventDefault();
  const name = document.getElementById('pf-name').value.trim();
  const program = document.getElementById('pf-program').value.trim();
  const year = parseInt(document.getElementById('pf-year').value, 10);
  await sb.from('profiles').update({
    full_name: name, program: program || null,
    grad_year: isNaN(year) ? null : year
  }).eq('id', state.me.id);
  await loadMe();
  go('profile');
  return false;
}

// Open another student's profile
async function viewProfile(id) {
  const { data: p } = await sb.from('profiles').select('*').eq('id', id).single();
  const { data: s } = await sb.from('profile_stats').select('*').eq('id', id).single();
  const { data: m } = await sb.from('achievements').select('*').eq('profile_id', id);
  state.viewProfile = p;
  state.viewStats = s || {};
  state.viewMedals = m || [];
  go('profile');
}

// ===== Dashboard: the landing screen once signed in =====
async function dashboard() {
  if (!state.me) return signup();
  await loadMe();
  const { data: upcoming } = await sb.from('bookings')
    .select('*, offers(topic, day, slot)')
    .or(`student_id.eq.${state.me.id},helper_id.eq.${state.me.id}`)
    .in('status', ['Requested', 'Accepted'])
    .order('session_at', { ascending: true })
    .limit(5);
  const { data: meds } = await sb.from('achievements')
    .select('*').eq('profile_id', state.me.id);
  const stats = await sb.from('profile_stats').select('*').eq('id', state.me.id).single();

  const s = stats.data || {};
  const rows = (upcoming || []).map(b => {
    const o = b.offers || {};
    const asHelper = b.helper_id === state.me.id;
    return `<div class="card">
      <div><h3>${esc(o.topic || 'Session')}</h3>
        <span class="pill">${esc(o.day || '')} ${esc(o.slot || '')}</span>
        <span class="pill status">${esc(b.status)}</span>
        <div class="muted">${asHelper ? 'With ' + esc(b.student_name) : 'You are the student'}</div></div>
    </div>`;
  }).join('');

  return `
  <h1>Hello, ${esc(state.me.full_name.split(' ')[0])}</h1>
  <p class="muted">${s.helped_count || 0} student${s.helped_count === 1 ? '' : 's'} helped · ${
    s.avg_rating ? Number(s.avg_rating).toFixed(1) + ' ★' : 'No ratings yet'}</p>
  <div class="row">
    <button class="btn" onclick="go('find')">Find a session</button>
    <button class="btn ghost" onclick="go('offer')">Offer help</button>
  </div>
  <h2>Your next sessions</h2>
  ${rows || '<p>Nothing scheduled. Find a session or post an offer.</p>'}
  <div class="row">
    <button class="btn ghost" onclick="go('manage')">My sessions</button>
    <button class="btn ghost" onclick="go('received')">Booked with me</button>
    <button class="btn ghost" onclick="go('profile')">My profile</button>
  </div>`;
}
