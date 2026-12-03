"""Makes tests/jhora-reference.json from PyJHora, the open Python port of Jagannatha Hora.

Tested with PyJHora 5.0.8.2 (git 6fca147, 30 Nov 2026) on pyswisseph 2.10.04. PyJHora pulls in geocoder,
timezonefinder and pytz for place lookups; none of them is used here, so empty stand-ins are enough.
Run:  python tools/reference/make_jhora_reference.py tests/jhora-reference.json
Only neutral test charts are used (famous dates or made-up births), never anyone's private data.
"""
import json, sys, datetime
from jhora.panchanga import drik
from jhora import utils, const
from jhora.horoscope.chart import charts, house, ashtakavarga, arudhas
from jhora.horoscope.dhasa.graha import vimsottari, yogini, ashtottari
from jhora.horoscope.dhasa.raasi import chara
from jhora.horoscope.transit import saham as S

drik.set_ayanamsa_mode('LAHIRI')
const.set_node_mode(False)                         # PyJHora's default node; the app's mean node is compared where noted
GY = const.DHASA_YEAR_DURATION.MEAN_TROPICAL_YEAR
const.dhasa_year_duration_default = GY
const.tropical_year = 365.25                       # the app's dasha year, so the method itself is compared

CHARTS = [  # name, date, time, lat, lon, time zone
    ('delhi47', (1947, 8, 15), (0, 5, 0), 28.61, 77.21, 5.5),
    ('ny85', (1985, 3, 10), (14, 30, 0), 40.71, -74.01, -5.0),
    ('syd00', (2000, 1, 1), (6, 0, 0), -33.87, 151.21, 11.0),
    ('oslo75', (1975, 12, 20), (3, 15, 0), 59.91, 10.75, 1.0),
    ('chen10', (2010, 5, 15), (23, 45, 0), 13.08, 80.27, 5.5),
    ('kol35', (1935, 4, 2), (23, 40, 0), 22.57, 88.36, 5.5),
    ('mum23', (2023, 11, 12), (17, 30, 0), 19.08, 72.88, 5.5),
    ('lon62', (1962, 6, 21), (12, 0, 0), 51.51, -0.13, 1.0),
]
PRANA_CHARTS = ['delhi47', 'ny85']
SAHAM = dict(punya='punya_saham', vidya='vidya_saham', yasha='yasas_saham', mitra='mitra_saham', mahatmya='mahatmaya_saham', asha='asha_saham', samartha='samartha_saham', bhratri='bhratri_saham', gaurava='gaurava_saham', pitri='pithri_saham', rajya='rajya_saham', matri='maathri_saham', putra='puthra_saham', jeeva='jeeva_saham', karma='karma_saham', roga='roga_saham', kali='kali_saham', shastra='sastra_saham', bandhu='bandhu_saham', paradesa='paradesa_saham', artha='artha_saham', vanika='vanika_saham', karyasiddhi='karyasiddhi_saham', vivaha='vivaha_saham', santapa='santapa_saham', shraddha='sraddha_saham', preeti='preethi_saham', jadya='jadya_saham', vyapara='vyaapaara_saham', shatru='sathru_saham', jalapatana='jalapatna_saham', labha='laabha_saham')

def plain(x):
    return json.loads(json.dumps(x, default=lambda o: list(o) if isinstance(o, tuple) else str(o)))

out = {'meta': {'source': 'PyJHora 5.0.8.2 (git 6fca147) on pyswisseph 2.10.04', 'generated': str(datetime.date.today()),
                'settings': 'Lahiri ayanamsa, PyJHora default node, 365.25-day dasha year, PyJHora default (geometric) planet positions'},
       'prana': {}, 'sahams': {}, 'checks': {}}
for name, dob, tob, lat, lon, tz in CHARTS:
    place = drik.Place(name, lat, lon, tz)
    jd = utils.julian_day_number(dob, tob)
    inp = [*dob, tob[0], tob[1], lat, lon, tz]
    pp = charts.rasi_chart(jd, place)
    r = {'in': inp, 'pos': [[str(p), h, l] for p, (h, l) in pp], 'varga': {}}
    for f in [2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60]:
        r['varga'][f] = [[str(p), h] for p, (h, l) in charts.divisional_chart(jd, place, divisional_chart_factor=f, chart_method=(2 if f == 2 else 1))]
    r['vim'] = plain(vimsottari.get_dhasa_antardhasa(dob, tob, place, dhasa_duration_type=GY)[:40])
    r['yog'] = plain(yogini.get_dhasa_antardhasa(dob, tob, place, dhasa_duration_type=GY)[:40])
    r['ao'] = plain(ashtottari.get_dhasa_antardhasa(dob, tob, place, dhasa_duration_type=GY)[:40])
    r['chara'] = plain(chara.get_dhasa_antardhasa(dob, tob, place, chara_method=const.CHARA_TYPE.PVN_RAO, dhasa_duration_type=GY, dhasa_level_index=1)[:30])
    r['charaKn'] = plain(chara.get_dhasa_antardhasa(dob, tob, place, chara_method=const.CHARA_TYPE.KN_RAO, dhasa_duration_type=GY, dhasa_level_index=1)[:30])
    for key, fn in [('tithi', drik.tithi), ('nak', drik.nakshatra), ('yoga', drik.yogam), ('karana', drik.karana), ('vaara', drik.vaara), ('sunrise', drik.sunrise), ('sunset', drik.sunset)]:
        r[key] = plain(fn(jd, place))
    bav, sav, _ = ashtakavarga.get_ashtaka_varga(utils.get_house_planet_list_from_planet_positions(pp))
    r['bav'], r['sav'] = plain(bav), plain(sav)
    r['karakas'] = plain(house.chara_karakas(pp))
    for key, rate in [('bhavaL', 0.25), ('horaL', 0.5), ('ghatiL', 1.25)]:
        r[key] = plain(drik.special_ascendant(jd, place, lagna_rate_factor=rate))
    r['induL'], r['sreeL'] = plain(drik.indu_lagna(jd, place)), plain(drik.sree_lagna(jd, place))
    r['arudha'] = plain(arudhas.bhava_arudhas_from_planet_positions(pp))
    out['checks'][name] = r
    s = {'in': inp, 'night': bool(S.is_night_time_birth(jd, place))}
    for k, fn in SAHAM.items(): s[k] = float(getattr(S, fn)(jd, place))
    out['sahams'][name] = s
    if name in PRANA_CHARTS:
        rows = vimsottari.get_dhasa_antardhasa(dob, tob, place, dhasa_duration_type=GY, dhasa_level_index=5)
        rows = rows[1] if isinstance(rows, tuple) else rows
        sel = rows[:200] + rows[20000:20200] + rows[-100:]  # birth, middle of life and the end of the 120-year cycle
        out['prana'][name] = {'in': inp, 'rows': [[list(x[0]), list(x[1])] for x in sel]}
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
print('charts', len(out['checks']), 'prana rows', sum(len(v['rows']) for v in out['prana'].values()), 'sahams', sum(len(v) - 2 for v in out['sahams'].values()))
