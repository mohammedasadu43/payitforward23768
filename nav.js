// Hamburger menu toggle (loaded before script.js)
function toggleMenu() {
  const nav = document.getElementById('mainnav');
  const btn = document.querySelector('.menu-toggle');
  const open = nav.classList.toggle('open');
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

// Close the menu after a nav button is used, and when resizing back to desktop
document.addEventListener('click', e => {
  if (e.target.closest('#mainnav button')) {
    document.getElementById('mainnav').classList.remove('open');
    document.querySelector('.menu-toggle').setAttribute('aria-expanded', 'false');
  }
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 700) {
    document.getElementById('mainnav').classList.remove('open');
    document.querySelector('.menu-toggle').setAttribute('aria-expanded', 'false');
  }
});
