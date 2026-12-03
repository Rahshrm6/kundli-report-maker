# Kundli Report Maker

Free kundli software in Hindi, English, Hinglish, Sanskrit, Tamil, Telugu, Kannada and Malayalam.

**Open the app:** https://rahshrm6.github.io/kundli-report-maker/

- Kundli charts (North, South, East) that you can turn to any house or planet, planets with degree, retro and combust, one-page full chart sheet; drishti lines on every chart, divisional charts included
- Past, present and future reading: every antardasha from birth, the five running dasha levels with transits, pratyantar by pratyantar for the next three years, and every mahadasha and antardasha up to age 120 (the calculation horizon, not a lifespan prediction)
- Eight life areas (career, money, marriage, children, property, health, travel and foreign, spiritual growth), each with the chart factors that support it, those that hold it back, conflicting signs, its divisional chart and its timing windows
- Planet-by-planet and house-by-house reading, lagna phal, Moon-nakshatra phal, tatwa balance, yogas named and explained in the reader's language
- Vimshottari down to prana dasha with a "dasha on any date" lookup, 120-year dasha phal, Yogini, Ashtottari (with Abhijit), Chara dasha (K.N. Rao or PVR school)
- Varshphal with Mudda dasha, Tajik Panchavargiya Bala, Itthasala / Ishrafa and 32 sahams
- Transit wheel with date slider and play, Ashtakavarga transit strength for the next 12 months, Sade Sati and ingress dates
- Shadbala, Bhava bala, Ashtakavarga, Shodashvarga, KP system and horary, Jaimini (karakas, arudhas, argala), special lagnas, Sarvatobhadra chakra
- Lal Kitab chart, dasha, pakka ghar and rin; Navagraha yantras; gems and remedies with safety notes
- Life events with dasha links and double transit, and a birth-time rectification helper
- Dosh check, Kundli milan (Ashtakoot, 10 porutham, and matching with every saved kundli), Muhurta, Panchang, Choghadiya, month calendar, ephemeris, numerology, biorhythm, ghati-pal and ishta kaal
- Six ayanamsas (Lahiri, Raman, KP, Yukteshwar, Fagan-Bradley, Sayana) and two sunrise conventions
- Full Word report download and print / PDF of any page
- AI-written full report and your own questions, with one-click OpenRouter login or your own AI key (Google Gemini, OpenAI, Anthropic, OpenRouter); the key stays on your device
- Works offline after the first visit; installs like an app

Desktop apps: [Windows (.exe)](downloads/Kundli-Report-Maker-Setup.exe) · [Mac (.dmg)](downloads/Kundli-Report-Maker-Mac.dmg)

## Languages

Hinglish, Hindi and English cover every screen and the whole Word report. In Tamil, Telugu, Kannada and Malayalam the reading (past, present and future, life areas, dasha phal, yogas, life reading, remedies) and the report are in that language; some advanced screens and the technical tables still use English. Sanskrit shows the main screens in Sanskrit and the rest in Hindi; a full Sanskrit report, and reports in Punjabi, Gujarati, Marathi, Bengali, Odia, Nepali and Urdu, are written by the AI in Pro.

## Accuracy checks

Planet positions, the mean node and the true node match Swiss Ephemeris (Lahiri) to within about 2.5 arcseconds on 300 dates from 1900 to 2098.
Divisional charts D2 to D60, panchang, sunrise, Ashtakavarga, Vimshottari to prana level, Yogini, Ashtottari, Chara dasha, chara karakas, arudhas, special lagnas and Tajika sahams are compared with PyJHora (the open Python port of Jagannatha Hora) on eight charts.
[REFERENCE.md](REFERENCE.md) lists the tools, versions, sample sizes, tolerances and the few known differences of method.

Run the checks: `node --test tests/*.cjs`, and for the report in a browser `python tests/ppf_browser_test.py` (needs Playwright). GitHub runs both after every change.
