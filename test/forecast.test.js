import { describe, it, expect, vi, afterEach } from 'vitest';
import { lookup } from '../lib/provider.js';
import { upcoming, clock, renderForecast } from '../src/ui.js';
import { getSearchHistory, recordSearch } from '../src/state.js';

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    localStorage.clear();
});

describe('forecast providers', () => {
    it('requests alerts and air quality with the server key and respects a short forecast', async () => {
        vi.stubEnv('WEATHER_API_KEY', 'unit-test');
        const data = {
            forecast: {forecastday: Array.from({ length:3 }, (_,i) => ({
                date:'2026-05-0' + (i+1), day:{mintemp_c:10, maxtemp_c:10, daily_chance_of_rain:0}
            }))}, alerts: {alert:[{headline:'Rain'}]}
        };
        const fetch = vi.fn(async () => ({ok:true, json:async () => data}));
        vi.stubGlobal('fetch', fetch);
        const result = await lookup('Chennai');
        const url = new URL(fetch.mock.calls[0][0]);
        expect(url.hostname).toBe('api.weatherapi.com');
        expect(url.searchParams.get('alerts')).toBe('yes');
        expect(url.searchParams.get('aqi')).toBe('yes');
        expect(result.alerts.alert[0].headline).toBe('Rain');
        document.body.innerHTML = '<h2 id="days-heading"></h2><div id="days"></div>';
        renderForecast(result.forecast.forecastday);
        expect(document.querySelector('h2').textContent).toBe('3-day forecast');
        expect(document.querySelectorAll('#days button')).toHaveLength(3);
        expect(document.body.innerHTML).not.toContain('NaN');
    });

    it('uses backup city search after a rejected key without forwarding it', async () => {
        vi.stubEnv('WEATHER_API_KEY', 'unit-test');
        const fetch = vi.fn().mockResolvedValueOnce({ ok:false, status:401 })
            .mockResolvedValueOnce({ ok:true, json:async () => ({results:[
                {name:'Kyoto', country:'Japan', latitude:35, longitude:135}
            ]})});
        vi.stubGlobal('fetch', fetch);
        const data = await lookup('Kyoto',{search:true});
        expect(data[0]).toMatchObject({name:'Kyoto',lat:35,lon:135});
        expect(fetch.mock.calls[1][0]).not.toContain('unit-test');
    });
});

describe('forecast navigation', () => {
    it('includes current conditions and rolls over to tomorrow using the city clock', () => {
        const data = {
            current:{temp_c:11},location:{localtime:'2026-05-01 23:17'},
            forecast:{forecastday:[
                {hour:[{time:'2026-05-01 22:00'}, {time:'2026-05-01 23:00',temp_c:10,chance_of_rain:45}]},
                {hour:[{time:'2026-05-02 00:00',temp_c:9}]}
            ]}
        };
        const hours = upcoming(data);
        expect(hours).toHaveLength(2);
        expect(hours[0]).toMatchObject({temp_c:11,now:true,chance_of_rain:45});
        expect(clock(hours[1].time)).toBe('12:00 AM');
        expect(clock('05:15 PM')).toBe('5:15 PM');
        expect(clock('12:00')).toBe('12:00 PM');
    });

    it('keeps cities with the same name in different regions separate', () => {
        recordSearch('Springfield','USA','Illinois',39.8,-89.6);
        recordSearch('Springfield','USA','Missouri',37.2,-93.3);
        expect(getSearchHistory()).toHaveLength(2);
        expect(getSearchHistory().map(p=>p.lat)).toContain(39.8);
    });
});
