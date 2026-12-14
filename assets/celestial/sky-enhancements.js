(() => {
  'use strict';

  const CACHE_KEY = 'glatu-visual-satellites-v1';
  const CACHE_TTL = 2 * 60 * 60 * 1000;
  const FEED_URL = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle';
  const skyView = document.querySelector('#galaxy-view');
  const mapElement = document.querySelector('#celestial-map');
  const glowCanvas = document.querySelector('#star-glow-layer');
  const figureCanvas = document.querySelector('#constellation-art-layer');
  const planetCanvas = document.querySelector('#planet-sprite-layer');
  const waterCanvas = document.querySelector('#water-reflection-canvas');
  const satelliteCanvas = document.querySelector('#satellite-layer');
  const satelliteReadout = document.querySelector('#satellite-readout');
  if (!skyView || !mapElement || !glowCanvas || !figureCanvas || !planetCanvas || !waterCanvas || !satelliteCanvas) return;

  const figures = [
    {
      code: 'Her', name: 'HÉRCULES', ra: [-122, -88], dec: [14, 47],
      lines: [
        [[.49,.08],[.55,.18],[.46,.25],[.42,.43],[.55,.52],[.61,.35],[.57,.21]],
        [[.46,.25],[.30,.20],[.18,.13],[.08,.24]], [[.56,.25],[.72,.18],[.88,.09],[.95,.16]],
        [[.44,.43],[.30,.58],[.22,.79],[.31,.93]], [[.55,.51],[.68,.64],[.77,.84],[.70,.96]],
        [[.42,.43],[.50,.63],[.61,.35]], [[.30,.20],[.24,.11],[.17,.13]], [[.72,.18],[.82,.10],[.88,.09]]
      ],
      faces: [
        [[.46,.25],[.57,.21],[.61,.35],[.55,.52]], [[.46,.25],[.55,.52],[.42,.43]],
        [[.42,.43],[.55,.52],[.50,.63]], [[.55,.52],[.68,.64],[.61,.35]],
        [[.30,.20],[.46,.25],[.42,.43],[.30,.58]], [[.57,.21],[.72,.18],[.61,.35]],
        [[.42,.43],[.50,.63],[.30,.58]], [[.55,.52],[.50,.63],[.68,.64]]
      ]
    },
    {
      code: 'Lep', name: 'LEBRE', ra: [76, 92], dec: [-23, -12],
      lines: [
        [[.24,.57],[.12,.22],[.19,.05],[.28,.42],[.40,.53],[.58,.48],[.74,.36],[.89,.38]],
        [[.40,.53],[.50,.72],[.69,.78],[.84,.68],[.74,.36]],
        [[.50,.72],[.39,.92],[.55,.82],[.69,.78],[.78,.95]],
        [[.58,.48],[.64,.30],[.78,.24],[.89,.38]], [[.28,.42],[.24,.57],[.40,.53]]
      ],
      faces: [
        [[.19,.05],[.28,.42],[.12,.22]], [[.28,.42],[.40,.53],[.24,.57]],
        [[.40,.53],[.58,.48],[.50,.72]], [[.58,.48],[.74,.36],[.69,.78]],
        [[.50,.72],[.69,.78],[.55,.82]], [[.69,.78],[.84,.68],[.78,.95]],
        [[.64,.30],[.78,.24],[.74,.36]]
      ]
    },
    {
      code: 'Ori', name: 'ÓRION', ra: [72, 94], dec: [-11, 21],
      lines: [
        [[.46,.12],[.54,.17],[.60,.12]], [[.46,.12],[.42,.29],[.50,.39],[.59,.29],[.54,.17]],
        [[.42,.29],[.26,.34],[.10,.22]], [[.59,.29],[.75,.34],[.91,.22]],
        [[.42,.29],[.35,.53],[.28,.74],[.16,.92]], [[.59,.29],[.67,.53],[.75,.74],[.86,.92]],
        [[.35,.53],[.50,.57],[.67,.53]], [[.50,.39],[.50,.57],[.44,.77],[.50,.91],[.56,.77],[.50,.57]]
      ],
      faces: [
        [[.42,.29],[.50,.39],[.59,.29],[.50,.57]], [[.42,.29],[.35,.53],[.50,.57]],
        [[.59,.29],[.67,.53],[.50,.57]], [[.35,.53],[.28,.74],[.44,.77],[.50,.57]],
        [[.67,.53],[.75,.74],[.56,.77],[.50,.57]], [[.46,.12],[.54,.17],[.50,.39]]
      ]
    }
  ];

  const planetIllustrations = [
    { id: 'sol', file: 'soleil.webp', label: 'Sol', size: 1.28 },
    { id: 'mer', file: 'mercure.webp', label: 'Mercúrio', size: .82 },
    { id: 'ven', file: 'venus.webp', label: 'Vênus', size: .95 },
    { id: 'mar', file: 'mars.webp', label: 'Marte', size: .90 },
    { id: 'jup', file: 'jupiter.webp', label: 'Júpiter', size: 1.12 },
    { id: 'sat', file: 'saturne.webp', label: 'Saturno', size: 1.12 },
    { id: 'ura', file: 'uranus.webp', label: 'Urano', size: 1.00 },
    { id: 'nep', file: 'neptune.webp', label: 'Netuno', size: 1.00 }
  ];
  const planetImages = new Map();
  let planetImagesStarted = false;
  let planetaryPositions = [];
  let lastPlanetCalculation = Number.NEGATIVE_INFINITY;

  function loadPlanetImages() {
    if (planetImagesStarted) return;
    planetImagesStarted = true;
    planetIllustrations.forEach(planet => {
      const image = new Image();
      image.decoding = 'async';
      image.src = new URL(`assets/celestial/planets/images/${planet.file}`, document.baseURI).href;
      planetImages.set(planet.id, image);
    });
  }

  let active = false;
  let ready = false;
  let orbitData = [];
  let dataTimestamp = 0;
  let observer = { lat: -15.7939, lon: -47.8828, height: 0 };
  let satelliteLibPromise = null;
  let trackingStarted = false;
  let stars = null;
  let lastFrame = 0;
  let rafId = 0;
  let size = { width: 0, height: 0, dpr: 1 };
  let satPoints = [];
  let mapCanvas = null;
  let chartRect = null;

  function status(text, state = 'loading') {
    if (!satelliteReadout) return;
    satelliteReadout.textContent = text;
    satelliteReadout.dataset.state = state;
  }

  function resizeLayer(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.max(1, Math.round(window.innerWidth * dpr));
    const height = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function getChart() {
    if (!window.Celestial || !window.Celestial.mapProjection) return null;
    mapCanvas = mapElement.querySelector('canvas');
    if (!mapCanvas) return null;
    chartRect = mapCanvas.getBoundingClientRect();
    if (!chartRect.width || !chartRect.height) return null;
    const metrics = window.Celestial.metrics();
    if (!metrics || !metrics.width || !metrics.height) return null;
    return { metrics, rect: chartRect };
  }

  function project(ra, dec, chart) {
    try {
      const point = window.Celestial.mapProjection([ra, dec]);
      if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return null;
      const x = chart.rect.left + point[0] * chart.rect.width / chart.metrics.width;
      const y = chart.rect.top + point[1] * chart.rect.height / chart.metrics.height;
      const cx = chart.rect.left + chart.rect.width / 2;
      const cy = chart.rect.top + chart.rect.height / 2;
      const radius = Math.min(chart.rect.width, chart.rect.height) * .495;
      if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) return null;
      return { x, y };
    } catch {
      return null;
    }
  }

  function figureCoord(figure, uv) {
    const ra = figure.ra[0] + uv[0] * (figure.ra[1] - figure.ra[0]);
    const dec = figure.dec[1] - uv[1] * (figure.dec[1] - figure.dec[0]);
    return [ra, dec];
  }

  function isAboveHorizon(ra, dec, date) {
    const latitude = observer.lat * Math.PI / 180;
    const julianDay = date.getTime() / 86400000 + 2440587.5;
    const centuries = (julianDay - 2451545) / 36525;
    const gmst = 280.46061837 + 360.98564736629 * (julianDay - 2451545)
      + .000387933 * centuries * centuries - centuries * centuries * centuries / 38710000;
    const hourAngle = ((gmst + observer.lon - ra + 540) % 360 - 180) * Math.PI / 180;
    const declination = dec * Math.PI / 180;
    const sinAltitude = Math.sin(latitude) * Math.sin(declination)
      + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);
    return sinAltitude > 0;
  }

  function calculatePlanetPositions(now) {
    if (!window.Celestial?.getPlanet || now - lastPlanetCalculation < 4500) return;
    lastPlanetCalculation = now;
    const date = new Date();
    planetaryPositions = planetIllustrations.map(planet => {
      try {
        const result = window.Celestial.getPlanet(planet.id, date);
        const coordinates = Array.isArray(result) ? result : result?.ephemeris?.pos || result?.coordinates || result?.equatorial;
        const rawRa = Number(coordinates?.[0] ?? result?.ra);
        const dec = Number(coordinates?.[1] ?? result?.dec);
        const ra = Number.isFinite(rawRa) ? ((rawRa + 180) % 360 + 360) % 360 - 180 : NaN;
        return Number.isFinite(ra) && Number.isFinite(dec) ? { ...planet, ra, dec } : null;
      } catch {
        return null;
      }
    }).filter(Boolean);
  }

  function drawPlanetSprites(ctx, chart, now) {
    calculatePlanetPositions(now);
    const date = new Date();
    planetaryPositions.forEach(planet => {
      if (!isAboveHorizon(planet.ra, planet.dec, date)) return;
      const point = project(planet.ra, planet.dec, chart);
      const image = planetImages.get(planet.id);
      if (!point || !image?.complete || !image.naturalWidth) return;
      const baseSize = Math.max(25, Math.min(39, window.innerWidth * .034));
      const spriteSize = baseSize * planet.size;
      ctx.save();
      const glow = ctx.createRadialGradient(point.x, point.y, spriteSize * .08, point.x, point.y, spriteSize * .85);
      glow.addColorStop(0, 'rgba(197,174,255,.26)');
      glow.addColorStop(1, 'rgba(160,122,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, spriteSize * .85, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = .96;
      ctx.shadowColor = 'rgba(180,151,255,.44)';
      ctx.shadowBlur = 9;
      ctx.drawImage(image, point.x - spriteSize / 2, point.y - spriteSize / 2, spriteSize, spriteSize);
      ctx.restore();
    });
  }

  function drawFigures(ctx, chart) {
    const cx = chart.rect.left + chart.rect.width / 2;
    const cy = chart.rect.top + chart.rect.height / 2;
    const radius = Math.min(chart.rect.width, chart.rect.height) * .493;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    figures.forEach((figure, index) => {
      const colors = ['190,211,255', '190,212,255', '206,198,255'];
      const color = colors[index % colors.length];
      figure.faces.forEach((face, faceIndex) => {
        const projected = face.map(uv => project(...figureCoord(figure, uv), chart));
        if (projected.some(point => !point)) return;
        ctx.beginPath();
        ctx.moveTo(projected[0].x, projected[0].y);
        projected.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
        ctx.closePath();
        ctx.fillStyle = `rgba(${color},${faceIndex % 3 === 0 ? .11 : .055})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${color},.26)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      figure.lines.forEach(line => {
        const projected = line.map(uv => project(...figureCoord(figure, uv), chart));
        if (projected.length < 2 || projected.some(point => !point)) return;
        ctx.beginPath();
        ctx.moveTo(projected[0].x, projected[0].y);
        projected.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
        ctx.strokeStyle = `rgba(${color},.42)`;
        ctx.lineWidth = 1.15;
        ctx.shadowColor = 'rgba(141,178,255,.8)';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
      const label = project(...figureCoord(figure, [.5, .5]), chart);
      if (label) {
        ctx.save();
        ctx.font = '600 9px "DM Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(165,190,255,.85)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = `rgba(${color},.86)`;
        ctx.fillText(figure.name, label.x, label.y);
        ctx.restore();
      }
    });
    ctx.restore();
  }

  async function loadStars() {
    if (stars) return stars;
    try {
      const url = new URL('assets/celestial/data/stars.6.json', document.baseURI);
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`Catálogo estelar: HTTP ${response.status}`);
      const data = await response.json();
      stars = (data.features || []).filter(feature => Number(feature.properties?.mag) <= 1.8);
    } catch (error) {
      console.warn('Não foi possível carregar os halos das estrelas.', error);
      stars = [];
    }
    return stars;
  }

  function drawStarGlow(ctx, chart, now) {
    if (!stars) return;
    const pulse = .88 + Math.sin(now * .0011) * .08;
    stars.forEach(feature => {
      const [ra, dec] = feature.geometry.coordinates;
      const point = project(ra, dec, chart);
      if (!point) return;
      const mag = Number(feature.properties.mag) || 2;
      const radius = Math.max(2.4, 7.3 - mag * 1.7) * pulse;
      const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius * 1.8);
      gradient.addColorStop(0, 'rgba(240,239,255,.42)');
      gradient.addColorStop(.17, 'rgba(183,187,255,.2)');
      gradient.addColorStop(1, 'rgba(150,171,255,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function loadSatelliteLibrary() {
    if (window.satellite && window.satellite.twoline2satrec) return Promise.resolve(window.satellite);
    if (satelliteLibPromise) return satelliteLibPromise;
    satelliteLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('assets/celestial/lib/satellite.min.js', document.baseURI).href;
      script.onload = () => window.satellite?.twoline2satrec
        ? resolve(window.satellite)
        : reject(new Error('A biblioteca de propagação orbital não iniciou.'));
      script.onerror = () => reject(new Error('Não foi possível carregar a biblioteca de propagação orbital.'));
      document.head.appendChild(script);
    });
    return satelliteLibPromise;
  }

  function parseTle(text) {
    const lines = text.split(/\r?\n/).map(line => line.trimEnd()).filter(Boolean);
    const records = [];
    for (let i = 0; i < lines.length - 1; i++) {
      if (!lines[i].startsWith('1 ') || !lines[i + 1].startsWith('2 ')) continue;
      const name = i > 0 && !lines[i - 1].startsWith('1 ') && !lines[i - 1].startsWith('2 ')
        ? lines[i - 1].trim() : `SAT ${lines[i].slice(2, 7).trim()}`;
      records.push({ name, line1: lines[i], line2: lines[i + 1] });
      i++;
    }
    return records;
  }

  function parseCached() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (value && Array.isArray(value.records) && value.timestamp) return value;
    } catch {}
    return null;
  }

  async function loadOrbitalData() {
    const cached = parseCached();
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      dataTimestamp = cached.timestamp;
      orbitData = cached.records;
      status('ÓRBITAS ATUALIZADAS · ' + new Date(dataTimestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), 'ready');
      return;
    }
    status('BUSCANDO ÓRBITAS ATUALIZADAS…', 'loading');
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 15000);
      const response = await fetch(FEED_URL, { signal: controller.signal, cache: 'no-store' })
        .finally(() => window.clearTimeout(timeout));
      if (!response.ok) throw new Error(`Feed orbital HTTP ${response.status}`);
      const records = parseTle(await response.text());
      if (!records.length) throw new Error('O feed não retornou elementos orbitais.');
      dataTimestamp = Date.now();
      orbitData = records;
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: dataTimestamp, records })); } catch {}
      status(`ÓRBITAS CARGADAS · ${records.length} OBJETOS · ${new Date(dataTimestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, 'ready');
    } catch (error) {
      if (cached?.records?.length) {
        dataTimestamp = cached.timestamp;
        orbitData = cached.records;
        status('USANDO ÓRBITAS EM CACHE · ' + new Date(dataTimestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), 'ready');
      } else {
        status('RASTREAMENTO DE SATÉLITES INDISPONÍVEL', 'error');
        console.warn('Feed orbital indisponível; nenhum satélite fictício será exibido.', error);
      }
    }
  }

  function horizontalToEquatorial(azimuth, altitude, date) {
    const lat = observer.lat * Math.PI / 180;
    const sinDec = Math.sin(altitude) * Math.sin(lat)
      + Math.cos(altitude) * Math.cos(lat) * Math.cos(azimuth);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    const hourAngle = Math.atan2(
      -Math.cos(altitude) * Math.sin(azimuth),
      Math.sin(altitude) * Math.cos(lat)
        - Math.cos(altitude) * Math.sin(lat) * Math.cos(azimuth)
    );
    const jd = date.getTime() / 86400000 + 2440587.5;
    const centuries = (jd - 2451545) / 36525;
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545)
      + .000387933 * centuries * centuries - centuries * centuries * centuries / 38710000;
    const ra = ((gmst + observer.lon - hourAngle * 180 / Math.PI + 540) % 360) - 180;
    return [ra, dec * 180 / Math.PI];
  }

  function propagatePoint(record, date, satellite) {
    try {
      const satrec = record.satrec || (record.satrec = satellite.twoline2satrec(record.line1, record.line2));
      const state = satellite.propagate(satrec, date);
      if (!state?.position || !Number.isFinite(state.position.x)) return null;
      const gmst = satellite.gstime(date);
      const ecf = satellite.eciToEcf(state.position, gmst);
      const observerGd = {
        longitude: satellite.degreesToRadians(observer.lon),
        latitude: satellite.degreesToRadians(observer.lat),
        height: observer.height
      };
      const look = satellite.ecfToLookAngles(observerGd, ecf);
      if (!look || !Number.isFinite(look.elevation) || look.elevation <= 0) return null;
      const equatorial = horizontalToEquatorial(look.azimuth, look.elevation, date);
      return { ra: equatorial[0], dec: equatorial[1], elevation: look.elevation, azimuth: look.azimuth };
    } catch {
      return null;
    }
  }

  function calculateSatellites(now) {
    if (!orbitData.length || !window.satellite) {
      satPoints = [];
      return;
    }
    const satellite = window.satellite;
    const current = new Date(now);
    const samples = [new Date(now - 45000), new Date(now - 22500), current];
    const points = [];
    orbitData.forEach(record => {
      const trail = samples.map(date => propagatePoint(record, date, satellite));
      const latest = trail[trail.length - 1];
      if (!latest) return;
      points.push({ record, latest, trail });
    });
    points.sort((a, b) => b.latest.elevation - a.latest.elevation);
    satPoints = points.slice(0, 24);
    if (active && orbitData.length) {
      const visible = points.length;
      const updated = dataTimestamp ? new Date(dataTimestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
      status(`SATÉLITES VISÍVEIS ${visible} · DADOS ${updated}`, 'ready');
    }
  }

  function drawSatellites(ctx, chart) {
    satPoints.forEach(item => {
      const projectedTrail = item.trail.map(point => point && project(point.ra, point.dec, chart));
      const validTrail = projectedTrail.filter(Boolean);
      if (!validTrail.length) return;
      if (validTrail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(validTrail[0].x, validTrail[0].y);
        validTrail.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
        ctx.setLineDash([2, 5]);
        ctx.strokeStyle = 'rgba(114,219,255,.48)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const p = project(item.latest.ra, item.latest.dec, chart);
      if (!p) return;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
      glow.addColorStop(0, 'rgba(230,251,255,.95)');
      glow.addColorStop(.2, 'rgba(93,221,255,.62)');
      glow.addColorStop(1, 'rgba(61,198,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#eafcff';
      ctx.fill();
      ctx.font = '600 10px "DM Sans", Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(40,196,255,.65)';
      ctx.shadowBlur = 9;
      ctx.fillStyle = 'rgba(114,224,255,.92)';
      ctx.fillText('Satellite', p.x + 7, p.y - 2);
      ctx.shadowBlur = 0;
    });
  }

  function drawWater(ctx, now) {
    const sourceLayers = [glowCanvas, figureCanvas, planetCanvas, satelliteCanvas];
    if (!size.width || !size.height) return;
    if (waterCanvas.width !== Math.round(size.width * size.dpr) || waterCanvas.height !== Math.round(size.height * size.dpr * .47)) {
      waterCanvas.width = Math.round(size.width * size.dpr);
      waterCanvas.height = Math.round(size.height * size.dpr * .47);
      waterCanvas.style.width = '100%';
      waterCanvas.style.height = '100%';
    }
    const ctxWater = waterCanvas.getContext('2d');
    ctxWater.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    const width = size.width;
    const height = waterCanvas.height / size.dpr;
    const staging = drawWater.staging || (drawWater.staging = document.createElement('canvas'));
    if (staging.width !== Math.round(size.width * size.dpr) || staging.height !== Math.round(size.height * size.dpr)) {
      staging.width = Math.round(size.width * size.dpr);
      staging.height = Math.round(size.height * size.dpr);
    }
    const stage = staging.getContext('2d');
    stage.clearRect(0, 0, staging.width, staging.height);
    if (mapCanvas && chartRect && mapCanvas.width && mapCanvas.height) {
      stage.drawImage(
        mapCanvas, 0, 0, mapCanvas.width, mapCanvas.height,
        chartRect.left * size.dpr, chartRect.top * size.dpr,
        chartRect.width * size.dpr, chartRect.height * size.dpr
      );
    }
    sourceLayers.forEach(layer => {
      if (layer.width && layer.height) stage.drawImage(layer, 0, 0, staging.width, staging.height);
    });
    const horizonY = Math.round(staging.height * .53);
    const sourceHeight = Math.max(1, horizonY);
    const temp = drawWater.temp || (drawWater.temp = document.createElement('canvas'));
    if (temp.width !== waterCanvas.width || temp.height !== waterCanvas.height) {
      temp.width = waterCanvas.width;
      temp.height = Math.round(height * size.dpr);
    }
    const tempCtx = temp.getContext('2d');
    tempCtx.clearRect(0, 0, temp.width, temp.height);
    tempCtx.save();
    tempCtx.translate(0, temp.height);
    tempCtx.scale(1, -1);
    tempCtx.drawImage(staging, 0, 0, staging.width, sourceHeight, 0, 0, temp.width, temp.height);
    tempCtx.restore();
    ctxWater.clearRect(0, 0, width, height);
    ctxWater.globalCompositeOperation = 'screen';
    const strip = Math.max(7, Math.round(12 * size.dpr));
    for (let y = 0; y < temp.height; y += strip) {
      const progress = y / temp.height;
      const wave = Math.sin(y * .045 + now * .0017) * (2 + progress * 7)
        + Math.sin(y * .12 - now * .0011) * (1 + progress * 3);
      ctxWater.globalAlpha = .75 * (1 - progress * .56);
      const stripHeight = Math.min(strip, temp.height - y);
      ctxWater.drawImage(temp, 0, y, temp.width, stripHeight, wave, y / size.dpr, width, stripHeight / size.dpr);
    }
    ctxWater.globalAlpha = 1;
    ctxWater.globalCompositeOperation = 'source-over';
    skyView.style.setProperty('--water-drift', `${Math.sin(now * .001) * 3}px`);
  }

  function render(now) {
    rafId = 0;
    if (!active || !ready) return;
    if (now - lastFrame < 70) {
      rafId = requestAnimationFrame(render);
      return;
    }
    lastFrame = now;
    const chart = getChart();
    if (!chart) {
      rafId = requestAnimationFrame(render);
      return;
    }
    size.width = window.innerWidth;
    size.height = window.innerHeight;
    size.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    drawStarGlow(resizeLayer(glowCanvas), chart, now);
    drawFigures(resizeLayer(figureCanvas), chart);
    drawPlanetSprites(resizeLayer(planetCanvas), chart, now);
    drawSatellites(resizeLayer(satelliteCanvas), chart);
    drawWater(null, now);
    rafId = requestAnimationFrame(render);
  }

  function startRender() {
    if (!active || !ready || rafId) return;
    lastFrame = 0;
    rafId = requestAnimationFrame(render);
  }

  async function startTracking() {
    if (trackingStarted) return;
    trackingStarted = true;
    try {
      await loadSatelliteLibrary();
      await loadOrbitalData();
      calculateSatellites(Date.now());
      window.setInterval(() => {
        if (!active || !ready) return;
        calculateSatellites(Date.now());
      }, 5000);
    } catch (error) {
      trackingStarted = false;
      status('RASTREAMENTO DE SATÉLITES INDISPONÍVEL', 'error');
      console.warn('Não foi possível iniciar o rastreamento orbital.', error);
    }
  }

  function onReady(event) {
    ready = true;
    const position = event.detail || {};
    if (Number.isFinite(position.lat)) observer.lat = position.lat;
    if (Number.isFinite(position.lon)) observer.lon = position.lon;
    loadStars();
    if (active) {
      startRender();
      startTracking();
    }
  }

  function onEnter() {
    active = true;
    loadPlanetImages();
    if (ready) {
      startRender();
      if (!orbitData.length) startTracking();
    }
  }

  function onExit() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function onLocation(event) {
    const position = event.detail || {};
    if (Number.isFinite(position.lat)) observer.lat = position.lat;
    if (Number.isFinite(position.lon)) observer.lon = position.lon;
    if (ready && orbitData.length) calculateSatellites(Date.now());
    lastPlanetCalculation = Number.NEGATIVE_INFINITY;
  }

  window.addEventListener('glatu:celestial-ready', onReady);
  window.addEventListener('glatu:galaxy-enter', onEnter);
  window.addEventListener('glatu:galaxy-exit', onExit);
  window.addEventListener('glatu:location-update', onLocation);
  window.addEventListener('resize', () => { lastFrame = 0; }, { passive: true });

  try {
    const stored = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (stored?.records?.length) {
      orbitData = stored.records;
      dataTimestamp = stored.timestamp || 0;
    }
  } catch {}
})();
