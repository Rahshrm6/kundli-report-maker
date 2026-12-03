// Vimshottari boundaries at all five levels, the 120-year horizon, and date lookups in the past and the future,
// for twelve neutral charts (one per lagna). Run with: node --test tests/*.cjs
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i); assert.ok(j > i, 'missing end ' + b); return html.slice(i, j); };
const A = new Function(cut('const Astro = (() => {', "if (typeof module !== 'undefined') module.exports = Astro;") + '; return Astro;')();
const vimSub = new Function('A', cut('function vimSub(P)', '\n') + '; return vimSub;')(A);
const LIFE = Number(cut('const LIFE_YRS = ', ';').replace('const LIFE_YRS = ', ''));
// Delhi, 15 March 2000, at hours chosen so that the lagna walks through all twelve signs
const charts = [0, 2, 4, 5, 7, 8, 10, 12, 14, 16, 19, 21].map((hh, i) => A.makeChart({ y: 2000, m: 3, d: 15, hh, mm: 7, ss: 0, tz: 5.5, lat: 28.61, lon: 77.21, nodeMode: 'mean', name: 't' + i }));
const eps = 1e-6;
const contiguous = (parent, kids, what) => {
  assert.ok(Math.abs(kids[0].start - parent.start) < eps, `${what}: first child starts with the parent`);
  assert.ok(Math.abs(kids[kids.length - 1].end - parent.end) < eps, `${what}: last child ends with the parent`);
  for (let i = 1; i < kids.length; i++) assert.ok(Math.abs(kids[i].start - kids[i - 1].end) < eps, `${what}: gap or overlap`);
  assert.equal(kids[0].lord, parent.lord, `${what}: the first sub-period belongs to the parent lord`);
};

test('the twelve test charts cover all twelve lagnas', () => {
  assert.deepEqual([...new Set(charts.map(c => c.lagna))].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test('report horizon is 120 years and the dasha table covers it for every chart', () => {
  assert.equal(LIFE, 120);
  for (const c of charts) assert.ok(c.vimshottari.periods[c.vimshottari.periods.length - 1].end - c.jd >= LIFE * A.YR, 'periods must reach age 120');
});

test('MD, AD, PD, sookshma and prana are contiguous and nested, for 120 years', () => {
  for (const c of charts) {
    const P = c.vimshottari.periods;
    for (let i = 1; i < P.length; i++) assert.ok(Math.abs(P[i].start - P[i - 1].end) < eps, 'MD gap');
    assert.ok(P[0].start <= c.jd && P[0].end > c.jd, 'birth falls inside the first mahadasha');
    for (const md of P.filter(m => m.start < c.jd + LIFE * A.YR)) {
      contiguous(md, md.ads, 'AD');
      for (const ad of md.ads) {
        contiguous(ad, ad.pds, 'PD');
        const pd = ad.pds[(md.ads.indexOf(ad) * 7) % 9], sds = vimSub(pd); contiguous(pd, sds, 'SD');
        contiguous(sds[4], vimSub(sds[4]), 'Prana');
      }
    }
  }
});

test('dasha on any date: every level contains the date, from birth to age 120', () => {
  for (const c of charts) for (const age of [0.001, 0.5, 7.3, 18, 33.33, 47.9, 64, 81.5, 99.9, 112, 119.99]) {
    const jd = c.jd + age * A.YR, r = A.currentDasha(c, jd);
    assert.ok(r, `lookup at age ${age}`);
    const sd = vimSub(r.pd).find(x => jd >= x.start && jd < x.end), pr = vimSub(sd).find(x => jd >= x.start && jd < x.end);
    for (const x of [r.md, r.ad, r.pd, sd, pr]) assert.ok(x && jd >= x.start && jd < x.end, `level at age ${age}`);
  }
});

test('the balance at birth follows the Moon in its nakshatra', () => {
  for (const c of charts) {
    const NAK = 360 / 27, f = (c.sid.Moon % NAK) / NAK, md = c.vimshottari.periods[0], yrs = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 }[md.lord];
    assert.ok(Math.abs((md.end - c.jd) / A.YR - (1 - f) * yrs) < 1e-6, 'balance of the first mahadasha');
  }
});
