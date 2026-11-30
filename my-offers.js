// "My offers" screen: offers you posted, and how to manage them (loaded before script.js)
const FAKE_STUDENTS = ['Casey Test', 'Morgan Demo', 'Sam Example', 'Devon Sample'];
const FAKE_ANSWERS = [
  {stage:'I have a first draft', doubts:['Layout and spacing','Length'], goal:'Internship or co-op', note:'My resume runs onto two pages.', extra:''},
  {stage:'I have not started', doubts:['What to include'], goal:'Campus or part-time job', note:'', extra:'This is my first resume.'},
  {stage:'I have a draft I want to polish', doubts:['Wording and bullet points','Describing projects'], goal:'Internship or co-op', note:'My projects section feels vague.', extra:''}
];

function offerLabel(o) { return `${o.d} ${o.t.toLowerCase()} · ${o.p}`; }

function myOffers() {
  const msg = state.msg ? `<div class="note" role="status" style="margin:0 0 16px">${esc(state.msg)}</div>` : '';
  state.msg = null;
  const cards = state.offers.map(o => {
    const mine = state.incoming.filter(r => r.offerId === o.id);
    const pending = mine.filter(r => r.status === 'Pending').length;
    const withdrawn = o.status === 'Withdrawn';
    let extra = '';
    if (state.withdrawing === o.id) {
      extra = `<div class="confirm" role="alert"><strong>Withdraw this offer? Pending requests will be declined.</strong>
        <button class="btn" onclick="withdrawOffer(${o.id})">Yes, withdraw</button>
        <button class="btn ghost" onclick="state.withdrawing=null;go('myOffers')">Keep it</button></div>`;
    }
    const btns = withdrawn
      ? `<button class="btn ghost" onclick="removeOffer(${o.id})">Remove from list</button>`
      : `<button class="btn ghost" onclick="togglePause(${o.id})">${o.status === 'Paused' ? 'Resume offer' : 'Pause offer'}</button>
         <button class="btn ghost" onclick="simulateRequest(${o.id})"${o.status === 'Paused' ? ' disabled' : ''}>Simulate a request</button>
         <button class="btn ghost" onclick="state.withdrawing=${o.id};go('myOffers')">Withdraw</button>`;
    return `<div class="card col${withdrawn ? ' dim' : ''}">
      <div><h3>${esc(o.p)}</h3>
        <span class="pill">${o.d} ${o.t}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
        <span class="pill status ${withdrawn ? 'bad' : ''}">${o.status}</span>
        <div class="muted">Posted as ${esc(o.n)} · ${mine.length} request${mine.length === 1 ? '' : 's'}${pending ? ', ' + pending + ' pending' : ''}</div></div>
      <div class="row" style="margin:0">${btns}${mine.length ? `<button class="btn" onclick="go('incoming')">View requests</button>` : ''}</div>${extra}</div>`;
  }).join('');
  return `
  <h1>My offers</h1>
  <p class="muted">Offers you have posted. Other students can request them, and you decide whether to accept.</p>
  ${msg}
  ${cards || '<p>You have not posted any offers yet.</p>'}
  <div class="row"><button class="btn${cards ? ' ghost' : ''}" onclick="go('offer')">Post a new offer</button></div>
  <div class="note">This prototype has no other real users. Use “Simulate a request” to create a fictional request from another student.</div>`;
}

function togglePause(id) {
  const o = state.offers.find(x => x.id === id);
  o.status = o.status === 'Paused' ? 'Open' : 'Paused';
  go('myOffers');
}

function withdrawOffer(id) {
  state.offers.find(x => x.id === id).status = 'Withdrawn';
  state.incoming.forEach(r => { if (r.offerId === id && r.status === 'Pending') r.status = 'Declined'; });
  state.withdrawing = null;
  go('myOffers');
}

function removeOffer(id) {
  state.offers = state.offers.filter(o => o.id !== id);
  go('myOffers');
}

function simulateRequest(id) {
  const o = state.offers.find(x => x.id === id);
  const n = state.incoming.length;
  state.incoming.push({
    id: state.nextInId++, offerId: id, label: offerLabel(o),
    name: FAKE_STUDENTS[n % FAKE_STUDENTS.length],
    answers: FAKE_ANSWERS[n % FAKE_ANSWERS.length], status: 'Pending'
  });
  state.msg = `A fictional student requested your “${o.p}” offer. Open Requests to respond.`;
  go('myOffers');
}
