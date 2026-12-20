import { lookup } from './provider.js';

const buckets = new Map();
function limited(ip) {
    const now = Date.now();
    if (buckets.size > 1000) {
        for (const [key, entry] of buckets) if (entry.until < now) buckets.delete(key);
    }
    if (!buckets.has(ip) || buckets.get(ip).until < now) {
        buckets.set(ip, { count: 0, until: now + 60000 });
    }
    return ++buckets.get(ip).count > 30;
}

export async function handle(req, res, search) {
    res.setHeader('Access-Control-Allow-Origin', 'https://weather-app-ebon-chi-24.vercel.app');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress;
    if (limited(ip)) return res.status(429).json({ error: 'Try again in a minute.' });
    const { q, days, aqi } = req.query;
    if (typeof q !== 'string' || !q.trim() || q.length > 100 || !/^[\p{L}\p{M}\d ,.'’()-]+$/u.test(q)) {
        return res.status(400).json({ error: 'Invalid location.' });
    }
    try {
        const data = await lookup(q.trim(), {
            search, days: Math.max(1, Math.min(parseInt(days, 10) || 7, 10)), aqi: aqi !== 'no'
        });
        if (!data) return res.status(404).json({ error: 'City not found.' });
        res.setHeader('Cache-Control', search ? 's-maxage=3600' : 's-maxage=600, stale-while-revalidate=300');
        return res.status(200).json(data);
    } catch {
        return res.status(502).json({ error: 'Weather service unavailable. Please retry.' });
    }
}
