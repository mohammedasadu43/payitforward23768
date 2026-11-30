// "Requests" screen: manage requests other students sent to your offers (loaded before script.js)
function incoming() {
  const order = {Pending: 0, Accepted: 1, Completed: 2, Declined: 3};
  const list = [...state.incoming].sort((a, b) => order[a.status] - order[b.status]);
  const pending = list.filter(r => r.status === 'Pending').length;
  const cards = list.map(r => {
    const a = r.answers;
    const bad = r.status === 'Declined';
    let btns = '';
    if (r.status === 'Pending') {
      btns = `<button class="btn" onclick="respondRequest(${r.id},'Accepted')">Accept</button>
              <button class="btn ghost" onclick="respondRequest(${r.id},'Declined')">Decline</button>`;
    } else if (r.status === 'Accepted') {
      btns = `<button class="btn" onclick="respondRequest(${r.id},'Completed')">Mark as completed</button>
              <button class="btn ghost" onclick="respondRequest(${r.id},'Declined')">Cancel session</button>`;
    } else {
      btns = `<button class="btn ghost" onclick="removeRequest(${r.id})">Remove from list</button>`;
    }
    const details = state.openReq === r.id ? `<div class="confirm"><div class="muted">
        Stage: ${esc(a.stage)}<br>Unsure about: ${esc(a.doubts.join(', '))}<br>Applying for: ${esc(a.goal)}
        ${a.note ? '<br>Biggest doubt: ' + esc(a.note) : ''}${a.extra ? '<br>Extra: ' + esc(a.extra) : ''}</div></div>` : '';
    return `<div class="card col${bad || r.status === 'Completed' ? ' dim' : ''}">
      <div><h3>${esc(r.name)}</h3>
        <span class="pill status ${bad ? 'bad' : ''}">${r.status}</span>
        <div><strong>${esc(r.label)}</strong></div></div>
      <div class="row" style="margin:0">${btns}
        <button class="btn ghost" onclick="state.openReq=state.openReq===${r.id}?null:${r.id};go('incoming')">${state.openReq === r.id ? 'Hide' : 'View'} their questions</button></div>
      ${details}</div>`;
  }).join('');
  return `
  <h1>Requests</h1>
  <p class="muted">${list.length ? pending + ' pending. Accept, decline or complete requests from other students.' : ''}</p>
  ${cards || '<p>No requests yet. Post an offer, then use “Simulate a request” on My offers.</p><div class="row"><button class="btn" onclick="go(\'myOffers\')">Go to My offers</button></div>'}
  <div class="note">Responses are simulated: no message is sent to the student.</div>`;
}

function respondRequest(id, status) {
  state.incoming.find(r => r.id === id).status = status;
  go('incoming');
}

function removeRequest(id) {
  state.incoming = state.incoming.filter(r => r.id !== id);
  go('incoming');
}
