// Checks the calculation engine inside index.html against Swiss Ephemeris and classical worked examples.
// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i); assert.ok(j > i, 'missing end ' + b); return html.slice(i, j); };
const A = new Function(cut('const Astro = (() => {', "if (typeof module !== 'undefined') module.exports = Astro;") + '; return Astro;')();
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'se-reference.json'), 'utf8'));
const arcsec = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 3600;

test('planets, mean and true node agree with Swiss Ephemeris (Lahiri)', () => {
  const lim = { Sun: 3, Moon: 3, Mercury: 3, Venus: 3, Mars: 3, Jupiter: 3, Saturn: 3, MeanRahu: 3, TrueRahu: 5 };
  for (const c of ref.cases) {
    const pm = A.positions(c.jdUT, 'mean'), pt = A.positions(c.jdUT, 'true');
    for (const p of ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) assert.ok(arcsec(pm.sid[p], c.sid[p]) < lim[p], `${p} at JD ${c.jdUT}: ${arcsec(pm.sid[p], c.sid[p]).toFixed(1)}"`);
    assert.ok(arcsec(pm.sid.Rahu, c.sid.MeanRahu) < lim.MeanRahu, `mean node ${arcsec(pm.sid.Rahu, c.sid.MeanRahu).toFixed(1)}"`);
    assert.ok(arcsec(pt.sid.Rahu, c.sid.TrueRahu) < lim.TrueRahu, `true node ${arcsec(pt.sid.Rahu, c.sid.TrueRahu).toFixed(1)}"`);
  }
});

test('KP ruling day lord follows local sunrise in the place of judgement', () => {
  const day = (y, m, d, hh, mm, tz, lat, lon) => A.kpHorary(1, A.localToJd(y, m, d, hh, mm, 0, tz), lat, lon, 'mean', tz).ruling.day;
  assert.equal(day(2026, 12, 3, 6, 30, 5.5, 28.61, 77.21), 'Mercury'); // Thursday before sunrise in Delhi is still Wednesday
  assert.equal(day(2026, 12, 3, 7, 30, 5.5, 28.61, 77.21), 'Jupiter');
  assert.equal(day(2026, 12, 3, 21, 0, -5, 40.71, -74.0), 'Jupiter'); // New York evening: UT is already Friday
  assert.equal(day(2026, 12, 4, 5, 0, -5, 40.71, -74.0), 'Jupiter');
});

test('Tara koota keeps the classical rule: only 3rd, 5th and 7th taras lose points', () => {
  const src = cut('const tara = (from, to) =>', ';\n');
  const tara = new Function('return ' + src.replace('const tara = ', ''))();
  assert.equal(tara(4, 4), 1.5);  // same nakshatra: Janma tara, full points in this direction
  assert.equal(tara(0, 2), 0);    // Vipat
  assert.equal(tara(0, 1), 1.5);  // Sampat
});

test('Shadbala Hora uses 60-minute horas from sunrise and stays finite where the Sun does not rise', () => {
  const c = A.makeChart({ y: 2000, m: 1, d: 1, hh: 10, mm: 30, ss: 0, tz: 5.5, lat: 28.61, lon: 77.21, name: 't' });  // Saturday, Delhi, sunrise 07:13
  const s = A.shadbala(c);
  assert.equal(s.weekLord, 'Saturn'); assert.equal(s.horaLord, 'Sun');  // 4th hora after sunrise
  const polar = A.shadbala(A.makeChart({ y: 2026, m: 12, d: 15, hh: 12, mm: 0, ss: 0, tz: 1, lat: 69.65, lon: 18.96, name: 'p' }));
  assert.ok(Object.values(polar.planets).every(x => Number.isFinite(x.total)));
});

test('Ashtottari gives Abhijit its own share in the Saturn group', () => {
  const ctx = { A };
  const fn = new Function('A', cut('const AO = [', '// when Ashtottari is used') + '; return { aoPart, ashtottari };')(A);
  const ab = fn.aoPart(278); assert.equal(ab.g, 4); assert.equal(ab.part, 2);          // Abhijit
  const sr = fn.aoPart(285); assert.equal(sr.part, 3);                                  // rest of Shravana
  const ua = fn.aoPart(270); assert.equal(ua.part, 1); assert.ok(Math.abs(ua.f - (270 - 800 / 3) / 10) < 1e-9);
  const c = A.makeChart({ y: 2000, m: 1, d: 1, hh: 10, mm: 30, ss: 0, tz: 5.5, lat: 28.61, lon: 77.21, name: 't' });
  const ao = fn.ashtottari(c); assert.ok(ao.length >= 8 && ao.every(m => m.end > m.start));
});

test('Tajik Panchavargiya Bala reproduces the worked example of K.S. Charak (Varshaphala, ch. VI)', () => {
  const code = cut('const V_EX = ', 'function muddaDasha(c, v)');
  const V = new Function('A', code + '; return { pvBala, varsheshwar, tajikYogas };')(A);
  const ex = { Sun: [4, 3 + 50 / 60, 10], Moon: [1, 9 + 40 / 60, 7], Mars: [7, 7 + 42 / 60, 1], Mercury: [4, 18 + 20 / 60, 10], Jupiter: [8, 9 + 38 / 60, 2], Venus: [4, 21 + 45 / 60, 10], Saturn: [6, 17 + 13 / 60, 12] };
  const positions = {}; for (const [p, [s, d, h]] of Object.entries(ex)) positions[p] = { sign: s, deg: d, lon: s * 30 + d, house: h };
  const v = { positions, varshaLagna: 7, isDay: true, munthaLord: 'Jupiter', officeBearers: { munthaLord: 'Jupiter', janmaLagnaLord: 'Mars', varshaLagnaLord: 'Mars', triRashiPati: 'Sun', dinRatriPati: 'Sun' }, motion: { Sun: 0.98, Moon: 13.2, Mars: 0.5, Mercury: 1.1, Jupiter: 0.15, Venus: 1.2, Saturn: 0.08 } };
  const book = { Sun: 14.337, Moon: 8.875, Mars: 14.016, Mercury: 13.008, Jupiter: 14.766, Venus: 5.666, Saturn: 16.796 };
  for (const p in book) assert.ok(Math.abs(V.pvBala(p, v).vishwa - book[p]) < 0.005, `${p} ${V.pvBala(p, v).vishwa.toFixed(3)} vs ${book[p]}`);
  assert.equal(V.varsheshwar(v), 'Sun'); // Jupiter is strongest but does not see the year lagna
});

test('Delta-T joins smoothly at the 1860 boundary', () => {
  const c1 = A.positions(A.localToJd(1859, 12, 31, 12, 0, 0, 0), 'mean'), c2 = A.positions(A.localToJd(1860, 1, 1, 12, 0, 0, 0), 'mean');
  assert.ok(Math.abs(((c2.sid.Moon - c1.sid.Moon + 540) % 360) - 180 - 13.2) < 2.5);
});
