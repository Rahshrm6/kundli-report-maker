# Reference checks

This file says what the app's calculations are checked against, how many samples are used, how close they must agree, and where a difference is a known difference of method rather than an error.

Every check below runs automatically on GitHub after each change (the **Tests** workflow), and can be run on any computer:

```
node --test tests/*.cjs                       # engine, dasha, reference data, desktop copies
pip install playwright && python -m playwright install chromium
python tests/ppf_browser_test.py              # the prediction report in a real browser
```

## Reference tools and versions

| Tool | Version | Used for |
|---|---|---|
| Swiss Ephemeris `swetest` (Astrodienst) | 2.10.04, built from source | planet and node longitudes |
| PyJHora, the open Python port of Jagannatha Hora | 5.0.8.2, git `6fca147` (30 Nov 2026) | vargas, panchang, sunrise, Ashtakavarga, dashas to prana level, Chara dasha, Jaimini, special lagnas, sahams |
| pyswisseph (under PyJHora) | 2.10.04, git `91ec656` | |
| K.S. Charak, *Varshaphala*, ch. VI | worked example | Tajik Panchavargiya Bala |

Settings used for the references: Lahiri ayanamsa; Swiss Ephemeris apparent geocentric longitudes in UT; PyJHora with its default true node, sunrise at the centre of the Sun's disc and a 365.25-day dasha year (the same year the app uses, so the method itself is compared).

## Datasets in `tests/`

| File | Made by | Contents |
|---|---|---|
| `se-reference.json` | `tools/reference/make_se_reference.py` | 300 dates from 1900 to 2098: Sun to Saturn, mean node and true node |
| `jhora-reference.json` | `tools/reference/make_jhora_reference.py` | 8 charts: positions, D2 to D60, panchang, sunrise and sunset, Ashtakavarga, Vimshottari, Yogini and Ashtottari, Chara dasha (two methods), chara karakas, arudha padas, special lagnas; 1,000 prana-level dasha rows (2 charts); 256 saham values (8 charts) |

The 8 charts are neutral (historic dates or made-up births), never anyone's private data: Delhi 15 Aug 1947 00:05, New York 10 Mar 1985 14:30, Sydney 1 Jan 2000 06:00, Oslo 20 Dec 1975 03:15, Chennai 15 May 2010 23:45, Kolkata 2 Apr 1935 23:40, Mumbai 12 Nov 2023 17:30, London 21 Jun 1962 12:00. They cover both hemispheres, a far-north latitude, births before sunrise, near midnight and in the day, and 1935 to 2023.

Running either script again with the same tool versions gives the same file (checked: the Swiss Ephemeris file is reproduced to the last digit).

## Results

| What is compared | Samples | Allowed in the test | Largest difference found |
|---|---|---|---|
| Sun to Saturn, Swiss Ephemeris | 300 dates × 7 | 3″ | Mars 2.04″ (Moon 1.50″, Venus 1.34″, Jupiter 1.30″, Saturn 1.28″, Mercury 0.85″, Sun 0.43″) |
| Mean node, Swiss Ephemeris | 300 | 3″ | 0.10″ |
| True node, Swiss Ephemeris | 300 | 5″ | 2.45″ |
| Planets and lagna, PyJHora | 8 × 10 | 60″ | 45.3″, see note 1 |
| Divisional charts D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D27, D30, D40, D45, D60 | 1,200 placements | same sign | none differ |
| Tithi, nakshatra and pada, yoga, karana, weekday | 8 charts | same | none differ |
| Sunrise and sunset (centre of disc) | 16 | 20 s | 1.7 s |
| Ashtakavarga of Sun, Mars, Mercury, Jupiter, Saturn | 8 charts × 5 × 12 | same bindus | none differ |
| Ashtakavarga of Moon and Venus | 8 charts | totals 49 and 52, SAV 337 | see note 2 |
| Vimshottari antardasha starts | 240 | 0.5 day | 3.4 hours, see note 3 |
| Vimshottari down to prana level | 1,000 rows | 1 s after aligning the start | below 0.001 s, see note 3 |
| Yogini mahadasha starts | 40 | 0.5 day | 0.9 hours |
| Ashtottari mahadasha starts | 35 | 0.5 day | 0.9 hours, see note 4 |
| Chara dasha, P.V.R. Narasimha Rao and K.N. Rao methods | 8 × 2 × 12 | same sign, years within 0.01 | none differ |
| Chara karakas (8, with Rahu) and arudha padas A1 to A12 | 8 charts | same | none differ |
| Sree lagna | 8 | 0.5° | within limit |
| Bhava, hora and ghati lagna | 8 × 3 | gap equals the Sun's motion since sunrise | see note 5 |
| Tajika sahams, day and night formulas | 256 | 2′ | 1.36′ |

Notes:

1. PyJHora gives geometric longitudes; the app gives apparent ones, like Swiss Ephemeris by default and printed panchangs. The two differ by aberration and light time, up to about 45″. Against Swiss Ephemeris the app agrees within about 2″.
2. PyJHora's Moon table differs in three rows (benefic places counted from the Moon, Mars and Jupiter) and its Venus table in one row (from Mars). The app keeps the rows printed in Brihat Parashara Hora Shastra (R. Santhanam's translation) and in B.V. Raman's *Ashtakavarga System of Prediction*, which most Indian software also uses. The totals (49, 52 and 337) are the same either way.
3. The dasha balance depends on the Moon's exact position, so the small difference of note 1 moves the whole Vimshottari timeline by a constant 1 to 2 hours. With that constant removed, all 1,000 prana-level starts agree to the second.
4. The app gives Abhijit its own share in Saturn's Ashtottari group, PyJHora does not, so a chart with the Moon in Purva Ashadha, Uttara Ashadha or Shravana is left out of this check (one of the eight).
5. The app counts bhava, hora and ghati lagna from the Sun's position at sunrise, as in BPHS; PyJHora counts from the Sun's position at birth. For births after that day's sunrise the gap equals the Sun's motion since sunrise within 0.05°; for births before sunrise it stays below that motion plus 0.2°.

## Other automatic checks

- **Dasha structure** (`tests/dasha.test.cjs`): twelve charts, one for each lagna; mahadasha, antardasha, pratyantar, sookshma and prana periods are continuous and nested from birth to age 120; the dasha found for any date contains that date at every level; the balance at birth follows the Moon in its nakshatra.
- **Engine** (`tests/engine.test.cjs`): KP day lord from local sunrise, Tara koota, Shadbala hora, Ashtottari with Abhijit, Tajik Panchavargiya Bala against Charak's worked example, Delta-T continuity.
- **Features** (`tests/features.test.cjs`): numerology, Navagraha yantras, ghati-pal conversion, Lal Kitab rin.
- **Prediction report in a browser** (`tests/ppf_browser_test.py`): twelve charts (all lagnas) and eight languages. Every section is present; all eight life areas show what supports, what holds back and, where they exist, the conflicting signs; the five running dasha levels; the pratyantar timeline; every antardasha from birth; every mahadasha to age 120; entered life events; no empty or broken values; the same input gives the same report; and the results differ from chart to chart. These checks test the software. They do not and cannot show whether a prediction comes true.
- **Desktop copies** (`tests/desktop.test.cjs`): the Windows setup and the Mac app carry exactly the current `index.html`, `sw.js` and manifest. The Mac build also compares the files its built-in server delivers with the repository before it publishes.

## What these checks do not cover

- Interpretation is a matter of tradition and judgement. The report explains each statement with the chart factors behind it and shows conflicting signs, but no reference software can say whether a reading is right for a person.
- Charts before 1900 and after 2099 use the same formulas, but the Swiss Ephemeris sample covers 1900 to 2098.
- The text in Tamil, Telugu, Kannada and Malayalam was translated without a native-speaker review.
