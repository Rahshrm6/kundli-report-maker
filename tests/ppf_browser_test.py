"""Past-Present-Future regression in a real browser (Chromium through Playwright).
Twelve neutral charts (one per lagna, Delhi 15 March 2000) are checked for: every report section, all eight
life-area modules with their evidence, the five running dasha levels, the pratyantar timeline, the full past
antardasha history, future periods up to age 120, conflicting signs shown, personalised (not identical) results,
eight UI languages, entered events and the life-reading screen. These checks test the software, not whether
real-life predictions come true.
Run:  pip install playwright && python -m playwright install chromium && python tests/ppf_browser_test.py
"""
import asyncio, os, re, sys, tempfile, time
from playwright.async_api import async_playwright

ROOT = os.environ.get('KUNDLI_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def test_page():
    """The app keeps its code inside one block, so a test copy of index.html gets one extra line at the end of that
    block that hands the report functions to the test (the same thing the debug build does)."""
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    m = [m for m in re.finditer(r'<script>\n(.*?)\n</script>', html, re.S) if 'const LITE' in m.group(1)][0]
    js = m.group(1).rstrip(); assert js.endswith('}'), 'app block end not found'
    js = js[:-1] + '\nwindow.__t = { get chart() { return chart; }, XQ, PX_AREAS, ruleReport, pxL, go };\n}'
    d = tempfile.mkdtemp(prefix='kundli-test-'); f = os.path.join(d, 'index.html')
    open(f, 'w', encoding='utf-8').write(html[:m.start(1)] + js + html[m.end(1):])
    return 'file://' + f
HOURS = ['00:07', '02:07', '04:07', '05:07', '07:07', '08:07', '10:07', '12:07', '14:07', '16:07', '19:07', '21:07']
BAD = ['undefined', 'NaN', '[object', 'Infinity']
LANGS = ['en', 'hn', 'hi', 'sa', 'ta', 'te', 'kn', 'ml']
fails = []
def check(ok, msg):
    if not ok: fails.append(msg); print('FAIL', msg)

async def make_chart(pg, t, gender='male'):
    await pg.click('#bNewTop'); await pg.wait_for_timeout(60)
    await pg.fill('#iName', 'Test ' + t); await pg.fill('#iDate', '2000-03-15'); await pg.fill('#iTime', t)
    await pg.type('#iPlace', 'Delhi', delay=5); await pg.wait_for_timeout(150); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
    if await pg.locator('#iGender').count(): await pg.select_option('#iGender', gender)
    await pg.click('#f button[type=submit]'); await pg.wait_for_timeout(300)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        await ctx.route('https://**/*', lambda r: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body='{"results":[]}'))
        pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(test_page()); await pg.wait_for_timeout(800)
        await pg.select_option('#uiSel', 'hn'); await pg.wait_for_timeout(150)
        X = await pg.evaluate("(() => { const X = __t.XQ.hn; return { area: X.area, sup: X.sup, cha: X.cha, cfl: X.cfl, lvH: X.lvH, pdH: X.pdH, pastAll: X.pastAll, futAll: X.futAll }; })()")
        lagnas, verdicts, conflicts, slow = set(), [], 0, 0
        for i, t in enumerate(HOURS):
            await make_chart(pg, t, 'female' if i % 2 else 'male')
            lagnas.add(await pg.evaluate('__t.chart.lagna'))
            t0 = time.time(); rep = await pg.evaluate("__t.ruleReport('hn', { noRem: true })"); dt = time.time() - t0; slow = max(slow, dt)
            tag = f'chart {t}'
            check(not [w for w in BAD if w in rep], f'{tag}: bad token in report')
            for k, name in X['area'].items():
                m = re.search(r'^#### ' + re.escape(name) + r': (.+?) \(', rep, re.M); check(m is not None, f'{tag}: area {k} missing')
                if m: verdicts.append((i, k, m.group(1)))
            check(rep.count('**' + X['sup'] + ':**') + rep.count('**' + X['cha'] + ':**') >= 8, f'{tag}: evidence lines missing')
            conflicts += rep.count('**' + X['cfl'] + ':**') > 0
            sec = rep.split('#### ' + X['lvH'])[1].split('####')[0] if X['lvH'] in rep else ''
            check(all(w in sec for w in ['Mahadasha:', 'Antardasha:', 'Pratyantar:', 'Sookshma:', 'Prana:']), f'{tag}: five dasha levels')
            pd = rep.split('#### ' + X['pdH'])[1].split('###')[0] if X['pdH'] in rep else ''
            check(pd.count('\n- ') >= 10, f'{tag}: pratyantar timeline too short')
            past = rep.split('#### ' + X['pastAll'])[1] if X['pastAll'] in rep else ''
            first = re.search(r'^- \*\*\S+–\S+ · (\d+ \S+ \d{4})', past, re.M)
            check(first is not None and first.group(1).startswith('15 ') and first.group(1).endswith(' 2000'), f'{tag}: past history must start at birth ({first and first.group(1)})')
            ages = [int(b) for a, b in re.findall(r'\(umar (\d+)–(\d+)\)', rep)]
            check(ages and max(ages) >= 119, f'{tag}: future must reach the 120-year horizon (max age {max(ages) if ages else None})')
            check(X['futAll'] in rep, f'{tag}: future heading')
        check(lagnas == set(range(12)), f'all twelve lagnas covered: {sorted(lagnas)}')
        per_chart = {}
        for i, k, v in verdicts: per_chart.setdefault(i, []).append(v)
        check(len({tuple(v) for v in per_chart.values()}) >= 6, 'area verdicts must differ between charts (personalised)')
        check(conflicts >= 1, 'at least one chart shows conflicting signs')
        globals().update(per_chart=per_chart, conflicts=conflicts, slow=slow)
        check(slow < 3, f'report takes {slow:.2f}s')
        a = await pg.evaluate("__t.ruleReport('hn', { noRem: true })"); b2 = await pg.evaluate("__t.ruleReport('hn', { noRem: true })")
        check(a == b2, 'report is deterministic')
        for lang in LANGS:
            await pg.select_option('#uiSel', lang); await pg.wait_for_timeout(150)
            rep = await pg.evaluate(f"__t.ruleReport('{lang}', {{ noRem: true }})")
            career = await pg.evaluate(f"__t.pxL('{lang}').area.career")
            check(not [w for w in BAD if w in rep] and len(rep) > 20000 and career in rep, f'{lang}: report language check')
        await pg.select_option('#uiSel', 'hn'); await pg.wait_for_timeout(150)
        await pg.evaluate("__t.go('s-events')"); await pg.fill('#evDate', '2018-06-01'); await pg.select_option('#evKind', 'career'); await pg.click('#evForm button[type=submit]'); await pg.wait_for_timeout(150)
        rep = await pg.evaluate("__t.ruleReport('hn', { noRem: true })")
        check(await pg.evaluate('__t.XQ.hn.evH') in rep, 'entered events appear in the past section')
        await pg.evaluate("__t.go('s-phala')"); await pg.wait_for_timeout(300)
        txt = await pg.text_content('#s-phala'); cards = await pg.locator('#phalaOut .bvc').count()
        check(cards >= 8 and not [w for w in BAD if w in txt], f'life-reading screen: {cards} area cards')
        await pg.evaluate("__t.go('s-ppf')"); await pg.wait_for_timeout(300)
        check(not [w for w in BAD if w in await pg.text_content('#s-ppf')], 'PPF screen text')
        check(not errs, 'page errors: ' + '; '.join(errs[:3]))
        await b.close()
    print(f'distinct area-verdict sets: {len({tuple(v) for v in per_chart.values()})}/12, charts with conflicting signs: {conflicts}/12, slowest report: {slow:.2f}s')
    print('PPF browser checks:', 'FAILED ' + str(len(fails)) if fails else 'all passed', f'({len(HOURS)} charts, {len(LANGS)} languages)')
    sys.exit(1 if fails else 0)

asyncio.run(main())
