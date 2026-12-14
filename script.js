const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const siteShell = document.querySelector('#site-shell');
const launchScreen = document.querySelector('#launch-screen');
const galaxyView = document.querySelector('#galaxy-view');
const enterGalaxyButton = document.querySelector('#galaxy-enter');
const openSiteButton = document.querySelector('#galaxy-open-site');
const openGalaxyLinks = document.querySelectorAll('[data-open-galaxy]');
const sensorButton = document.querySelector('#sensor-toggle');
const sensorLabel = document.querySelector('#sensor-label');
const locationButton = document.querySelector('#location-toggle');
const skyStatus = document.querySelector('#sky-status');
const skyLocation = document.querySelector('#sky-location');
const skyTime = document.querySelector('#sky-time');
const skyDirection = document.querySelector('#sky-direction');
const skyLoader = document.querySelector('#sky-loader');
const skyMapElement = document.querySelector('#celestial-map');
const constellationMosaic = document.querySelector('#constellation-mosaic');
const zoomInButton = document.querySelector('#sky-zoom-in');
const zoomOutButton = document.querySelector('#sky-zoom-out');
const zoomResetButton = document.querySelector('#sky-zoom-reset');
const zoomLevelReadout = document.querySelector('#sky-zoom-level');
let skyZoomBaseline = null;
let skyZoomCurrent = 1;

async function loadConstellationMosaic() {
  if (!constellationMosaic) return;
  try {
    const response = await fetch(new URL('assets/celestial/constellations/MANIFEST.json', document.baseURI), { cache: 'force-cache' });
    if (!response.ok) throw new Error(`Manifesto das constelações: HTTP ${response.status}`);
    const manifest = await response.json();
    const fragment = document.createDocumentFragment();
    (manifest.images || []).forEach(item => {
      const code = String(item.id || '').toLowerCase();
      if (!/^[a-z]{3}$/.test(code)) return;
      const image = document.createElement('img');
      image.src = `assets/celestial/constellations/thumbs/${code}.webp`;
      image.alt = '';
      image.decoding = 'async';
      image.loading = 'eager';
      image.title = item.title?.en || code.toUpperCase();
      image.draggable = false;
      fragment.append(image);
    });
    constellationMosaic.replaceChildren(fragment);
    constellationMosaic.dataset.count = String(constellationMosaic.childElementCount);
  } catch (error) {
    console.warn('A arte das constelações não pôde ser carregada; o vídeo de abertura continua disponível.', error);
  }
}
loadConstellationMosaic();

function updateSkyZoomReadout() {
  if (!window.Celestial?.zoomBy || !zoomLevelReadout) return;
  const current = window.Celestial.zoomBy();
  if (Number.isFinite(current) && current > 0) {
    if (skyZoomBaseline === null) skyZoomBaseline = current;
    skyZoomCurrent = current;
  }
  const ratio = skyZoomBaseline ? skyZoomCurrent / skyZoomBaseline : 1;
  zoomLevelReadout.value = `${ratio.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×`;
  zoomLevelReadout.textContent = zoomLevelReadout.value;
}
function changeSkyZoom(direction) {
  if (!celestialReady || !window.Celestial?.zoomBy) {
    setSkyStatus('O zoom ficará disponível assim que o mapa celeste terminar de carregar.');
    return;
  }
  const current = window.Celestial.zoomBy();
  if (!Number.isFinite(current) || current <= 0) return;
  if (skyZoomBaseline === null) skyZoomBaseline = current;
  const minimum = skyZoomBaseline;
  const maximum = skyZoomBaseline * 8;
  const target = direction === 'reset'
    ? minimum
    : Math.max(minimum, Math.min(maximum, current * direction));
  if (Math.abs(target - current) > 1e-6) window.Celestial.zoomBy(target / current);
  skyZoomCurrent = target;
  updateSkyZoomReadout();
  setSkyStatus(direction === 'reset' ? 'Zoom restaurado. Arraste ou use o gesto de pinça para explorar.' : `Zoom ${ (target / minimum).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }×. Arraste ou use a pinça para explorar.`);
}
zoomInButton?.addEventListener('click', () => changeSkyZoom(1.25));
zoomOutButton?.addEventListener('click', () => changeSkyZoom(1 / 1.25));
zoomResetButton?.addEventListener('click', () => changeSkyZoom('reset'));
const launchBackgroundVideo = document.querySelector('.launch-video');
launchBackgroundVideo?.play().catch(() => {});
const heroLoopVideo = document.querySelector('.hero-video');
if (heroLoopVideo) {
  heroLoopVideo.removeAttribute('controls');
  heroLoopVideo.controls = false;
  heroLoopVideo.loop = true;
  heroLoopVideo.muted = true;
  heroLoopVideo.playsInline = true;
  heroLoopVideo.tabIndex = -1;
}
const creatorLoopVideo = document.querySelector('.creator-loop');
if (creatorLoopVideo) {
  creatorLoopVideo.removeAttribute('controls');
  creatorLoopVideo.controls = false;
  creatorLoopVideo.autoplay = true;
  creatorLoopVideo.loop = true;
  creatorLoopVideo.muted = true;
  creatorLoopVideo.playsInline = true;
  creatorLoopVideo.tabIndex = -1;
  creatorLoopVideo.play().catch(() => {});
}

menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  nav?.classList.toggle('open', open);
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Abrir menu');
}));

const audio = document.querySelector('#site-music');
const audioButton = document.querySelector('.audio-toggle');
const audioLabel = document.querySelector('.audio-label');
let musicUserDisabled = false;
try { musicUserDisabled = localStorage.getItem('glatu-site-music') === 'false'; } catch {}
if (audio) audio.volume = 0.48;
function setMusicState(playing, blocked = false) {
  audioButton?.setAttribute('aria-pressed', String(playing));
  audioButton?.setAttribute('aria-label', playing ? 'Pausar trilha sonora' : 'Ativar trilha sonora');
  if (audioLabel) audioLabel.textContent = playing ? 'TRILHA ATIVA' : (blocked ? 'TOQUE PARA OUVIR' : 'SOM DESLIGADO');
}
async function startMusicFromGesture() {
  if (!audio || musicUserDisabled) return false;
  try {
    await audio.play();
    setMusicState(true);
    return true;
  } catch {
    setMusicState(false, true);
    return false;
  }
}
if (audio && !musicUserDisabled) {
  audio.play().then(() => setMusicState(true)).catch(() => setMusicState(false, true));
} else {
  setMusicState(false);
}
audioButton?.addEventListener('click', async () => {
  if (audio.paused) {
    musicUserDisabled = false;
    try {
      await audio.play();
      setMusicState(true);
      try { localStorage.setItem('glatu-site-music', 'true'); } catch {}
    } catch {
      setMusicState(false, true);
    }
  } else {
    audio.pause();
    musicUserDisabled = true;
    setMusicState(false);
    try { localStorage.setItem('glatu-site-music', 'false'); } catch {}
  }
});

const observer = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) {
    entry.target.classList.add('visible');
    observer.unobserve(entry.target);
  }
}), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

// Experiência celeste: os scripts e catálogos só são baixados depois da entrada explícita.
const celestialRoot = 'assets/celestial/';
const celestialScripts = [
  'lib/d3.min.js',
  'lib/d3.geo.projection.min.js',
  'lib/d3.geo.zoom.js',
  'celestial.min.js'
];
let celestialLoadPromise = null;
let celestialStarted = false;
let celestialReady = false;
let galaxyActive = false;
let sensorPermissionGranted = false;
let sensorActive = false;
let locationResolved = false;
let locationRequestPending = false;
let latestOrientation = null;
let lastSensorRender = 0;
let manualSkyTouched = false;
let skyCoordinates = { lat: -15.7939, lon: -47.8828, label: 'BRASÍLIA · CÉU APROXIMADO' };
const localTimeZoneMinutes = () => -new Date().getTimezoneOffset();

function setSkyStatus(message) {
  if (skyStatus) skyStatus.textContent = message;
}
function updateSkyClock() {
  if (!skyTime) return;
  skyTime.textContent = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
  }).format(new Date()).replace('.', '').toUpperCase();
}
function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}
function signedDegrees(value) {
  return normalizeDegrees(value + 180) - 180;
}
function radiansToDegrees(value) {
  return value * 180 / Math.PI;
}
function localSiderealDegrees(date, longitude) {
  const julianDay = date.getTime() / 86400000 + 2440587.5;
  const centuries = (julianDay - 2451545.0) / 36525;
  const greenwichSidereal = 280.46061837 + 360.98564736629 * (julianDay - 2451545.0)
    + 0.000387933 * centuries * centuries
    - centuries * centuries * centuries / 38710000;
  return normalizeDegrees(greenwichSidereal + longitude);
}
function deviceDirectionToSky(event) {
  if (!celestialReady || !event || !Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return null;
  if (event.absolute !== true && !Number.isFinite(event.webkitCompassHeading)) return null;
  const alphaDegrees = Number.isFinite(event.webkitCompassHeading)
    ? normalizeDegrees(360 - event.webkitCompassHeading)
    : event.alpha;
  if (!Number.isFinite(alphaDegrees)) return null;

  // Câmera traseira (eixo -Z) transformada da orientação Z-X'-Y' da especificação W3C.
  const alpha = alphaDegrees * Math.PI / 180;
  const beta = event.beta * Math.PI / 180;
  const gamma = event.gamma * Math.PI / 180;
  const ca = Math.cos(alpha), sa = Math.sin(alpha);
  const cb = Math.cos(beta), sb = Math.sin(beta);
  const cg = Math.cos(gamma), sg = Math.sin(gamma);
  const east = -ca * sg - sa * sb * cg;
  const north = -sa * sg + ca * sb * cg;
  const up = -cb * cg;
  const altitude = Math.asin(Math.max(-1, Math.min(1, up)));
  const azimuth = Math.atan2(east, north);

  const latitude = skyCoordinates.lat * Math.PI / 180;
  const sinDeclination = Math.sin(altitude) * Math.sin(latitude)
    + Math.cos(altitude) * Math.cos(latitude) * Math.cos(azimuth);
  const declination = Math.asin(Math.max(-1, Math.min(1, sinDeclination)));
  const hourAngle = Math.atan2(
    -Math.cos(altitude) * Math.sin(azimuth),
    Math.sin(altitude) * Math.cos(latitude)
      - Math.cos(altitude) * Math.sin(latitude) * Math.cos(azimuth)
  );
  const ra = signedDegrees(localSiderealDegrees(new Date(), skyCoordinates.lon) - radiansToDegrees(hourAngle));
  const azimuthDegrees = normalizeDegrees(radiansToDegrees(azimuth));
  const altitudeDegrees = radiansToDegrees(altitude);
  return { center: [ra, radiansToDegrees(declination), 0], azimuth: azimuthDegrees, altitude: altitudeDegrees };
}
function setSensorButtonState(active) {
  sensorButton?.setAttribute('aria-pressed', String(active));
  if (sensorLabel) sensorLabel.textContent = active ? 'Sensor 360° ativo' : 'Ativar sensor 360°';
}
function applyLatestSensorDirection(force = false) {
  if (!sensorActive || !latestOrientation || !celestialReady || !window.Celestial) return;
  const now = performance.now();
  if (!force && now - lastSensorRender < 140) return;
  lastSensorRender = now;
  const direction = deviceDirectionToSky(latestOrientation);
  if (!direction) return;
  window.Celestial.rotate({ center: direction.center });
  if (skyDirection) {
    const az = Math.round(direction.azimuth).toString().padStart(3, '0');
    const alt = Math.round(direction.altitude);
    skyDirection.textContent = `AZIMUTE ${az}°  ·  ALTITUDE ${alt}°`;
  }
}
function handleOrientation(event) {
  if (!sensorActive || !galaxyActive) return;
  latestOrientation = {
    alpha: event.alpha,
    beta: event.beta,
    gamma: event.gamma,
    absolute: event.absolute,
    webkitCompassHeading: event.webkitCompassHeading
  };
  const before = lastSensorRender;
  applyLatestSensorDirection();
  if (lastSensorRender !== before) {
    setSkyStatus('Visão acompanhando a orientação do aparelho. Mova o celular para explorar.');
  }
}
function attachSensorListeners() {
  if (sensorActive) return;
  sensorActive = true;
  window.addEventListener('deviceorientation', handleOrientation, { passive: true });
  window.addEventListener('deviceorientationabsolute', handleOrientation, { passive: true });
  setSensorButtonState(true);
  setSkyStatus('Aguardando bússola e giroscópio. Se necessário, mova o aparelho em um “8”.');
  window.setTimeout(() => {
    if (sensorActive && !latestOrientation) {
      setSkyStatus('Sensor indisponível neste navegador/aparelho. Arraste o mapa para explorar manualmente.');
    }
  }, 2600);
}
function stopSensorListeners() {
  if (!sensorActive) return;
  sensorActive = false;
  window.removeEventListener('deviceorientation', handleOrientation);
  window.removeEventListener('deviceorientationabsolute', handleOrientation);
  setSensorButtonState(false);
}
function requestSensorFromGesture() {
  const Orientation = window.DeviceOrientationEvent;
  if (!Orientation) {
    setSkyStatus('Este aparelho não oferece orientação por sensor. Arraste o mapa para explorar em 360°.');
    return Promise.resolve(false);
  }
  let permission;
  try {
    // Em iOS/Safari, esta chamada precisa ocorrer diretamente após o toque do visitante.
    permission = typeof Orientation.requestPermission === 'function'
      ? Orientation.requestPermission()
      : Promise.resolve('granted');
  } catch {
    permission = Promise.resolve('denied');
  }
  return Promise.resolve(permission).then(result => {
    if (result !== 'granted') {
      setSkyStatus('Permissão do sensor não concedida. O mapa continua explorável por arraste e toque.');
      return false;
    }
    sensorPermissionGranted = true;
    attachSensorListeners();
    return true;
  }).catch(() => {
    setSkyStatus('Não foi possível ativar o sensor. Arraste o mapa para continuar explorando.');
    return false;
  });
}
function toggleSensor() {
  if (sensorActive) {
    stopSensorListeners();
    setSkyStatus('Sensor pausado. Arraste o mapa para girar o céu manualmente.');
  } else if (sensorPermissionGranted) {
    attachSensorListeners();
  } else {
    requestSensorFromGesture();
  }
}
sensorButton?.addEventListener('click', toggleSensor);

function updateCoordinates(latitude, longitude, label) {
  skyCoordinates = { lat: latitude, lon: longitude, label };
  if (skyLocation) skyLocation.textContent = label;
  window.dispatchEvent(new CustomEvent('glatu:location-update', { detail: skyCoordinates }));
  if (celestialStarted && window.Celestial) {
    try {
      window.Celestial.skyview({
        date: new Date(),
        location: [latitude, longitude],
        timezone: localTimeZoneMinutes()
      });
      if (sensorActive && latestOrientation) applyLatestSensorDirection(true);
      else if (celestialReady && !manualSkyTouched) {
        window.Celestial.rotate({ center: window.Celestial.zenith() });
        if (skyDirection) skyDirection.textContent = 'MAPA CELESTE  ·  ARRASTE PARA EXPLORAR';
      }
    } catch (error) {
      console.warn('Não foi possível atualizar a posição do céu.', error);
    }
  }
}
function requestLocation() {
  if (!navigator.geolocation) {
    locationResolved = true;
    setSkyStatus('Localização não disponível. Mostrando o céu de Brasília; arraste para explorar.');
    return;
  }
  if (locationRequestPending) return;
  locationRequestPending = true;
  if (locationButton) locationButton.disabled = true;
  setSkyStatus('Solicitando permissão de localização. O céu de Brasília aparece enquanto isso.');
  navigator.geolocation.getCurrentPosition(position => {
    locationRequestPending = false;
    locationResolved = true;
    if (locationButton) locationButton.disabled = false;
    const lat = position.coords.latitude;
    const lon = position.coords.longitude;
    const label = `SUA POSIÇÃO  ·  ${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    updateCoordinates(lat, lon, label);
    setSkyStatus('Localização atualizada. Mova o aparelho ou arraste o mapa para explorar o céu.');
  }, error => {
    locationRequestPending = false;
    locationResolved = true;
    if (locationButton) locationButton.disabled = false;
    const denied = error.code === error.PERMISSION_DENIED;
    setSkyStatus(denied
      ? 'Localização não autorizada. Usando Brasília como referência; arraste o mapa para explorar.'
      : 'Não foi possível obter o GPS. Usando Brasília como referência; você pode tentar novamente.');
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 });
}
locationButton?.addEventListener('click', () => {
  locationResolved = false;
  requestLocation();
});

function loadCelestialLibrary() {
  if (window.Celestial) return Promise.resolve();
  if (celestialLoadPromise) return celestialLoadPromise;
  celestialLoadPromise = celestialScripts.reduce((chain, file) => chain.then(() => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL(celestialRoot + file, document.baseURI).href;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Falha ao carregar ${file}`));
    document.head.appendChild(script);
  })), Promise.resolve());
  return celestialLoadPromise;
}
function initializeCelestialMap() {
  if (celestialStarted || !window.Celestial) return;
  celestialStarted = true;
  skyLoader.hidden = false;
  const config = {
    width: 0,
    projection: 'airy',
    projectionRatio: null,
    transform: 'equatorial',
    center: null,
    orientationfixed: true,
    geopos: [skyCoordinates.lat, skyCoordinates.lon],
    follow: 'zenith',
    zoomlevel: 1,
    zoomextend: 8,
    adaptable: true,
    interactive: true,
    form: false,
    location: true,
    settimezone: false,
    controls: false,
    lang: 'en',
    container: 'celestial-map',
    datapath: new URL(celestialRoot + 'data/', document.baseURI).href,
    stars: {
      show: true, limit: 5.2, colors: true,
      style: { fill: '#ffffff', opacity: .98 },
      designation: true, designationType: 'desig', designationLimit: 1.7,
      designationStyle: { fill: '#e2d3ff', font: "10px 'DM Sans', Arial, sans-serif", align: 'left', baseline: 'top' },
      propername: true, propernameType: 'name', propernameLimit: 1.4,
      propernameStyle: { fill: '#ffffff', font: "11px 'DM Sans', Arial, sans-serif", align: 'right', baseline: 'bottom' },
      size: 5, exponent: -.28, data: 'stars.6.json'
    },
    dsos: {
      show: false, limit: 6, colors: true, names: false, namesType: 'en', nameLimit: 4.5,
      nameStyle: { fill: '#c3a6f4', font: "9px 'DM Sans', Arial, sans-serif", align: 'left', baseline: 'top' },
      size: 4, exponent: 1.2, data: 'dsos.6.json'
    },
    planets: {
      show: true,
      which: ['sol', 'mer', 'ven', 'ter', 'lun', 'mar', 'jup', 'sat', 'ura', 'nep'],
      symbolType: 'symbol', names: true, namesType: 'es',
      symbolStyle: { fill: '#d7b8ff', font: "bold 16px 'DM Sans', Arial, sans-serif", align: 'center', baseline: 'middle' },
      nameStyle: { fill: '#e6d8fb', font: "10px 'DM Sans', Arial, sans-serif", align: 'left', baseline: 'top' }
    },
    constellations: {
      names: false, namesType: 'en',
      nameStyle: { fill: '#cfb9ed', align: 'center', baseline: 'middle', font: ["12px 'DM Sans', Arial, sans-serif", "10px 'DM Sans', Arial, sans-serif", "9px 'DM Sans', Arial, sans-serif"] },
      lines: false, lineStyle: { stroke: '#b9a4d9', width: .9, opacity: .57 },
      bounds: false, boundStyle: { stroke: '#a27bcc', width: .5, opacity: .45, dash: [2, 4] }
    },
    mw: { show: true, style: { fill: '#6b4b91', opacity: .22 } },
    lines: {
      graticule: { show: false },
      equatorial: { show: false },
      ecliptic: { show: true, stroke: '#aa8bd5', width: .8, opacity: .43 },
      galactic: { show: false },
      supergalactic: { show: false }
    },
    horizon: { show: true, stroke: '#b79adf', width: .8, fill: '#090812', opacity: .16 },
    daylight: { show: false },
    background: { fill: '#070610', opacity: 0, stroke: '#070610', width: 0 },
    disableAnimations: true
  };
  try {
    window.Celestial.addCallback(() => {
      if (celestialReady) return;
      celestialReady = true;
      skyZoomBaseline = window.Celestial.zoomBy?.() || 1;
      skyZoomCurrent = skyZoomBaseline;
      updateSkyZoomReadout();
      window.dispatchEvent(new CustomEvent('glatu:celestial-ready', { detail: skyCoordinates }));
      skyLoader.hidden = true;
      window.Celestial.apply({ follow: 'center' });
      if (sensorActive && latestOrientation) {
        applyLatestSensorDirection(true);
      } else {
        window.Celestial.rotate({ center: window.Celestial.zenith() });
      }
      updateSkyClock();
      setSkyStatus('Céu calculado para o momento. Arraste para explorar ou ative o sensor 360°.');
    });
    window.Celestial.display(config);
    window.Celestial.skyview({
      date: new Date(),
      location: [skyCoordinates.lat, skyCoordinates.lon],
      timezone: localTimeZoneMinutes()
    });
  } catch (error) {
    celestialStarted = false;
    skyLoader.hidden = true;
    setSkyStatus('O mapa não carregou. Verifique a conexão e toque em “Entrar na Galáxia” novamente.');
    console.error('Falha ao inicializar o mapa celeste.', error);
  }
}
function showGalaxy() {
  galaxyActive = true;
  heroLoopVideo?.pause();
  window.dispatchEvent(new Event('glatu:galaxy-enter'));
  launchScreen.hidden = true;
  siteShell.hidden = true;
  galaxyView.hidden = false;
  document.body.classList.remove('site-open');
  document.body.classList.add('galaxy-mode', 'is-locked');
  const shipWidget = document.querySelector('.spaceship-widget');
  const shipTools = document.querySelector('.spaceship-tools');
  if (shipWidget) shipWidget.hidden = false;
  if (shipTools) shipTools.hidden = false;
  startMusicFromGesture();
  requestAnimationFrame(() => placeShip(shipPosition.x, shipPosition.y));
  updateSkyClock();
  if (!locationResolved && !locationRequestPending) requestLocation();
  if (sensorPermissionGranted) attachSensorListeners();
  else requestSensorFromGesture();
  skyLoader.hidden = !celestialStarted;
  loadCelestialLibrary().then(() => {
    initializeCelestialMap();
    window.setTimeout(() => {
      if (celestialReady && window.Celestial) window.Celestial.resize({ width: 0 });
    }, 180);
  }).catch(error => {
    skyLoader.hidden = true;
    setSkyStatus('Não foi possível carregar o mapa. Você pode abrir o site e tentar novamente.');
    console.error(error);
  });
}
function openSite() {
  galaxyActive = false;
  window.dispatchEvent(new Event('glatu:galaxy-exit'));
  stopSensorListeners();
  galaxyView.hidden = true;
  launchScreen.hidden = true;
  siteShell.hidden = false;
  document.body.classList.remove('galaxy-mode', 'is-locked');
  document.body.classList.add('site-open');
  window.scrollTo({ top: 0, behavior: 'instant' });
  heroLoopVideo?.play().catch(() => {});
  updateShipOverlayForHero();
  if (window.Celestial && celestialReady) window.Celestial.resize({ width: 0 });
}
enterGalaxyButton?.addEventListener('click', showGalaxy);
openSiteButton?.addEventListener('click', openSite);
openGalaxyLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  showGalaxy();
}));

// Arrastar manualmente o mapa suspende o sensor para que o visitante assuma o controle.
function beginManualSkyControl() {
  if (!galaxyActive) return;
  manualSkyTouched = true;
  if (sensorActive) {
    stopSensorListeners();
    setSkyStatus('Exploração manual ativa. Toque em “Ativar sensor 360°” para retomar a bússola.');
  }
}
skyMapElement?.addEventListener('pointerdown', beginManualSkyControl, { passive: true });
skyMapElement?.addEventListener('mousedown', beginManualSkyControl, { passive: true });
skyMapElement?.addEventListener('touchstart', beginManualSkyControl, { passive: true });
skyMapElement?.addEventListener('pointerup', () => window.setTimeout(updateSkyZoomReadout, 90), { passive: true });
skyMapElement?.addEventListener('touchend', () => window.setTimeout(updateSkyZoomReadout, 90), { passive: true });

window.setInterval(() => {
  updateSkyClock();
  if (!celestialReady || !window.Celestial) return;
  try {
    const now = new Date();
    window.Celestial.date(now, localTimeZoneMinutes());
    if (sensorActive && latestOrientation) applyLatestSensorDirection(true);
    else if (!manualSkyTouched) window.Celestial.rotate({ center: window.Celestial.zenith() });
  } catch (error) {
    console.warn('Não foi possível atualizar o horário do céu.', error);
  }
}, 60000);
let skyResizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(skyResizeTimer);
  skyResizeTimer = window.setTimeout(() => {
    if (window.Celestial && celestialStarted && galaxyActive) window.Celestial.resize({ width: 0 });
  }, 160);
});

// Nave espacial persistente: Pointer Events preserva o arraste por mouse, toque e caneta.
const shipWidget = document.querySelector('.spaceship-widget');
const ship = document.querySelector('.spaceship-drag');
const shipHint = document.querySelector('.spaceship-hint');
const shipStatus = document.querySelector('#spaceship-status');
const recallButton = document.querySelector('#spaceship-recall');
const sfxButton = document.querySelector('#spaceship-sfx-toggle');
function updateShipOverlayForHero() {
  const heroBounds = document.querySelector('.hero')?.getBoundingClientRect();
  const overlapsHero = document.body.classList.contains('site-open')
    && heroBounds && heroBounds.bottom > 0 && heroBounds.top < window.innerHeight;
  shipWidget?.classList.toggle('hero-overlap', Boolean(overlapsHero));
  document.querySelector('.spaceship-tools')?.classList.toggle('hero-overlap', Boolean(overlapsHero));
}
window.addEventListener('scroll', updateShipOverlayForHero, { passive: true });
window.addEventListener('resize', updateShipOverlayForHero);
let shipPosition = { x: window.innerWidth * .75, y: window.innerHeight * .30 };
let dragState = null;
let audioContext = null;
let sfxEnabled = true;
try { sfxEnabled = localStorage.getItem('glatu-ship-sfx') !== 'false'; } catch {}
sfxButton?.setAttribute('aria-pressed', String(sfxEnabled));
sfxButton?.setAttribute('aria-label', sfxEnabled ? 'Desligar efeitos sonoros da nave' : 'Ligar efeitos sonoros da nave');
const sfxLabel = sfxButton?.querySelector('.sfx-label');
if (sfxLabel) sfxLabel.textContent = sfxEnabled ? 'SOM DA NAVE' : 'SOM DESLIGADO';

function shipBounds() {
  const rect = ship.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const fallbackWidth = viewportWidth <= 620
    ? Math.min(viewportWidth * .62, 230)
    : viewportWidth <= 900
      ? Math.max(200, Math.min(viewportWidth * .30, 320))
      : Math.max(220, Math.min(viewportWidth * .30, 420));
  const image = ship.querySelector('img');
  const fallbackHeight = image?.naturalWidth
    ? fallbackWidth * image.naturalHeight / image.naturalWidth
    : fallbackWidth * .52;
  return { halfW: (rect.width || fallbackWidth) / 2, halfH: (rect.height || fallbackHeight) / 2 };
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
    try { localStorage.setItem('glatu-ship-position-v2', JSON.stringify({ x: shipPosition.x / innerWidth, y: shipPosition.y / innerHeight })); } catch {}
  }
  shipWidget.classList.add('positioned');
}
function defaultShipPosition() {
  const { halfW, halfH } = shipBounds();
  const topClearance = window.innerWidth <= 620 ? 82 : 96;
  return {
    x: window.innerWidth - halfW - 12,
    y: Math.max(halfH + 12, Math.min(halfH + topClearance, window.innerHeight - halfH - 20))
  };
}
try {
  const saved = JSON.parse(localStorage.getItem('glatu-ship-position-v2') || 'null');
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) shipPosition = { x: saved.x * innerWidth, y: saved.y * innerHeight };
  else shipPosition = defaultShipPosition();
} catch { shipPosition = defaultShipPosition(); }
requestAnimationFrame(() => { if (!shipWidget.hidden) placeShip(shipPosition.x, shipPosition.y); });
const shipImage = ship.querySelector('img');
shipImage.addEventListener('load', () => { if (!shipWidget.hidden) placeShip(shipPosition.x, shipPosition.y); }, { once: true });
if (shipImage.complete && shipImage.naturalWidth && !shipWidget.hidden) placeShip(shipPosition.x, shipPosition.y);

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
    main.type = 'sawtooth';
    main.frequency.setValueAtTime(190, now);
    main.frequency.exponentialRampToValueAtTime(58, now + .42);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(390, now);
    harmonic.frequency.exponentialRampToValueAtTime(112, now + .38);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(310, now + .43);
    filter.Q.value = .8;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.095, now + .035);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .48);
    main.connect(filter);
    harmonic.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    main.start(now);
    harmonic.start(now);
    main.stop(now + .5);
    harmonic.stop(now + .5);
  } catch { /* Áudio opcional; nunca bloqueia o arraste. */ }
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
  event.stopPropagation();
  const rect = ship.getBoundingClientRect();
  dragState = { id: event.pointerId, dx: event.clientX - (rect.left + rect.width / 2), dy: event.clientY - (rect.top + rect.height / 2) };
  ship.classList.add('is-grabbed');
  shipWidget.classList.add('has-been-grabbed');
  shipStatus.textContent = 'Nave ativada. Use o ponteiro para posicionar em qualquer lugar da tela.';
  fireThrusterSound();
  try { ship.setPointerCapture(event.pointerId); } catch {}
});
ship.addEventListener('pointermove', event => {
  if (!dragState || dragState.id !== event.pointerId) return;
  event.preventDefault();
  placeShip(event.clientX - dragState.dx, event.clientY - dragState.dy);
  const edge = 58;
  if (document.body.classList.contains('site-open')) {
    if (event.clientY < edge) window.scrollBy(0, -Math.max(8, Math.round((edge - event.clientY) * .32)));
    else if (event.clientY > innerHeight - edge) window.scrollBy(0, Math.max(8, Math.round((event.clientY - innerHeight + edge) * .32)));
  }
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
recallButton?.addEventListener('click', () => {
  shipWidget.classList.remove('has-been-grabbed');
  const target = defaultShipPosition();
  placeShip(target.x, target.y);
  shipStatus.textContent = 'Nave GlaTu trazida de volta para perto.';
  ship.focus({ preventScroll: true });
});
sfxButton?.addEventListener('click', () => {
  sfxEnabled = !sfxEnabled;
  sfxButton.setAttribute('aria-pressed', String(sfxEnabled));
  sfxButton.setAttribute('aria-label', sfxEnabled ? 'Desligar efeitos sonoros da nave' : 'Ligar efeitos sonoros da nave');
  if (sfxLabel) sfxLabel.textContent = sfxEnabled ? 'SOM DA NAVE' : 'SOM DESLIGADO';
  try { localStorage.setItem('glatu-ship-sfx', String(sfxEnabled)); } catch {}
  if (sfxEnabled) fireThrusterSound();
});
window.addEventListener('resize', () => {
  if (!shipWidget.hidden && shipPosition.x) placeShip(shipPosition.x, shipPosition.y);
});
