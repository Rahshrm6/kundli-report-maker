# Kundli Report Maker

Free kundli software in Hindi, English, Hinglish, Sanskrit, Tamil, Telugu, Kannada and Malayalam.

**Open the app:** https://rahshrm6.github.io/kundli-report-maker/

- Kundli charts (North, South, East) that you can turn to any house or planet, planets with degree, retro and combust, one-page full chart sheet; drishti lines on every chart, divisional charts included
- Planet-by-planet and house-by-house reading, lagna phal, Moon-nakshatra phal, tatwa balance and topic readings (career, money, marriage, children, health)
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

## Accuracy checks

Planet positions, the mean node and the true node match Swiss Ephemeris (Lahiri) to within about 2.5 arcseconds for 1900-2100.
Vimshottari periods down to prana dasha and the Tajika sahams match PyJHora (a Python port of Jagannatha Hora) for the reference charts in `tests/`.
Run the checks with Node: `node --test tests/*.cjs`
