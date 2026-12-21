/**
 * Formats a unique internal patient number in the collision-safe HU-YYYY-00001 format.
 */
export function formatPatientNumber(year, sequenceNumber) {
  const padded = String(sequenceNumber).padStart(5, '0');
  return `HU-${year}-${padded}`;
}

/**
 * Generates the next sequential patient number for the current year given existing patient numbers.
 */
export function getNextPatientNumber(existingNumbers = [], year = new Date().getFullYear()) {
  const prefix = `HU-${year}-`;
  let maxSeq = 0;
  for (const num of existingNumbers) {
    if (typeof num === 'string' && num.startsWith(prefix)) {
      const parsed = Number.parseInt(num.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return formatPatientNumber(year, maxSeq + 1);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}
