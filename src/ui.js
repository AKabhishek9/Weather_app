import { fmtTempOnly as temp } from './state.js';
import { icon, weatherIcon } from './icons.js';
import { setScene } from './animations.js';

const $ = id => document.getElementById(id);
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const round = value => value == null ? '—' : Math.round(value);
const dateLabel = (day, options) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { ...options, timeZone:'UTC' });
export const placeName = p => [p.name, p.country].filter(Boolean).join(', ');

export function clock(value, short = false) {
    const match = value?.match(/(\d{1,2}):(\d\d)\s*(AM|PM)?$/i);
    if (!match) return value || '—';
    const [, hour, minute, period] = match;
    return `${Number(hour) % 12 || 12}${short ? '' : ':' + minute} ${period || (+hour < 12 ? 'AM' : 'PM')}`;
}

export function updateClock(location) {
    const formatted = location.tz_id && $('offline-banner').hidden
        ? new Intl.DateTimeFormat('en-US', {
            timeZone: location.tz_id, weekday:'long', month:'long', day:'numeric', hour:'numeric', minute:'2-digit'
        }).format(new Date()).replace(' at ', '  •  ')
        : dateLabel(location.localtime.split(' ')[0], {weekday:'long', month:'long', day:'numeric'}) + '  •  ' + clock(location.localtime);
    $('localtime').textContent = formatted;
}

export function renderCurrentWeather(data) {
    const { location, current: c, forecast: { forecastday: days } } = data;
    const today = days[0].day;
    $('city').textContent = placeName(location);
    updateClock(location);
    $('temperature').textContent = temp(c.temp_c);
    $('condition-icon').innerHTML = weatherIcon(c.condition, c.is_day);
    $('condition').textContent = c.condition.text.trim();
    $('feels').textContent = 'Feels like ' + temp(c.feelslike_c);
    $('high').textContent = temp(today.maxtemp_c);
    $('low').textContent = temp(today.mintemp_c);
    setScene($('weather'), c);
    $('updated').textContent = 'Updated at ' + clock(c.last_updated || location.localtime) + ' local time';
    $('credit').innerHTML = data.provider === 'Open-Meteo'
        ? 'Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · Air quality by <a href="https://open-meteo.com/en/docs/air-quality-api">CAMS</a> · Places by <a href="https://www.geonames.org/">GeoNames</a>'
        : 'Weather by <a href="https://www.weatherapi.com/">WeatherAPI.com</a>';
    const alerts = data.alerts?.alert || [];
    $('alerts').hidden = !alerts.length;
    $('alerts').innerHTML = alerts.map(a => `<details><summary>${escape(a.headline || a.event)}</summary>
        <p>${escape(a.desc)}</p><p>${escape(a.instruction)}</p></details>`).join('');
    renderDetails(c, days[0]);
}

function card(name, label, value, note, extra = '') {
    return `<article class="card stat"><h3>${icon(name)}${label}</h3><strong>${value}</strong><p>${note}</p>${extra}</article>`;
}

function meter(value, max, type) {
    return `<div aria-hidden="true" class="meter ${type}"><i style="left:${Math.min(100, Math.max(0, value * 100 / max))}%"></i></div>`;
}

function renderDetails(c, { day, astro }) {
    const uv = round(c.uv);
    const level = uv === '—' ? 'Unavailable' : uv < 3 ? 'Low' : uv < 6 ? 'Moderate' : uv < 8 ? 'High' : uv < 11 ? 'Very high' : 'Extreme';
    const compass = `<div class="compass" aria-hidden="true">N<span style="transform:rotate(${Number(c.wind_degree)}deg)">${icon('up')}</span></div>`;
    $('highlights').innerHTML =
        card('wind','Wind speed', `${round(c.wind_kph)} <small>km/h ${escape(c.wind_dir)}</small>`, `Gusts ${round(c.gust_kph)} km/h`, compass) +
        card('drop','Humidity', `${round(c.humidity)}%`, c.dewpoint_c == null ? 'Relative humidity' : 'Dew point ' + temp(c.dewpoint_c), meter(c.humidity, 100, 'water')) +
        card('sun','UV index', `${uv} <small>${level}</small>`, 'Daily max ' + round(day.uv), meter(c.uv, 12, 'uv'));

    const air = c.air_quality;
    const index = air?.us_aqi;
    const category = index == null ? air?.['us-epa-index'] : [50,100,150,200,300,Infinity].findIndex(n => index <= n) + 1;
    const quality = ['Good','Moderate','Unhealthy for sensitive groups','Unhealthy','Very unhealthy','Hazardous'][category - 1];
    const pollution = quality ? card('air','Air quality', (index == null ? '' : round(index) + ' ') + `<small>${quality}</small>`,
        `US EPA · PM2.5 ${round(air.pm2_5)} · PM10 ${round(air.pm10)} µg/m³`) : '';
    $('details').innerHTML = pollution +
        card('sunrise','Daylight', `<span class="daylight">${escape(clock(astro.sunrise))} <small>${escape(clock(astro.sunset))}</small></span>`,
            astro.moon_phase ? escape(astro.moon_phase) + ' · ' + round(astro.moon_illumination) + '% lit' : 'Sunrise and sunset') +
        card('rain','Precipitation', `${round(day.daily_chance_of_rain)}%`, `${Number(day.totalprecip_mm).toFixed(1)} mm forecast today`) +
        card('eye','Visibility', `${round(c.vis_km)} <small>km</small>`, `Pressure ${round(c.pressure_mb)} hPa · Clouds ${round(c.cloud)}%`);
}

export function upcoming(data) {
    const { current, location, forecast } = data;
    const hours = forecast.forecastday.flatMap(d => d.hour);
    const start = hours.findIndex(h => h.time.slice(0,13) === location.localtime.slice(0,13));
    const list = hours.slice(Math.max(0, start), Math.max(0, start) + 24);
    if (start >= 0) list[0] = { ...list[0], ...current, now:true };
    return list;
}

function plot(values) {
    const min = Math.min(...values);
    const range = Math.max(...values) - min;
    const points = values.map((v, i) => ({
        x: (i + .5) * 100 / values.length,
        y: 34 - (v - min - range / 2) * 42 / Math.max(2, range)
    }));
    let line = `M0,${points[0].y}`;
    points.forEach(({ x, y }, i) => {
        const prev = points[i-1];
        if (!prev) { line += ` H${x}`; return; }
        const mid = (prev.x + x) / 2;
        line += ` C${mid},${prev.y} ${mid},${y} ${x},${y}`;
    });
    line += ' H100';
    return `<div class="plot" aria-hidden="true"><svg viewBox="0 0 100 78" preserveAspectRatio="none">
        <defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
        <path d="${line} V78 H0 Z" fill="url(#fade)"/>
        <path d="${line}" fill="none" stroke="currentColor" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
        </svg>${points.map(p => `<i style="left:${p.x}%;top:${p.y/78*100}%"></i>`).join('')}</div>`;
}

export function renderHourly(hours, start, count, metric) {
    const window = hours.slice(start, start + count);
    $('prev').disabled = start === 0;
    $('next').disabled = start + count >= hours.length;
    const labels = { temp_c:temp, chance_of_rain:v => round(v) + '%', wind_kph:v => round(v) + ' km/h' };
    const buttons = window.map((h,i) => {
        const time = h.now ? 'Now' : clock(h.time, true);
        const value = h[metric] == null ? '—' : labels[metric](h[metric]);
        return `<button data-hour="${start+i}" title="${escape(h.condition.text)} · ${round(h.chance_of_rain)}% precipitation">
            <span>${escape(time)}</span>${weatherIcon(h.condition, h.is_day)}<b>${value}</b></button>`;
    });
    $('hourly').innerHTML = buttons.join('') + (window.length ? plot(window.map(h => Number(h[metric]) || 0)) : 'Hourly forecast unavailable');
}

export function renderForecast(days) {
    $('days-heading').textContent = days.length + '-day forecast';
    const min = Math.min(...days.map(d => d.day.mintemp_c));
    const range = Math.max(1, Math.max(...days.map(d => d.day.maxtemp_c)) - min);
    $('days').innerHTML = days.map(({ date, day }, i) => {
        const name = i ? dateLabel(date, { weekday:'short' }) : 'Today';
        const left = 100 * (day.mintemp_c - min) / range;
        const width = 100 * (day.maxtemp_c - day.mintemp_c) / range;
        return `<button data-day="${i}" title="${escape(day.condition?.text || 'Forecast')} · View details">
            <b>${name}</b>${weatherIcon(day.condition)}
            <span class="rain">${icon('drop')}${round(day.daily_chance_of_rain)}%</span>
            <span>${temp(day.mintemp_c)}</span><span class="range"><i style="left:${left}%;width:${width}%"></i></span>
            <b>${temp(day.maxtemp_c)}</b>${icon('right')}</button>`;
    }).join('');
}

export function showDetails(entry) {
    const day = entry.day;
    const reading = day || entry;
    const date = entry.date || entry.time.split(' ')[0];
    $('modal-title').textContent = dateLabel(date, { weekday:'long', month:'short', day:'numeric' }) +
        (day ? '' : ' · ' + (entry.now ? 'Now' : clock(entry.time)));
    const rows = day ? {
        'Chance of precipitation': round(day.daily_chance_of_rain) + '%',
        'Precipitation': Number(day.totalprecip_mm).toFixed(1) + ' mm',
        'Max wind': round(day.maxwind_kph) + ' km/h',
        'UV index': round(day.uv),
        'Sunrise': clock(entry.astro.sunrise),
        'Sunset': clock(entry.astro.sunset)
    } : {
        'Feels like': temp(entry.feelslike_c),
        'Chance of precipitation': round(entry.chance_of_rain) + '%',
        'Wind': round(entry.wind_kph) + ' km/h',
        'Humidity': round(entry.humidity) + '%',
        'UV index': round(entry.uv)
    };
    const degrees = day ? temp(day.maxtemp_c) + ' / ' + temp(day.mintemp_c) : temp(entry.temp_c);
    $('modal-content').innerHTML = `<div class="summary">${weatherIcon(reading.condition, reading.is_day)}
        <div><strong>${degrees}</strong><p>${escape(reading.condition.text)}</p></div></div>
        <dl>${Object.entries(rows).map(([key,value]) => `<div><dt>${key}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
    document.querySelector('dialog').showModal();
}
