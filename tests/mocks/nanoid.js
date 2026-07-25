let counter = 0;

function nanoid(size = 21) {
  // Simple deterministic-ish ID for tests (avoids nanoid ESM/CJS parsing issues in Jest)
  counter += 1;
  const base = `test_${counter}_`;
  const pad = 'x'.repeat(Math.max(0, size - base.length));
  return (base + pad).slice(0, size);
}

module.exports = { nanoid };
