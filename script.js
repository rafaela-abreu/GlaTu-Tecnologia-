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

// A trilha principal só toca depois de uma ação explícita do visitante.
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

// Revelação progressiva de conteúdo sem manter observadores desnecessários.
const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
}), {threshold:.12});
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
document.querySelector('#year').textContent = new Date().getFullYear();

// Nave persistente: arraste por qualquer ponto; ao chegar às bordas, a página rola junto.
const shipWidget = document.querySelector('.spaceship-widget');
const ship = document.querySelector('.spaceship-drag');
const shipHint = document.querySelector('.spaceship-hint');
const shipStatus = document.querySelector('#spaceship-status');
const recallButton = document.querySelector('#spaceship-recall');
const sfxButton = document.querySelector('#spaceship-sfx-toggle');
let shipPosition = { x: window.innerWidth * .75, y: window.innerHeight * .30 };
let dragState = null;
let audioContext = null;
let sfxEnabled = true;
try { sfxEnabled = localStorage.getItem('glatu-ship-sfx') !== 'false'; } catch {}
sfxButton.setAttribute('aria-pressed', String(sfxEnabled));
sfxButton.setAttribute('aria-label', sfxEnabled ? 'Desligar efeitos sonoros da nave' : 'Ligar efeitos sonoros da nave');
sfxButton.querySelector('.sfx-label').textContent = sfxEnabled ? 'SOM DA NAVE' : 'SOM DESLIGADO';

function shipBounds() {
  const r = ship.getBoundingClientRect();
  return { halfW: r.width / 2, halfH: r.height / 2 };
}
function clampShipPosition(x, y) {
  const { halfW, halfH } = shipBounds();
  return {
    x: Math.max(halfW + 5, Math.min(window.innerWidth - halfW - 5, x)),
    y: Math.max(halfH + 5, Math.min(window.innerHeight - halfH - 5, y))
  };
}
function placeShip(x, y, save = true) {
  shipPosition = clampShipPosition(x, y);
  ship.style.left = `${shipPosition.x}px`;
  ship.style.top = `${shipPosition.y}px`;
  shipHint.style.left = `${shipPosition.x}px`;
  shipHint.style.top = `${shipPosition.y + shipBounds().halfH + 8}px`;
  shipHint.style.transform = 'translateX(-50%)';
  if (save) {
    try { localStorage.setItem('glatu-ship-position', JSON.stringify({ x: shipPosition.x / innerWidth, y: shipPosition.y / innerHeight })); } catch {}
  }
  shipWidget.classList.add('positioned');
}
function defaultShipPosition() {
  const { halfW, halfH } = shipBounds();
  const anchorY = window.innerWidth <= 620 ? .34 : .52;
  return { x: window.innerWidth - halfW - 12, y: Math.max(halfH + 30, Math.min(window.innerHeight * anchorY, window.innerHeight - halfH - 90)) };
}
try {
  const saved = JSON.parse(localStorage.getItem('glatu-ship-position') || 'null');
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) shipPosition = { x: saved.x * innerWidth, y: saved.y * innerHeight };
  else shipPosition = defaultShipPosition();
} catch { shipPosition = defaultShipPosition(); }
requestAnimationFrame(() => placeShip(shipPosition.x, shipPosition.y));
const shipImage = ship.querySelector('img');
shipImage.addEventListener('load', () => placeShip(shipPosition.x, shipPosition.y), { once: true });
if (shipImage.complete && shipImage.naturalWidth) placeShip(shipPosition.x, shipPosition.y);

// Sintetiza um breve impulso futurista pelo Web Audio: nenhum arquivo ou áudio externo é carregado.
function fireThrusterSound() {
  if (!sfxEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext ||= new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime;
    const main = audioContext.createOscillator();
    const harmonic = audioContext.createOscillator();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    main.type = 'sawtooth'; main.frequency.setValueAtTime(190, now); main.frequency.exponentialRampToValueAtTime(58, now + .42);
    harmonic.type = 'triangle'; harmonic.frequency.setValueAtTime(390, now); harmonic.frequency.exponentialRampToValueAtTime(112, now + .38);
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(1150, now); filter.frequency.exponentialRampToValueAtTime(310, now + .43); filter.Q.value = .8;
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(.095, now + .035); gain.gain.exponentialRampToValueAtTime(.0001, now + .48);
    main.connect(filter); harmonic.connect(filter); filter.connect(gain); gain.connect(audioContext.destination);
    main.start(now); harmonic.start(now); main.stop(now + .5); harmonic.stop(now + .5);
  } catch { /* áudio opcional; nunca deve bloquear o arrasto */ }
}

function finishDrag(cancelled = false) {
  if (!dragState) return;
  dragState = null;
  ship.classList.remove('is-grabbed');
  if (!cancelled) shipStatus.textContent = 'Nave solta e posicionada. Arraste novamente para movê-la.';
}
ship.addEventListener('pointerdown', event => {
  if (event.button !== undefined && event.button !== 0) return;
  event.preventDefault();
  const rect = ship.getBoundingClientRect();
  dragState = { id: event.pointerId, dx: event.clientX - (rect.left + rect.width / 2), dy: event.clientY - (rect.top + rect.height / 2) };
  ship.classList.add('is-grabbed');
  shipWidget.classList.add('has-been-grabbed');
  shipStatus.textContent = 'Nave ativada. Use o ponteiro para posicionar em qualquer lugar do site.';
  fireThrusterSound();
  try { ship.setPointerCapture(event.pointerId); } catch {}
});
ship.addEventListener('pointermove', event => {
  if (!dragState || dragState.id !== event.pointerId) return;
  event.preventDefault();
  placeShip(event.clientX - dragState.dx, event.clientY - dragState.dy);
  const edge = 58;
  if (event.clientY < edge) window.scrollBy(0, -Math.max(8, Math.round((edge - event.clientY) * .32)));
  else if (event.clientY > innerHeight - edge) window.scrollBy(0, Math.max(8, Math.round((event.clientY - innerHeight + edge) * .32)));
});
ship.addEventListener('pointerup', () => finishDrag());
ship.addEventListener('pointercancel', () => finishDrag(true));
ship.addEventListener('lostpointercapture', () => finishDrag());
ship.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    fireThrusterSound();
    ship.classList.add('is-grabbed');
    window.setTimeout(() => ship.classList.remove('is-grabbed'), 520);
    shipStatus.textContent = 'Propulsores ativados. Use as setas para mover a nave; segure Shift para movê-la mais rápido.';
    return;
  }
  const amount = event.shiftKey ? 60 : 22;
  const delta = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, -amount], ArrowDown: [0, amount] }[event.key];
  if (!delta) return;
  event.preventDefault();
  fireThrusterSound();
  ship.classList.add('is-grabbed');
  placeShip(shipPosition.x + delta[0], shipPosition.y + delta[1]);
  window.setTimeout(() => ship.classList.remove('is-grabbed'), 420);
  shipStatus.textContent = 'Nave reposicionada pelo teclado.';
});
recallButton.addEventListener('click', () => {
  shipWidget.classList.remove('has-been-grabbed');
  const target = defaultShipPosition();
  placeShip(target.x, target.y);
  shipStatus.textContent = 'Nave GlaTu trazida de volta para perto.';
  ship.focus({ preventScroll: true });
});
sfxButton.addEventListener('click', () => {
  sfxEnabled = !sfxEnabled;
  sfxButton.setAttribute('aria-pressed', String(sfxEnabled));
  sfxButton.setAttribute('aria-label', sfxEnabled ? 'Desligar efeitos sonoros da nave' : 'Ligar efeitos sonoros da nave');
  sfxButton.querySelector('.sfx-label').textContent = sfxEnabled ? 'SOM DA NAVE' : 'SOM DESLIGADO';
  try { localStorage.setItem('glatu-ship-sfx', String(sfxEnabled)); } catch {}
  if (sfxEnabled) fireThrusterSound();
});
window.addEventListener('resize', () => placeShip(shipPosition.x, shipPosition.y));
