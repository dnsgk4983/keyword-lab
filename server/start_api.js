import { createServer } from 'node:http';
import { create_research_handler } from './research.js';

const origin = new URL(process.env.RESEARCH_ALLOWED_ORIGIN ?? 'https://dnsgk4983.github.io').origin;
const key = process.env.BRAVE_SEARCH_API_KEY;
if (!key) throw Error('BRAVE_SEARCH_API_KEY is required for the public search service.');

const handle = create_research_handler({ key });
let started_at = Date.now();
let budget = 60;
const server = createServer((req, res) => {
    const reply = (status, body) => {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(body));
    };
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') return reply(200, { ok: true });
    if (url.pathname !== '/api/research') return reply(404, { error: 'Not found' });
    if (req.headers.origin !== origin) return reply(403, { error: 'Origin not allowed' });
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.writeHead(204).end();
        return;
    }
    if (Date.now() - started_at >= 60_000) {
        started_at = Date.now();
        budget = 60;
    }
    const keywords = url.searchParams.getAll('keyword');
    const cost = !keywords.length || keywords.includes('개요') ? 8 : Math.min(6, keywords.length);
    if (budget < cost) return reply(429, { error: '잠시 후 다시 검색해 주세요.' });
    budget -= cost;
    handle(req, res).catch(() => {
        if (!res.headersSent) reply(502, { error: '검색 응답을 받지 못했어요.' });
        else res.end();
    });
});
server.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
