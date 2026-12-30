import { patterns } from './space-complexity-model.mjs';
import { MB, estimateBytes, normalizeConfig, snapshot, formatMemory, allocationAt, estimateBreakdown } from './ram-simulator-model.mjs';

const $ = id => document.getElementById(id);

export function initRamSimulator({getSelection, setSelection, showTrace}) {
  let config = normalizeConfig({capacity:8, osMB:2048, backgroundMB:1024});
  let progress = 0, phase = 'ready', frame = 0;
  const bar = [...$('ramBar').children];
  const colors = ['#72b8f2', '#a89bff', '#36d6ba'];
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; }
  function readConfig() {
    config = normalizeConfig({capacity:$('capacity').value, osMB:$('osRange').value, backgroundMB:$('bgRange').value});
  }
  function syncConfig() {
    $('capacity').value = config.capacity;
    const totalMB = config.total / MB, osMB = config.os / MB, bgMB = config.background / MB;
    $('osRange').max = totalMB - bgMB;
    $('bgRange').max = totalMB - osMB;
    $('osRange').value = osMB; $('bgRange').value = bgMB;
    $('osValue').textContent = formatMemory(config.os);
    $('bgValue').textContent = formatMemory(config.background);
    $('closeApps').disabled = bgMB === 0;
  }
  function graph(requested, fits) {
    const svg = $('ramGraph');
    const width = Math.max(315, Math.round(svg.getBoundingClientRect().width || 680));
    const height = 230, left = 66, right = width - 15, top = 24, bottom = 190;
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const x = p => left + p * (right - left);
    const y = bytes => bottom - bytes / config.total * (bottom - top);
    const point = (p, bytes) => x(p).toFixed(2) + ',' + y(bytes).toFixed(2);
    const band = (low, high) => 'M' + point(0, low) + ' L' + point(1, low) +
      ' L' + point(1, high) + ' L' + point(0, high) + ' Z';
    const base = config.os + config.background;
    const stops = [0, .15, .55, .75, 1].filter(p => p < progress);
    stops.push(progress);
    const upper = stops.map(p => point(p, base + (fits ? requested * allocationAt(p) : 0)));
    const lower = [...stops].reverse().map(p => point(p, base));
    let html = '<text x="' + left + '" y="15">RAM usage</text>';
    for (const fraction of [0, .5, 1]) {
      const yy = y(config.total * fraction);
      html += '<line x1="' + left + '" x2="' + right + '" y1="' + yy + '" y2="' + yy + '" class="graph-grid"/>' +
        '<text x="' + (left-8) + '" y="' + (yy+4) + '" text-anchor="end">' + formatMemory(config.total*fraction) + '</text>';
    }
    html += '<path d="' + band(0, config.os) + '" fill="' + colors[0] + '" opacity=".65"/>' +
      '<path d="' + band(config.os, base) + '" fill="' + colors[1] + '" opacity=".7"/>';
    if (progress > 0 && fits) html += '<path d="M' + upper.join(' L') + ' L' + lower.join(' L') + ' Z" fill="' + colors[2] + '" opacity=".9"/>';
    html += '<line x1="' + left + '" x2="' + right + '" y1="' + top + '" y2="' + top + '" class="graph-cap"/>';
    for (const fraction of [0, .25, .5, .75, 1]) {
      html += '<text x="' + x(fraction) + '" y="208" text-anchor="middle">' + Math.round(fraction*100) + '%</text>';
    }
    html += '<text x="' + ((left+right)/2) + '" y="226" text-anchor="middle">Execution progress</text>';
    if (progress > 0) html += '<line x1="' + x(progress) + '" x2="' + x(progress) + '" y1="' + top + '" y2="' + bottom + '" class="graph-cursor"/>';
    svg.innerHTML = html;
  }
  function draw() {
    const {key, n} = getSelection();
    const requested = estimateBytes(key, n);
    $('ramFormula').textContent = 'Peak estimate: ' + estimateBreakdown(key, n);
    $('ramSelection').textContent = patterns[key].name + ' · ' + patterns[key].label + ' · n = ' + n.toLocaleString();
    const fraction = phase === 'ready' || phase === 'failed' ? 0 : allocationAt(progress);
    const s = snapshot(config, requested, fraction);
    const amounts = [config.os, config.background, s.allocated, s.remaining];
    amounts.forEach((v, i) => { bar[i].style.width = (v / config.total * 100) + '%'; });
    $('ramBar').setAttribute('aria-label', 'Operating system ' + formatMemory(config.os) +
      ', background ' + formatMemory(config.background) + ', algorithm ' + formatMemory(s.allocated) +
      ', available ' + formatMemory(s.remaining));
    const values = {totalRam:config.total, usedRam:s.used, systemRam:baseUsage(), availableRam:s.available,
      requestedRam:requested, allocatedRam:s.allocated, remainingRam:s.remaining};
    for (const [id, value] of Object.entries(values)) $(id).textContent = formatMemory(value);
    $('peakRam').textContent = s.fits ? formatMemory(s.available - requested) : 'Does not fit';
    $('ramProjection').textContent = s.fits
      ? 'At peak allocation, ' + formatMemory(s.available - requested) + ' would remain.'
      : 'The request exceeds available RAM by ' + formatMemory(s.shortage) + '.';
    $('ramProjection').classList.toggle('warning', !s.fits);
    graph(requested, s.fits);
  }
  function baseUsage() { return config.os + config.background; }
  function status(next, message) {
    phase = next;
    $('ramStatus').textContent = ({ready:'Ready', allocating:'Allocating memory', success:'Execution successful',
      failed:'Insufficient memory', releasing:'Releasing memory', released:'Memory released'})[next];
    $('ramStatus').dataset.state = next;
    $('ramMessage').textContent = message;
    $('ramMessage').dataset.state = next;
    $('runRam').disabled = ['allocating', 'releasing', 'success'].includes(next);
    $('releaseRam').disabled = next !== 'success';
  }
  function refresh() {
    stop(); progress = 0;
    showTrace(0);
    syncConfig();
    status('ready', 'Ready to simulate the selected algorithm. Available RAM reflects the current configuration.');
    draw();
  }
  function animate(to, duration, done) {
    stop();
    const from = progress;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress = to; showTrace(snapshot(config, estimateBytes(getSelection().key, getSelection().n)).fits ? allocationAt(progress) : 0, to === 1); draw(); done(); return;
    }
    let start;
    const tick = time => {
      if (start === undefined) start = time;
      const t = Math.min(1, (time - start) / duration);
      progress = from + (to - from) * t;
      showTrace(snapshot(config, estimateBytes(getSelection().key, getSelection().n)).fits ? allocationAt(progress) : 0, to === 1);
      draw();
      if (t < 1) frame = requestAnimationFrame(tick);
      else { frame = 0; done(); }
    };
    frame = requestAnimationFrame(tick);
  }
  $('runRam').addEventListener('click', () => {
    const {key, n} = getSelection(), requested = estimateBytes(key, n);
    const s = snapshot(config, requested);
    progress = 0;
    showTrace(0);
    status('allocating', 'Requesting ' + formatMemory(requested) + ' of additional memory…');
    animate(.75, 1500, () => {
      if (!s.fits) {
        status('failed', 'The algorithm cannot allocate the requested memory because available RAM is insufficient. Requested ' +
          formatMemory(requested) + ', available ' + formatMemory(s.available) + ', shortage ' + formatMemory(s.shortage) + '.');
      } else {
        status('success', 'Execution successful. ' + formatMemory(requested) + ' allocated; ' +
          formatMemory(s.available-requested) + ' remains available. Release memory to inspect the return to baseline.');
      }
      draw();
    });
  });
  $('releaseRam').addEventListener('click', () => {
    status('releasing', 'The simulated algorithm is releasing its working memory…');
    animate(1, 900, () => {
      status('released', 'Memory released. Available RAM returns to its starting value in this model. Actual reclamation depends on the runtime.');
      draw();
    });
  });
  $('capacity').addEventListener('change', () => { readConfig(); refresh(); });
  for (const id of ['osRange', 'bgRange']) $(id).addEventListener('input', () => { readConfig(); refresh(); });
  $('closeApps').addEventListener('click', () => {
    config = normalizeConfig({capacity:config.capacity, osMB:config.os/MB, backgroundMB:0}); refresh();
  });
  $('pressurePreset').addEventListener('click', () => {
    config = normalizeConfig({capacity:4, osMB:2048, backgroundMB:1536});
    setSelection('quadratic', 16384);
    refresh();
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => draw()).observe($('ramGraph'));
  else window.addEventListener('resize', draw);
  return {refresh};
}
