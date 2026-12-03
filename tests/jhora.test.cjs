// Compares the engine inside index.html with PyJHora, the open Python port of Jagannatha Hora, on eight neutral charts.
// The data file is made by tools/reference/make_jhora_reference.py; REFERENCE.md lists versions, sample sizes and tolerances.
// Run with: node --test tests/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); assert.ok(i >= 0, 'missing ' + a); const j = html.indexOf(b, i); assert.ok(j > i, 'missing end ' + b); return html.slice(i, j); };
const A = new Function(cut('const Astro = (() => {', "if (typeof module !== 'undefined') module.exports = Astro;") + '; return Astro;')();
const X = new Function('A', cut('// ---------- calculations', 'function doshas(') + '\n' + cut('// Ashtottari (108 years)', '// South Indian ten porutham') + '; return { ashtottari, charaDasha, specialLagnas, arudhaPadas };')(A);
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'jhora-reference.json'), 'utf8')).checks;
const PL = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const arcsec = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 3600;
const charts = Object.entries(ref).map(([name, r]) => {
  const [y, m, d, hh, mm, lat, lon, tz] = r.in, inp = { y, m, d, hh, mm, ss: 0, tz, lat, lon, name };
  // PyJHora uses true nodes and the centre of the Sun's disc for sunrise; the app offers both settings
  const c = A.makeChart({ ...inp, nodeMode: 'mean' }), ct = A.makeChart({ ...inp, nodeMode: 'true' }), cc = A.makeChart({ ...inp, nodeMode: 'mean', rise: 'center' });
  A.setRiseMode('visible');
  return { name, r, tz, c, ct, cc };
});
const local = (Y, M, D, H, tz) => A.localToJd(Y, M, D, 0, 0, 0, tz) + H / 24;

test('planet and lagna longitudes match within 60" (PyJHora gives geometric positions, the app apparent ones)', () => {
  for (const { name, r, c, ct } of charts) for (const [p, s, l] of r.pos) {
    const mine = p === 'L' ? c.ascSid : (+p >= 7 ? ct : c).sid[PL[+p]];
    assert.ok(arcsec(mine, s * 30 + l) < 60, `${name} ${p === 'L' ? 'lagna' : PL[+p]} ${arcsec(mine, s * 30 + l).toFixed(1)}"`);
  }
});
test('all fifteen divisional charts D2 to D60 put every planet and the lagna in the same sign', () => {
  for (const { name, r, c, ct } of charts) {
    const vt = A.vargaTable(c), vtt = A.vargaTable(ct);
    for (const f in r.varga) for (const [p, s] of r.varga[f]) assert.equal(p === 'L' ? vt[f].lagna : (+p >= 7 ? vtt : vt)[f][PL[+p]], s, `${name} D${f} ${p === 'L' ? 'lagna' : PL[+p]}`);
  }
});
test('panchang (tithi, nakshatra and pada, yoga, karana, weekday) and sunrise and sunset within 20 seconds', () => {
  for (const { name, r, tz, c, cc } of charts) {
    const pc = c.panchang, loc = jd => ((jd + tz / 24 + 0.5) % 1) * 24;
    assert.deepEqual([pc.tithi, c.moonNak.index + 1, c.moonNak.pada, pc.yoga, pc.karana, pc.weekday], [r.tithi[0], r.nak[0], r.nak[1], r.yoga[0], r.karana[0], r.vaara], name);
    assert.ok(Math.abs(loc(cc.sunrise) - r.sunrise[0]) * 3600 < 20, `${name} sunrise ${((loc(cc.sunrise) - r.sunrise[0]) * 3600).toFixed(0)} s`);
    assert.ok(Math.abs(loc(cc.sunset) - r.sunset[0]) * 3600 < 20, `${name} sunset ${((loc(cc.sunset) - r.sunset[0]) * 3600).toFixed(0)} s`);
  }
});
test('Ashtakavarga: same bindus for Sun, Mars, Mercury, Jupiter and Saturn; Moon and Venus differ only by the known table variant', () => {
  const sum = a => a.reduce((x, y) => x + y, 0);
  for (const { name, r, c } of charts) {
    for (const i of [0, 2, 3, 4, 6]) assert.deepEqual(c.ashtakavarga.bav[PL[i]], r.bav[i], `${name} ${PL[i]}`);
    // PyJHora's Moon table differs in three rows (from Moon, Mars, Jupiter) and its Venus table in one (from Mars);
    // the app keeps the rows printed in BPHS editions and Ashtakavarga books. The totals are fixed either way.
    assert.equal(sum(c.ashtakavarga.bav.Moon), 49); assert.equal(sum(r.bav[1]), 49);
    assert.equal(sum(c.ashtakavarga.bav.Venus), 52); assert.equal(sum(r.bav[5]), 52);
    assert.equal(sum(c.ashtakavarga.sav), 337); assert.equal(sum(r.sav), 337);
  }
});
test('Vimshottari antardashas, Yogini and Ashtottari mahadashas start within half a day', () => {
  for (const { name, r, tz, c } of charts) {
    const ads = []; for (const md of c.vimshottari.periods) for (const ad of md.ads) ads.push([md.lord, ad.lord, ad.start]);
    for (const [[a, b], [Y, M, D, H]] of r.vim[1].slice(0, 30)) {
      const jd = local(Y, M, D, H, tz), hit = ads.find(x => x[0] === PL[a] && x[1] === PL[b] && Math.abs(x[2] - jd) < 400);
      assert.ok(hit && Math.abs(hit[2] - jd) < 0.5, `${name} ${PL[a]}-${PL[b]} ${hit ? (hit[2] - jd).toFixed(2) + ' d' : 'missing'}`);
    }
    // Ashtottari: the app gives Abhijit its own share in Saturn's group (Purva Ashadha, Uttara Ashadha, Shravana), PyJHora does not,
    // so charts with the Moon in those three nakshatras are left out of the Ashtottari check
    const ao = [19, 20, 21].includes(c.moonNak.index) ? [] : [['ashtottari', X.ashtottari(c)]];
    for (const [key, list] of [['yogini', c.yogini], ...ao]) {
      const starts = []; let prev = null;
      for (const [[mdI], [Y, M, D, H]] of r[key === 'yogini' ? 'yog' : 'ao']) if (mdI !== prev) { starts.push([mdI, local(Y, M, D, H, tz)]); prev = mdI; }
      for (const [mdI, jd] of starts.slice(1, 6)) {
        const hit = list.find(x => Math.abs(x.start - jd) < 3);
        assert.ok(hit && hit.lord === PL[mdI] && Math.abs(hit.start - jd) < 0.5, `${name} ${key} ${PL[mdI]} ${hit ? hit.lord + ' ' + (hit.start - jd).toFixed(2) + ' d' : 'missing'}`);
      }
    }
  }
});
test('Chara dasha (both P.V.R. Narasimha Rao and K.N. Rao methods): same signs and years', () => {
  for (const { name, r, ct } of charts) for (const [rk, school] of [['chara', 'pvr'], ['charaKn', 'knrao']]) {
    const mine = X.charaDasha(ct, school).filter(x => x.years > 0), theirs = r[rk].filter(x => x[2] > 0);
    theirs.slice(0, 12).forEach(([[s], , yrs], i) => assert.ok(mine[i] && mine[i].sign === s && Math.abs(mine[i].years - yrs) < 0.01, `${name} ${school} #${i}`));
  }
});
test('chara karakas (eight, with Rahu) and the twelve arudha padas', () => {
  const order = ['AK', 'AmK', 'BK', 'MK', 'PiK', 'PK', 'GK', 'DK'];
  for (const { name, r, ct } of charts) {
    const d = A.proDetails(ct);
    assert.deepEqual(order.map(k => Object.keys(d.planets).find(p => d.planets[p].karaka8 === k)), r.karakas.map(i => PL[i]), `${name} karakas`);
    const ap = X.arudhaPadas(ct, 'pvr');
    assert.deepEqual(Array.from({ length: 12 }, (_, i) => ap[i + 1]), r.arudha, `${name} arudhas`);
  }
});
test('special lagnas: bhava, hora and ghati lagna differ only by the Sun\'s motion since sunrise; sree lagna within 0.5 degree; indu lagna sign', () => {
  // the app counts from the Sun's position at sunrise (BPHS), PyJHora from the Sun's position at birth
  for (const { name, r, cc } of charts) {
    A.setRiseMode('center'); const sl = X.specialLagnas(cc), f = A.dayFrame(cc); A.setRiseMode('visible');
    const dSun = Math.abs(((A.bodySid('Sun', cc.jd) - A.bodySid('Sun', f.rise) + 540) % 360) - 180), sameDay = new Date((f.rise - 2440587.5 + cc.input.tz / 24) * 864e5).getUTCDate() === cc.input.d; // born after that day's sunrise
    for (const [k, rk] of [['bhava', 'bhavaL'], ['hora', 'horaL'], ['ghati', 'ghatiL']]) {
      const t = r[rk], diff = Math.abs(((sl[k] - (t[0] * 30 + t[1]) + 540) % 360) - 180);
      assert.ok(diff <= dSun + 0.2, `${name} ${k} lagna off by ${diff.toFixed(2)} degree, Sun moved ${dSun.toFixed(2)}`);
      if (sameDay) assert.ok(Math.abs(diff - dSun) < 0.05, `${name} ${k} lagna: gap ${diff.toFixed(3)} is not the Sun's motion ${dSun.toFixed(3)}`);
    }
    const t = r.sreeL; assert.ok(Math.abs(((sl.sree - (t[0] * 30 + t[1]) + 540) % 360) - 180) < 0.5, `${name} sree lagna`);
    assert.equal(Math.floor(A.rev(sl.indu) / 30), r.induL[0], `${name} indu lagna`);
  }
});
