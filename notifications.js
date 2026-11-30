// ===== Notifications screen and nav badge (loaded before script.js) =====

async function notifications() {
  const list = await myNotifications();
  const rows = list.map(n => `
    <div class="card col${n.read ? ' dim' : ''}">
      <div>
        <div>${esc(n.body)}</div>
        <div class="muted">${new Date(n.created_at).toLocaleString()}</div>
      </div>
      ${n.link_view ? `<div class="row" style="margin:0">
        <button class="btn ghost" onclick="markRead(${n.id},'${n.link_view}')">Open</button></div>` : ''}
    </div>`).join('');
  return `
  <h1>Notifications</h1>
  <p class="muted">Updates about your sessions and registrations.</p>
  ${rows || '<p>Nothing yet. Notifications appear here when someone registers for your session, accepts yours, or marks one complete.</p>'}
  ${list.length ? '<div class="row"><button class="btn ghost" onclick="markAllRead()">Mark all as read</button></div>' : ''}`;
}

async function markRead(id, view) {
  await sb.from('notifications').update({ read: true }).eq('id', id);
  go(view);
}

async function markAllRead() {
  await sb.from('notifications').update({ read: true }).eq('profile_id', state.me.id);
  state.unread = 0;
  updateBadge();
  go('notifications');
}

// Small unread count on the nav
function updateBadge() {
  const el = document.getElementById('notif-badge');
  if (!el) return;
  el.textContent = state.unread > 0 ? String(state.unread) : '';
  el.style.display = state.unread > 0 ? 'inline-block' : 'none';
}
