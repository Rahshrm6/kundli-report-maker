// Checks the newer tools inside index.html: five-level Vimshottari and Tajika sahams against PyJHora (a port of
// Jagannatha Hora), numerology, Navagraha yantras, ghati-pal conversion and the Lal Kitab rin rules.
// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i); assert.ok(j > i, 'missing end ' + b); return html.slice(i, j); };
const A = new Function(cut('const Astro = (() => {', "if (typeof module !== 'undefined') module.exports = Astro;") + '; return Astro;')();
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'jhora-reference.json'), 'utf8'));
const PL = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const chartOf = ([y, m, d, hh, mm, lat, lon, tz]) => A.makeChart({ y, m, d, hh, mm, ss: 0, tz, lat, lon, nodeMode: 'mean', name: 't' });

test('Vimshottari down to prana dasha splits every period like Jagannatha Hora', () => {
  const vimSub = new Function('A', cut('function vimSub(P)', '\n') + '; return vimSub;')(A);
  for (const { in: inp, rows } of Object.values(ref.prana)) {
    const c = chartOf(inp), tz = inp[7], [, [Y0, M0, D0, H0]] = rows[0];
    // the reference uses geometric positions, so its whole time scale is shifted by a constant: align the first mahadasha
    const shift = c.vimshottari.periods[0].start - (A.localToJd(Y0, M0, D0, 0, 0, 0, tz) + H0 / 24);
    assert.ok(Math.abs(shift) < 0.25, `shift ${shift}`);
    for (const [[a, b, p, s, q], [Y, M, D, H]] of rows) {
      const jd = A.localToJd(Y, M, D, 0, 0, 0, tz) + H / 24 + shift;
      const md = c.vimshottari.periods.find(x => x.lord === PL[a] && x.start <= jd + 1e-3 && x.end > jd - 1e-3);
      const ad = md.ads.find(x => x.lord === PL[b] && x.start <= jd + 1e-3 && x.end > jd - 1e-3);
      const pd = ad.pds.find(x => x.lord === PL[p] && x.start <= jd + 1e-3 && x.end > jd - 1e-3);
      const sd = vimSub(pd).find(x => x.lord === PL[s] && x.start <= jd + 1e-3 && x.end > jd - 1e-3);
      const pr = vimSub(sd).find(x => x.lord === PL[q]);
      assert.ok(Math.abs(pr.start - jd) * 86400 < 1, `${PL[a]}>${PL[b]}>${PL[p]}>${PL[s]}>${PL[q]} off by ${((pr.start - jd) * 86400).toFixed(1)} s`);
    }
  }
});

test('Tajika sahams follow the Jagannatha Hora formulas, day and night', () => {
  const S = new Function('A', cut('const SAH_ORDER', 'function renderSahams') + '; return { SAH_ORDER, sahams };')(A);
  for (const [name, r] of Object.entries(ref.sahams)) {
    const c = chartOf(r.in), isDay = c.jd >= c.sunrise && c.jd < c.sunset;
    assert.equal(!isDay, r.night, `${name} day/night`);
    const sh = S.sahams(c.sid, c.ascSid, isDay);
    for (const k of S.SAH_ORDER) assert.ok(Math.abs(((sh[k] - r[k] + 540) % 360) - 180) * 60 < 2, `${name} ${k}: ${sh[k].toFixed(3)} vs ${r[k]}`);
  }
});

test('Numerology: Chaldean and Pythagorean name numbers, moolank and bhagyank', () => {
  const N = new Function('A', cut('const NUM_CH = ', 'function numCard(') + '; return { nameNums, dobNums, numRel, numRed };')(A);
  assert.deepEqual([N.nameNums('Ram', 'ch').tot, N.nameNums('Ram', 'ch').single], [7, 7]);        // R2 A1 M4
  assert.deepEqual([N.nameNums('Ram', 'py').tot, N.nameNums('Ram', 'py').single], [14, 5]);       // R9 A1 M4
  assert.equal(N.nameNums('राम', 'ch'), null);                                                     // needs Latin letters
  const d = N.dobNums('1947-08-15'); assert.equal(d.mool, 6); assert.equal(d.bhag, 8);           // 1+5; 1+5+0+8+1+9+4+7 = 35 -> 8
  assert.equal(N.numRed(29, true), 11); assert.equal(N.numRed(29), 2);
  assert.equal(N.numRel(1, 2), 'numFriendly');   // Sun and Moon are friends
  assert.equal(N.numRel(1, 8), 'numHard');       // Sun and Saturn
});

test('Navagraha yantras are magic squares with totals 15 (Sun) to 39 (Ketu)', () => {
  const Y = new Function(cut('const YANTRA0 = ', ';\n') + '; return YANTRA0;')();
  for (let k = 0; k < 9; k++) {
    const g = Y.map(r => r.map(v => v + k)), want = 15 + 3 * k, sums = [...g.map(r => r[0] + r[1] + r[2]), ...[0, 1, 2].map(j => g[0][j] + g[1][j] + g[2][j]), g[0][0] + g[1][1] + g[2][2], g[0][2] + g[1][1] + g[2][0]];
    assert.ok(sums.every(s => s === want), `yantra ${k}: ${sums}`);
  }
});

test('Ghati, pal and vipal convert exactly (1 ghati = 24 minutes)', () => {
  const ghParts = new Function(cut('function ghParts(g)', '\n') + '; return ghParts;')();
  assert.deepEqual(ghParts(60 / 24), [2, 30, 0]);       // one hour
  assert.deepEqual(ghParts(12 + 15 / 60 + 30 / 3600), [12, 15, 30]);
});

test('Lal Kitab rin rules pick the classical combinations', () => {
  const R = new Function(cut('const LK_RIN = ', 'function renderLkA') + '; return lkRins;')();
  const at = h => ({ planets: Object.fromEntries(PL.map(p => [p, { house: h[p] || 1 }])) });
  assert.deepEqual(R(at({ Ketu: 4, Sun: 3, Moon: 3, Mars: 3, Mercury: 3, Jupiter: 3, Venus: 3, Saturn: 3, Rahu: 10 })).map(x => x[0]), ['matri', 'behan']);
  assert.deepEqual(R(at({ Venus: 2, Mercury: 9, Rahu: 7, Sun: 7, Moon: 4, Mars: 3, Jupiter: 3, Saturn: 3, Ketu: 1 })).map(x => x[0]), ['pitri', 'stri', 'sambandhi']);
});
