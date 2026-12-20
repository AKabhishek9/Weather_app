import { forecast, searchPlaces } from './open-meteo.js';

// Avoid repeating failed authentication on every autocomplete request.
let retryAfter = 0;
export async function lookup(q, { search = false, days = 7, aqi = true } = {}) {
    const key = process.env.WEATHER_API_KEY;
    if (key && Date.now() >= retryAfter) {
        const params = new URLSearchParams({ key, q });
        if (!search) {
            params.set('days', days);
            params.set('aqi', aqi ? 'yes' : 'no');
            params.set('alerts', 'yes');
        }
        const endpoint = search ? 'search' : 'forecast';
        const response = await fetch('https://api.weatherapi.com/v1/' + endpoint + '.json?' + params,
            { signal: AbortSignal.timeout(5500) }).catch(() => null);
        if (response?.ok) {
            const data = await response.json();
            return search ? data : { ...data, provider: 'WeatherAPI' };
        }
        if (response?.status === 400) return search ? [] : null;
        if (response?.status === 401 || response?.status === 403) retryAfter = Date.now() + 300000;
    }
    return search ? searchPlaces(q) : forecast(q, days, aqi);
}
