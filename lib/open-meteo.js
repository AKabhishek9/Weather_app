const forecastUrl = 'https://api.open-meteo.com/v1/forecast';
const airUrl = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const searchUrl = 'https://geocoding-api.open-meteo.com/v1/search';

async function request(endpoint, params) {
    const response = await fetch(endpoint + '?' + new URLSearchParams(params), {
        signal: AbortSignal.timeout(7500)
    });
    if (!response.ok) throw new Error('Weather service unavailable');
    return response.json();
}

export async function searchPlaces(query) {
    const [name, ...parts] = query.split(',').map(s => s.trim());
    const { results = [] } = await request(searchUrl, { name, count: 15, language: 'en' });
    const filter = parts.at(-1)?.toLowerCase();
    return results.map(({ name, country, admin1, latitude, longitude }) => ({
        name, country: country || '', region: admin1 || '', lat: latitude, lon: longitude
    })).filter(p => !filter || [p.country, p.region].some(s => s.toLowerCase() === filter));
}

function condition(code, day = true) {
    if (code === 0) return { text: day ? 'Sunny' : 'Clear' };
    if (code === 1) return { text: day ? 'Mostly sunny' : 'Mostly clear' };
    if (code === 2) return { text: 'Partly cloudy' };
    if (code === 3) return { text: 'Overcast' };
    if (code === 45 || code === 48) return { text: 'Fog' };
    if (code >= 95) return { text: 'Thunderstorms' };
    if (code >= 85 || (code >= 71 && code <= 77)) return { text: 'Snow' };
    if (code >= 80) return { text: 'Rain showers' };
    if (code >= 61) return { text: 'Rain' };
    if (code >= 51) return { text: 'Drizzle' };
    return { text: 'Unknown' };
}

export function normalize(place, {current: c, hourly: h, daily: d, timezone}, air) {
    const hours = h.time.map((time, i) => ({
        time: time.replace('T', ' '), temp_c: h.temperature_2m[i],
        condition: condition(h.weather_code[i], h.is_day[i]), is_day: h.is_day[i],
        chance_of_rain: h.precipitation_probability[i], wind_kph: h.wind_speed_10m[i],
        humidity: h.relative_humidity_2m[i], feelslike_c: h.apparent_temperature[i],
        uv: h.uv_index[i]
    }));
    const now = h.time.indexOf(c.time.slice(0,13) + ':00');
    const dirs = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ');
    return {
        provider: 'Open-Meteo',
        location: { ...place, tz_id: timezone, localtime: c.time.replace('T', ' ') },
        current: {
            last_updated: c.time.replace('T', ' '), is_day: c.is_day,
            temp_c: c.temperature_2m, feelslike_c: c.apparent_temperature,
            condition: condition(c.weather_code, c.is_day), humidity: c.relative_humidity_2m,
            wind_kph: c.wind_speed_10m, gust_kph: c.wind_gusts_10m,
            wind_degree: c.wind_direction_10m, wind_dir: dirs[Math.round(c.wind_direction_10m / 22.5) % 16],
            pressure_mb: c.pressure_msl, precip_mm: c.precipitation,
            dewpoint_c: c.dew_point_2m, cloud: c.cloud_cover,
            vis_km: h.visibility[now] == null ? null : h.visibility[now] / 1000,
            uv: hours[now]?.uv, air_quality: air
        },
        forecast: {
            forecastday: d.time.map((date, i) => ({
                date,
                day: {
                    condition: condition(d.weather_code[i]),
                    maxtemp_c: d.temperature_2m_max[i], mintemp_c: d.temperature_2m_min[i],
                    daily_chance_of_rain: d.precipitation_probability_max[i],
                    totalprecip_mm: d.precipitation_sum[i], maxwind_kph: d.wind_speed_10m_max[i],
                    uv: d.uv_index_max[i]
                },
                astro: { sunrise: d.sunrise[i]?.slice(11), sunset: d.sunset[i]?.slice(11) },
                hour: hours.filter(hour => hour.time.startsWith(date))
            }))
        }
    };
}

export async function forecast(query, days, aqi) {
    let place;
    if (/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(query)) {
        const [lat, lon] = query.split(',').map(Number);
        if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
        place = { name: 'Current location', country: '', lat, lon };
    } else {
        [place] = await searchPlaces(query);
    }
    if (!place) return null;
    const coords = { latitude: place.lat, longitude: place.lon, timezone:'auto' };
    const [weather, air] = await Promise.all([
        request(forecastUrl, {
            ...coords, forecast_days: days,
            current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,dew_point_2m',
            hourly: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation_probability,weather_code,visibility,uv_index,wind_speed_10m',
            daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max'
        }),
        aqi ? request(airUrl, { ...coords, current:'us_aqi,pm2_5,pm10' }).catch(() => null) : null
    ]);
    return normalize(place, weather, air?.current);
}
