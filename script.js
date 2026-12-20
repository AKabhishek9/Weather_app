import { fetchWeather, fetchSuggestions }
from './src/api.js';
import { debounce }
from './src/utils.js';

import { currentUnit, setCurrentUnit, lastWeatherData, setLastWeatherData,
    getSearchHistory, recordSearch, clearSearchHistory } from './src/state.js';
import { renderCurrentWeather, renderForecast, renderHourly, upcoming, showDetails, placeName, updateClock } from './src/ui.js';
import { icon, initIcons } from './src/icons.js';

const $ = id => document.getElementById(id);
const input = $('city-input');
const dialog = document.querySelector('dialog');
let active = -1;
let offset = 0;
let metric = 'temp_c';
let hours = [];
let city;
let generation = 0;
let toastTimer;
let saved = JSON.parse(localStorage.getItem('skysense_places') || '[]');
const first = JSON.parse(localStorage.getItem('skysense_last') || 'null') || { name: 'New Delhi' };

initIcons();

function toast(message) {
    clearTimeout(toastTimer);
    $('toast').hidden = false;
    $('toast').textContent = message;
    toastTimer = setTimeout(() => $('toast').hidden = true, 3500);
}

function queryFor(place) {
    if (place.query) return place.query;
    if (place.lat != null && place.lon != null) return place.lat + ',' + place.lon;
    return placeName(place);
}

function drawHours() {
    if (!hours.length) return;
    const count = Math.max(4, Math.min(8, Math.floor($('hourly').clientWidth / 76)));
    offset = Math.max(0, Math.min(offset, hours.length - count));
    renderHourly(hours, offset, count, metric);
}

function render() {
    document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', b.dataset.unit === currentUnit));
    if (!lastWeatherData) return;
    renderCurrentWeather(lastWeatherData);
    renderForecast(lastWeatherData.forecast.forecastday);
    drawHours();
    const chosen = saved.some(p => placeName(p) === placeName(city) && p.region === city.region);
    $('favorite').setAttribute('aria-pressed', chosen);
    $('favorite').title = chosen ? 'Remove from saved places' : 'Save this place';
    $('favorite').setAttribute('aria-label', $('favorite').title);
}

function load(place, { refresh = false, initial = false, locate = false } = {}) {
    closeSearch();
    closeSaved();
    const request = ++generation;
    const query = queryFor(place);
    $('toast').hidden = true;
    $('retry').hidden = true;
    $('status').firstElementChild.textContent = 'Loading forecast…';
    $('dashboard').setAttribute('aria-busy','true');
    fetchWeather(query, {
        refresh,
        onData(data) {
            if (request !== generation) return;
            const location = { ...data.location };
            if (location.name === 'Current location' && place.country) {
                Object.assign(location, { name:place.name, region:place.region, country:place.country });
            }
            city = { name: location.name, country:location.country, region:location.region, lat:location.lat, lon:location.lon, query };
            if (!locate && !refresh && !initial && city.name !== 'Current location') {
                recordSearch(city.name, city.country, city.region, city.lat, city.lon);
                localStorage.setItem('skysense_last', JSON.stringify(city));
            }
            setLastWeatherData({ ...data, location });
            offset = 0;
            hours = upcoming(lastWeatherData);
            $('status').hidden = true;
            $('dashboard').hidden = false;
            input.value = '';
            render();
            if (!initial && !refresh) $('weather').focus({preventScroll:true});
            if (refresh && $('offline-banner').hidden) toast('Forecast updated');
        },
        onError(message) {
            if (lastWeatherData) toast(message);
            else {
                $('status').firstElementChild.textContent = message;
                $('retry').hidden = false;
                $('retry').onclick = () => load(place, { initial, locate });
            }
        },
        onFinally() {
            if (request === generation) $('dashboard').setAttribute('aria-busy','false');
        }
    });
}

function setTheme(dark) {
    document.documentElement.classList.toggle('dark',dark);
    $('theme').innerHTML = icon(dark ? 'sun' : 'moon');
    $('theme').title = dark ? 'Light mode' : 'Dark mode';
    $('theme').setAttribute('aria-label', $('theme').title);
    localStorage.setItem('skysense_theme', dark ? 'dark' : 'light');
}
$('theme').onclick = () => setTheme(!document.documentElement.classList.contains('dark'));
document.querySelectorAll('[data-unit]').forEach(b => b.onclick = () => {
    setCurrentUnit(b.dataset.unit);
    render();
});
document.querySelectorAll('[data-metric]').forEach(b => b.onclick = () => {
    metric = b.dataset.metric;
    document.querySelectorAll('[data-metric]').forEach(el => el.setAttribute('aria-pressed', el === b));
    drawHours();
});
$('prev').onclick = () => { offset -= $('hourly').children.length - 1; drawHours(); };
$('next').onclick = () => { offset += $('hourly').children.length - 1; drawHours(); };
$('hourly').onclick = e => {
    const button = e.target.closest('[data-hour]');
    if (button) showDetails(hours[button.dataset.hour]);
};
$('days').onclick = e => {
    const button = e.target.closest('[data-day]');
    if (button) showDetails(lastWeatherData.forecast.forecastday[button.dataset.day]);
};
$('close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
$('refresh').onclick = () => load(city, {refresh:true});
window.addEventListener('resize', debounce(drawHours, 120));

function cityButton(place) {
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = icon(place._fromHistory ? 'clock' : 'pin');
    const label = document.createElement('span');
    label.textContent = [...new Set([place.name, place.region, place.country].filter(Boolean))].join(', ');
    button.append(label);
    button.onclick = () => load(place);
    return button;
}
function closeSaved() {
    $('places').hidden = true;
    $('saved').setAttribute('aria-expanded',false);
}
$('favorite').onclick = () => {
    const remove = $('favorite').getAttribute('aria-pressed') === 'true';
    if (remove) saved = saved.filter(p => placeName(p) !== placeName(city) || p.region !== city.region);
    else saved.unshift(city);
    localStorage.setItem('skysense_places',JSON.stringify(saved));
    render();
    toast(remove ? 'Removed from saved places' : 'Place saved');
};
$('saved').onclick = () => {
    if (!$('places').hidden) return closeSaved();
    $('places').replaceChildren(...saved.map(cityButton));
    if (!saved.length) $('places').innerHTML = '<p>Use the bookmark beside a city name to save it here.</p>';
    $('places').hidden = false;
    $('saved').setAttribute('aria-expanded',true);
};

function closeSearch() {
    suggest.cancel();
    $('suggestions').hidden = true;
    input.setAttribute('aria-expanded',false);
    input.removeAttribute('aria-activedescendant');
    active = -1;
}
function showMatches(places, history = false) {
    if (document.activeElement !== input) return;
    if (history && !places.length) return closeSearch();
    $('matches').replaceChildren(...places.slice(0,8).map((p,i) => {
        const button = cityButton(p);
        button.setAttribute('role','option');
        button.id = 'match-' + i;
        button.tabIndex = -1;
        return button;
    }));
    if (!places.length) $('matches').innerHTML = '<p>No matching cities</p>';
    $('clear').hidden = !history;
    $('suggestions').hidden = false;
    input.setAttribute('aria-expanded',true);
}
const suggest = debounce(value => fetchSuggestions(value, {
    onResults(places) { if (value === input.value.trim()) showMatches(places); },
    onError() { if (value === input.value.trim()) showMatches([]); }
}), 300);

function search() {
    closeSearch();
    const value = input.value.trim();
    if (!value) showMatches(getSearchHistory().map(h => ({ ...h, _fromHistory:true })),true);
    else suggest(value);
}
input.oninput = input.onfocus = search;
input.onkeydown = e => {
    const options = [...$('matches').querySelectorAll('button')];
    if ($('suggestions').hidden || !options.length || !['ArrowUp','ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options.forEach((b,i) => b.setAttribute('aria-selected',i === active));
    input.setAttribute('aria-activedescendant', options[active].id);
    options[active].scrollIntoView({ block:'nearest' });
};
$('search').onsubmit = e => {
    e.preventDefault();
    if (active >= 0) $('match-' + active).click();
    else if (input.value.trim()) load({ name:input.value.trim() });
    else input.focus();
};
$('clear').onclick = () => {
    clearSearchHistory();
    localStorage.removeItem('skysense_last');
    closeSearch();
    input.focus();
};
$('location').onclick = () => {
    closeSearch();
    if (!navigator.geolocation) return toast('Location is unavailable. Search for a city.');
    toast('Finding your location…');
    const current = generation;
    navigator.geolocation.getCurrentPosition(({coords}) => {
        if (current === generation) load({lat:coords.latitude.toFixed(3), lon:coords.longitude.toFixed(3)}, {locate:true});
    }, () => toast('Location unavailable. Search for a city instead.'), {timeout:9000});
};
function dismiss(e) {
    if (!e.target.closest('#search')) closeSearch();
    if (!e.target.closest('.saved')) closeSaved();
}
document.addEventListener('pointerdown', dismiss);
document.addEventListener('focusin', dismiss);
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSearch(); closeSaved(); input.blur(); }
});
setTheme(localStorage.getItem('skysense_theme') === 'dark');
render();
load(first, {initial:true});
setInterval(() => {
    if (lastWeatherData) updateClock(lastWeatherData.location);
}, 30000);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(console.warn);
