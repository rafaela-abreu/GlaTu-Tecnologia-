const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  nav.classList.toggle('open', open);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Abrir menu');
}));
const audio = document.querySelector('#site-music');
const audioButton = document.querySelector('.audio-toggle');
const audioLabel = document.querySelector('.audio-label');
audioButton.addEventListener('click', async () => {
  if (audio.paused) {
    try { await audio.play(); audioButton.setAttribute('aria-pressed','true'); audioButton.setAttribute('aria-label','Pausar música de fundo'); audioLabel.textContent='SOM LIGADO'; }
    catch { audioLabel.textContent='TOQUE PARA OUVIR'; }
  } else {
    audio.pause(); audioButton.setAttribute('aria-pressed','false'); audioButton.setAttribute('aria-label','Ativar música de fundo'); audioLabel.textContent='SOM DESLIGADO';
  }
});
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
document.querySelector('#year').textContent = new Date().getFullYear();
