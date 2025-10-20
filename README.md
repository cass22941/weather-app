# Weather App — Village search fix

What I changed
- Encoded city queries before sending to APIs.
- Added try/catch around network calls and safer response parsing.
- Added OpenStreetMap (Nominatim) as a fallback geocoder restricted to South Africa.
- Added fallback to nearest OpenWeatherMap station when direct data is unavailable.

How to test locally
1. Open `index.html` in a browser (double-click or serve via a simple static server).
2. In the search box enter a known South African village (for example: `Rooiberg`, `Moorreesburg`, or `Mandeni`).
3. Press Enter or click Search.

Expected behavior
- If coordinates can be found, weather will display (from OWM or nearby station).
- If nothing is found or a network error occurs, the "not found" section will show instead of throwing an error.

Notes
- Nominatim usage policy requires a valid User-Agent; modern browsers provide this automatically. If you run into rate-limiting, wait a moment and try again.
