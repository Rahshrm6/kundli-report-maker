"""Makes tests/se-reference.json: Swiss Ephemeris positions for checking the app's own planet code.

Needs the swetest program from the Swiss Ephemeris (tested with 2.10.04) and its ephemeris files.
Run:  python tools/reference/make_se_reference.py /path/to/swetest /path/to/ephe tests/se-reference.json
By default the dates already in tests/se-reference.json are reused, so a new run can be compared line by line;
add --new 300 to draw that many fresh dates between 1900 and 2099 (fixed seed, so the list is repeatable).
"""
import json, os, random, subprocess, sys, datetime

swetest, ephe, out = sys.argv[1:4]
if '--new' in sys.argv:
    n = int(sys.argv[sys.argv.index('--new') + 1]); rnd = random.Random(20261203)
    jds = sorted(round(rnd.uniform(2415020.5, 2488069.5), 6) for _ in range(n))
else:
    jds = [c['jdUT'] for c in json.load(open(out))['cases']]
NAMES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'MeanRahu', 'TrueRahu']
cases = []
for jd in jds:
    # -sid1 Lahiri, -ut the time is UT, -p0123456mt Sun..Saturn, mean node, true node, -fl longitude only
    r = subprocess.run([swetest, f'-edir{ephe}', f'-bj{jd:.6f}', '-ut', '-p0123456mt', '-fl', '-head', '-sid1'], capture_output=True, text=True, check=True)
    vals = [float(x) for x in r.stdout.split()]
    assert len(vals) == 9, r.stdout
    cases.append({'jdUT': jd, 'sid': {k: round(v, 7) for k, v in zip(NAMES, vals)}})
ver = subprocess.run([swetest, '-h'], capture_output=True, text=True).stdout
ver = next((w for w in ver.split() if w[:1].isdigit() and w.count('.') == 2), 'unknown')
json.dump({'source': f'Swiss Ephemeris swetest (version from swetest -h: {ver}), Lahiri sidereal (-sid1), apparent geocentric longitudes, UT input; Sun to Saturn, mean and true node',
           'generated': str(datetime.date.today()), 'dates': f'{len(cases)} dates from {1900 + int((jds[0] - 2415020.5) / 365.25)} to {1900 + int((jds[-1] - 2415020.5) / 365.25)} (Julian days {jds[0]:.1f} to {jds[-1]:.1f})',
           'tolerance': 'tests allow 3 arcsec for Sun to Saturn and the mean node, 5 arcsec for the true node', 'cases': cases}, open(out, 'w'), indent=0)
print(len(cases), 'dates written to', out)
