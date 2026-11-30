// Manage sessions screen (loaded before script.js)
function manage() {
  const active = state.bookings.filter(b => b.status !== 'Cancelled').length;
  const cards = state.bookings.map(b => {
    const s = SESSIONS.find(x => x.id === b.sessionId);
    const cancelled = b.status === 'Cancelled';
    let actions = '';
    if (state.confirming === b.id) {
      actions = `<div class="confirm" role="alert"><strong>Cancel this session?</strong>
        <button class="btn" onclick="cancelBooking(${b.id})">Yes, cancel</button>
        <button class="btn ghost" onclick="state.confirming=null;go('manage')">Keep it</button></div>`;
    } else if (state.editing === b.id) {
      const others = SESSIONS.filter(x => x.id !== b.sessionId);
      actions = `<div class="confirm"><label for="rs" style="margin:0 0 4px">Choose a new session</label>
        <select id="rs">${others.map(x => `<option value="${x.id}">${x.name}, ${x.day} ${x.time}</option>`).join('')}</select>
        <div class="row"><button class="btn" onclick="reschedule(${b.id})">Save change</button>
        <button class="btn ghost" onclick="state.editing=null;go('manage')">Cancel</button></div></div>`;
    } else if (state.viewing === b.id) {
      actions = `<div class="confirm"><strong>Your answers</strong>
        <div class="muted">Stage: ${esc(b.answers.stage)}<br>Unsure about: ${esc(b.answers.doubts.join(', '))}<br>Applying for: ${esc(b.answers.goal)}
        ${b.answers.note ? '<br>Biggest doubt: ' + esc(b.answers.note) : ''}${b.answers.extra ? '<br>Extra: ' + esc(b.answers.extra) : ''}</div></div>`;
    }
    const btns = cancelled
      ? `<button class="btn ghost" onclick="removeBooking(${b.id})">Remove from list</button>`
      : `<button class="btn ghost" onclick="state.viewing=state.viewing===${b.id}?null:${b.id};go('manage')">View answers</button>
         <button class="btn ghost" onclick="state.editing=${b.id};state.confirming=null;go('manage')">Change session</button>
         <button class="btn ghost" onclick="state.confirming=${b.id};state.editing=null;go('manage')">Cancel</button>`;
    return `<div class="card col${cancelled ? ' dim' : ''}">
      <div><h3>${s.name} <span class="muted" style="font-weight:400">${s.year}</span></h3>
        <span class="pill">${s.day} ${s.time}</span><span class="pill">30 minutes</span><span class="pill">Free</span>
        <span class="pill status ${cancelled ? 'bad' : ''}">${b.status}</span>
        <div><strong>${s.topic}</strong></div>
        <div class="muted">Requested as ${esc(b.name)}</div></div>
      <div class="row" style="margin:0">${btns}</div>${actions}</div>`;
  }).join('');
  return `
  <h1>My sessions</h1>
  <p class="muted">${state.bookings.length ? active + ' active request' + (active === 1 ? '' : 's') + '. You can view, change or cancel a request at any time.' : ''}</p>
  ${cards || '<p>You have not requested any sessions yet.</p><div class="row"><button class="btn" onclick="go(\'find\')">Find a free session</button></div>'}
  ${NOTE}`;
}

function cancelBooking(id) {
  state.bookings.find(b => b.id === id).status = 'Cancelled';
  state.confirming = null;
  go('manage');
}

function reschedule(id) {
  const b = state.bookings.find(x => x.id === id);
  b.sessionId = Number(document.getElementById('rs').value);
  b.status = 'Rescheduled';
  state.editing = null;
  go('manage');
}

function removeBooking(id) {
  state.bookings = state.bookings.filter(b => b.id !== id);
  go('manage');
}
