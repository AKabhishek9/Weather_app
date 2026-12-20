const paths = {
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    locate: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    moon: 'M21 13a9.4 9.4 0 0 1-10-10 9.4 9.4 0 1 0 10 10Z',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h.3m4.7 0h.3m4.7 0h.3M7 17h.3m4.7 0h.3',
    wind: 'M3 8h9a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h9a3 3 0 1 1-3 3',
    drop: 'M12 2C10 6 5 10 5 14a7 7 0 1 0 14 0c0-4-5-8-7-12ZM9 14q0 2 2 3',
    eye: 'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    pressure: 'M3 18a10 10 0 1 1 18 0M12 15l5-6M3 20h18',
    air: 'M4 19C-1 6 14 7 21 3c1 13-6 20-17 16Zm-2 3L15 11',
    right: 'm9 6 6 6-6 6', left:'m15 6-6 6 6 6', close:'M6 6l12 12M6 18 18 6',
    up: 'M12 20V4m-6 6 6-6 6 6', down:'M12 4v16m-6-6 6 6 6-6',
    refresh: 'M20 10a8.1 8.1 0 1 0-1.6 7M20 4v6h-6',
    sunrise:'M2 17h20M4 21h16M7 17a5 5 0 1 1 10 0M12 2v7m-3-4 3-3 3 3M4 10l1.5 1.5M20 10l-1.5 1.5',
    rain:'M6 16a5 5 0 0 1 0-10 7 7 0 0 1 13 3 3.5 3.5 0 0 1 0 7M10 14l-2 6m7-6-2 6'
};

export function icon(name) {
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

// Shared paint definitions keep the small forecast icons crisp at every size.
export function initIcons() {
    document.body.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true" width="0" height="0" style="position:absolute">
    <defs>
     <linearGradient id="cloud" x2=".35" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#eef7ff"/><stop offset="1" stop-color="#94bde8"/></linearGradient>
     <linearGradient id="shade" x2=".2" y2="1"><stop stop-color="#b1ccea"/><stop offset="1" stop-color="#6084ba"/></linearGradient>
     <linearGradient id="gold" x2=".3" y2="1"><stop stop-color="#ffe365"/><stop offset="1" stop-color="#ff9a05"/></linearGradient>
     <g id="sunny">
       <path d="M32 4v5m0 46v5M4 32h5m46 0h5M12 12l4 4m32 32 4 4m0-40-4 4M16 48l-4 4" stroke="#ffb213" stroke-width="4.5" stroke-linecap="round"/>
       <circle cx="32" cy="32" r="17.8" fill="url(#gold)"/>
     </g>
     <path id="crescent" fill="url(#gold)" d="M32 6A26 26 0 1 0 57 40 27 27 0 0 1 32 6Z"/>
     <path id="puff" d="M17 54a13 13 0 1 1 2-26 17 17 0 0 1 33 3 11.6 11.6 0 1 1-2 23Z"/>
    </defs></svg>`);
    document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
}

export function weatherIcon(condition, isDay = true) {
    const text = (condition?.text || '').toLowerCase();
    const sky = isDay ? 'sunny' : 'crescent';
    const storm = /thunder|lightning/.test(text);
    const snow = /snow|sleet|ice|blizzard/.test(text);
    const rain = !snow && /rain|drizzle|shower/.test(text);
    const fog = /fog|mist|haze/.test(text);
    const partly = /partly|mostly/.test(text);
    const clear = !partly && /clear|sunny/.test(text);
    let art = `<use href="#${sky}"/>`;
    if (!clear) {
        art = partly ? `<use href="#${sky}" transform="translate(18 -2) scale(.74)"/>`
            : '<use href="#puff" transform="translate(12 -6) scale(.8)" fill="url(#shade)"/>';
        art += `<use href="#puff" fill="url(#cloud)" transform="${rain || snow || storm || fog ? 'translate(0 -10)' : partly ? 'translate(-2 8) scale(.89)' : 'translate(-1 1)'}"/>`;
        if (storm) art += '<path fill="#ffb600" d="M33 31h12L34 44h8L21 64l8-16h-8Z"/>';
        else if (rain) art += '<path d="m21 44-4 10m16-7-4 11m16-14-4 10" stroke="#378cf6" stroke-width="5" stroke-linecap="round"/>';
        else if (fog) art += '<path d="M8 49h39M19 57h36" stroke="#8da5bc" stroke-width="4" stroke-linecap="round"/>';
        else if (snow) art += '<path d="M19 48v8m-4-4h8m10-1v8m-4-4h8m10-7v8m-4-4h8" stroke="#459def" stroke-width="3"/>';
    }
    return `<svg class="symbol" viewBox="0 0 64 64" aria-hidden="true">${art}</svg>`;
}
