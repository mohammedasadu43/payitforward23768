// ===== Pay It Forward: Supabase connection (loaded before script.js) =====
// Publishable key — safe in browser code. Never put the secret key here.
const SUPABASE_URL = 'https://nxfukfnhidecplsziauo.supabase.co';
const SUPABASE_KEY = 'sb_publishable_JmXgGYOwRdt4YSQkNrdJbg_fDtRufbe';

// The Supabase SDK is loaded from a CDN <script> tag in index.html and exposes
// window.supabase. We grab it before creating our client so `sb` is always a
// real client, never undefined.
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const ALGOMA_DOMAIN = '@algomau.ca';

// ===== Current session =====
async function currentUser() {
  const { data } = await sb.auth.getUser();
  return data ? data.user : null;
}

async function currentProfile() {
  const u = await currentUser();
  if (!u) return null;
  const { data } = await sb.from('profiles').select('*').eq('id', u.id).single();
  return data;
}

// ===== Sign up: Algoma email only =====
function isAlgomaEmail(email) {
  return String(email).toLowerCase().trim().endsWith(ALGOMA_DOMAIN);
}

async function signUp(fullName, email, password) {
  const clean = String(email).toLowerCase().trim();
  if (!isAlgomaEmail(clean)) {
    return { error: 'Please register with your Algoma University email (@algomau.ca).' };
  }
  const { data, error } = await sb.auth.signUp({
    email: clean,
    password,
    options: { data: { full_name: fullName } }
  });
  if (error) return { error: error.message };
  return { data, needsConfirm: !data.session };
}

async function signIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({
    email: String(email).toLowerCase().trim(),
    password
  });
  if (error) return { error: error.message };
  return { data };
}

async function signOut() {
  await sb.auth.signOut();
}

// ===== Notifications =====
async function myNotifications() {
  const u = await currentUser();
  if (!u) return [];
  const { data } = await sb.from('notifications')
    .select('*').eq('profile_id', u.id)
    .order('created_at', { ascending: false }).limit(50);
  return data || [];
}

async function notify(profileId, body, linkView) {
  await sb.from('notifications').insert({
    profile_id: profileId, body, link_view: linkView || null
  });
}

async function unreadCount() {
  const list = await myNotifications();
  return list.filter(n => !n.read).length;
}
