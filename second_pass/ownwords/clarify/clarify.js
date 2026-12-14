/* One optional next-letter question. No target, storage or mutable session state. */
(function (g, create) {
  const api = create();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else g.Clarify = api;
})(globalThis, function () {
  'use strict';
  const norm = w => w.normalize('NFC').toLowerCase().replaceAll('’', "'");
  function recommend(r, proposals) {
    if (!r?.hints || !Array.isArray(r.words) || !Array.isArray(proposals)) return null;
    const slots = Object.keys(r.hints).map(Number).sort((a,b) => a-b);
    // Stop offering once the writer has edited any hint in this round.
    if (slots.length < 2 || slots.some(i => !Number.isInteger(i) || i < 0 ||
        i >= r.words.length || typeof r.hints[i] !== 'string' ||
        Array.from(r.hints[i]).length !== 1 ||
        norm(r.hints[i]) !== norm(Array.from(r.words[i])[0] ?? ''))) return null;

    // Writer.repairs already enforces locks and rejection. Repeated copies of the
    // same phrase are one hypothesis, even if emitted with inconsistent weights.
    const unique = new Map();
    for (const p of proposals.slice(0, 12)) {
      if (!(p?.probability > 0) || !Number.isFinite(p.probability) ||
          !Array.isArray(p.words) || p.words.length !== r.words.length ||
          p.words.some(w => typeof w !== 'string' || !w)) continue;
      const words = p.words.map(norm);
      if (slots.some(i => !words[i].startsWith(norm(r.hints[i])))) continue;
      const key = JSON.stringify(words);
      if ((unique.get(key)?.weight ?? 0) < p.probability)
        unique.set(key, {words, weight:p.probability});
    }
    if (unique.size < 2) return null;
    let best = null;
    for (const index of slots) {
      const prefix = norm(r.hints[index]);
      const mass = new Map();
      let total = 0;
      for (const {words, weight} of unique.values()) {
        // An empty suffix is a distinct answer, meaning "the word ends here".
        const answer = Array.from(words[index].slice(prefix.length))[0] ?? '';
        mass.set(answer, (mass.get(answer) ?? 0) + weight);
        total += weight;
      }
      if (mass.size < 2 || !Number.isFinite(total)) continue;
      // The answer is deterministic given the phrase, so I(phrase; answer) = H(answer).
      let bits = 0;
      for (const weight of mass.values()) {
        const p = weight / total;
        if (p > 0) bits -= p * Math.log2(p);
      }
      if (bits > 0 && (!best || bits > best.bits + 1e-12)) best = {index, bits};
    }
    return best;
  }
  return Object.freeze({recommend});
});
