# SkySense

A responsive weather dashboard built with native JavaScript modules and an Express or Vercel backend.

## Local demo

Use a current Node.js LTS release and run `npm ci` followed by `npm start`. Open [SkySense](http://127.0.0.1:3000/). The first visit shows New Delhi. Search for a city or select the location button to request device location. Select any forecast hour or day for details. Use the bookmark beside a city to add or remove a saved place.

## Weather services

Set `WEATHER_API_KEY` in the local `.env` file or Vercel project settings and restart the server after changes. Keep credentials out of client scripts. Local and deployed API routes share the handlers in `lib/`.

- [WeatherAPI](https://www.weatherapi.com/docs/) is the primary provider. The app requests seven days, air quality, astronomy and alerts. It displays the number of days returned and shows alerts only when supplied.
- [Open-Meteo](https://open-meteo.com/en/docs) provides live forecasts and search if the key is missing, the service rejects authentication, or the service is unavailable. This route uses [GeoNames](https://www.geonames.org/) and [CAMS air quality](https://open-meteo.com/en/docs/air-quality-api). It does not supply weather alerts or moon data. Check the [provider terms](https://open-meteo.com/en/terms) before commercial deployment.
- City names or selected coordinates go through the server to the relevant provider. Saved places, recent searches, theme and units stay in the browser. The service worker caches forecasts for offline use. Check the observation timestamp when viewing cached weather.

## Checks

Run `npm test` and `npm run lint`. The site uses static modules and needs no compilation. Bump the shell cache version in `sw.js` when deploying changed assets.

## Design and assets

The [Time and Date hourly forecast](https://www.timeanddate.com/weather/india/mumbai/hourly) informed the grouping of hourly measurements. SkySense uses a custom responsive chart and original SVG icons. The Manrope variable font is bundled with its [license](assets/LICENSE).

The built-in image generation tool created the [alpine background](assets/alpine.webp). The generated PNG was encoded as WebP for the web.

<details>
<summary>Image prompt</summary>

Create an extra wide 3:1 panoramic illustration, a background asset for a polished weather app. Artwork ONLY, edge to edge. Scene: A luminous summer day in the Alps, with painterly soft white billowing cumulus clouds in a radiant clear sky blue sky, distant layered blue peaks with snow in the crevices, a turquoise blue lake reflecting light with a tiny white sailboat, and on the RIGHT a sweeping sunny lush green hillside with a few charming tiny timber chalets with vermilion roofs, tall dark evergreen pines along the right edge, small wildflowers in foreground. A couple of tiny distant birds. Style: exquisite, richly colored, handcrafted travel poster meets Japanese animated film background, beautifully composed gouache illustration, atmospheric perspective, bold clean shapes with exquisite little brush details, vivid spring greens and blues. Fresh, peaceful, sunny and optimistic. Composition critical: wide banner, scenery concentrated in RIGHT two thirds. Keep left third open, spare very pale light powder blue hazy sky and mist fading to pale lake, soft gentle negative space for overlay, no subjects there. Main peaks, lake, chalets and rolling hillside all visible within the middle 75% of the height. NO text, NO interface, NO typography, NO border, NO logos, no people.

</details>
