// Which of two versions of devloop is the newer one.

/** Whether version `a` is newer than version `b`. Both look like `0.1.0` or `0.1.0-rc.1`. */
export function isNewer(a, b) {
  const [one, other] = [parse(a), parse(b)];
  const i = one.numbers.findIndex((number, at) => number !== other.numbers[at]);
  if (i !== -1) return one.numbers[i] > other.numbers[i];
  // A pre-release comes before its release.
  if (!one.pre || !other.pre) return !one.pre && Boolean(other.pre);
  return one.pre.localeCompare(other.pre, 'en', { numeric: true }) > 0;
}

function parse(version) {
  const [, numbers, pre] = /^([\d.]+)(?:-(.+))?$/.exec(version);
  return { numbers: numbers.split('.').map(Number), pre };
}
