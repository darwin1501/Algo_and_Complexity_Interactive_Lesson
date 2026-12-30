// Simplified peak auxiliary-memory estimates. These are not measurements of the host.
export const MB = 1024 ** 2;
export const GB = 1024 ** 3;
export const MAX_N = 100000;
export const capacities = [2, 4, 8, 16];
const align8 = bytes => Math.ceil(bytes / 8) * 8;
const intArray = n => align8(16 + 4 * n);

export function estimateBytes(key, n) {
  if (!Number.isInteger(n) || n < 1 || n > (key === 'factorial' ? 20 : MAX_N)) {
    throw new RangeError('Input size is outside the supported range.');
  }
  switch (key) {
    case 'constant': return 8; // sum and index, two modeled int slots
    case 'linear': return intArray(n) + 12;
    case 'quadratic': return align8(16 + 4 * n) + n * intArray(n) + 16;
    case 'logarithmic': return (Math.floor(Math.log2(n)) + 1) * 64;
    case 'factorial': return n * 64;
    default: throw new RangeError('Unknown algorithm.');
  }
}

export function normalizeConfig({capacity, osMB, backgroundMB}) {
  const totalGB = capacities.includes(Number(capacity)) ? Number(capacity) : 8;
  const totalMB = totalGB * 1024;
  const os = Math.min(totalMB, Math.max(0, Math.round(Number(osMB) || 0)));
  const background = Math.min(totalMB - os, Math.max(0, Math.round(Number(backgroundMB) || 0)));
  return {capacity:totalGB, total:totalMB * MB, os:os * MB, background:background * MB};
}

export function snapshot(config, requested, fraction = 0) {
  const available = config.total - config.os - config.background;
  const fits = requested <= available;
  const allocated = fits ? Math.min(requested, Math.max(0, Math.round(requested * fraction))) : 0;
  return {
    available, fits, allocated, used:config.os + config.background + allocated,
    remaining:available - allocated, shortage:Math.max(0, requested - available)
  };
}

export function formatMemory(bytes) {
  if (bytes >= GB) return (bytes / GB).toLocaleString('en-US', {maximumFractionDigits:2}) + ' GB';
  if (bytes >= MB) return (bytes / MB).toLocaleString('en-US', {maximumFractionDigits:2}) + ' MB';
  if (bytes >= 1024) return (bytes / 1024).toLocaleString('en-US', {maximumFractionDigits:2}) + ' KB';
  return bytes.toLocaleString('en-US') + ' B';
}

// The chart uses a peak allocation followed by a simulated release.
export function allocationAt(progress) {
  if (progress <= .15) return 0;
  if (progress < .55) return (progress - .15) / .4;
  if (progress <= .75) return 1;
  return Math.max(0, (1 - progress) / .25);
}

export function estimateBreakdown(key, n) {
  const total = estimateBytes(key, n);
  const number = value => value.toLocaleString('en-US');
  let expression;
  switch (key) {
    case 'constant': expression = '2 int slots × 4 B'; break;
    case 'linear': expression = number(intArray(n)) + ' B aligned array + 12 B local slots'; break;
    case 'quadratic':
      expression = number(align8(16 + 4*n)) + ' B outer array + ' + number(n) +
        ' × ' + number(intArray(n)) + ' B row + 16 B local slots';
      break;
    default: expression = number(total / 64) + ' peak frames × 64 B';
  }
  return expression + ' = ' + number(total) + ' B';
}
