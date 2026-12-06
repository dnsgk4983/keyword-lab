import { normalize_query, parse_keywords, source_label } from '../shared/query.js';
import { discovery_topics } from '../shared/broadcast_sources.js';
import { curated_sources } from './official.js';
import { discover_public_names } from '../shared/public_names.js';

function plain(value) {
    return String(value ?? '').replace(/<[^>]+>/gu, '').replace(/&quot;/gu, '"')
        .replace(/&#39;/gu, "'").replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&amp;/gu, '&');
}

function safe_result(title, description, url) {
    try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) return null;
        parsed.hash = '';
        return { title: plain(title), description: plain(description), url: parsed.href, label: source_label(parsed.href) };
    } catch {
        return null;
    }
}

const candidate_key = (value) => normalize_query(value).toLowerCase().replace(/[\s·-]/gu, '');

async function brave_rows(query, key, fetch_fn) {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.search = new URLSearchParams({ q: query, count: '12', search_lang: 'ko', country: 'KR' });
    const response = await fetch_fn(url, {
        headers: { Accept: 'application/json', 'X-Subscription-Token': key },
        signal: AbortSignal.timeout(7500)
    });
    if (!response.ok) throw Error('Search unavailable');
    const data = await response.json();
    if (!Array.isArray(data.web?.results)) {
        if (data.error) throw Error('Search unavailable');
        return [];
    }
    return data.web.results.map((item) => safe_result(item.title, item.description, item.url)).filter(Boolean);
}

export function create_research_handler({ key, fetch_fn = fetch } = {}) {
    return async (req, res) => {
        const send = (status, body) => {
            res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(body));
        };
        if (req.method !== 'GET') return send(405, { error: 'GET 요청만 지원해요.' });
        const params = new URL(req.url, 'http://localhost').searchParams;
        const target = normalize_query(params.get('target'));
        const supplied = parse_keywords(params.getAll('keyword'));
        const keywords = discovery_topics(target, supplied.length ? supplied : ['개요'], curated_sources);
        if (!target || target.length > 90) {
            return send(400, { error: '대상과 키워드를 입력해 주세요.' });
        }
        let web_ok = false;
        const needs_name = keywords.includes('개요');
        const names_task = needs_name || key ? discover_public_names(target, { fetch_fn }) : null;
        const match = candidate_key(target);
        const groups = await Promise.all(keywords.map(async (keyword) => {
            const overview = keyword === '개요';
            const query = '"' + target.replaceAll('"', '') + '"' + (overview ? '' : ' ' + keyword);
            const official = curated_sources(target, keyword);
            const web_task = key ? brave_rows(query, key, fetch_fn).then((rows) => {
                web_ok = true;
                const matched = rows.filter(({ title, description }) => candidate_key(title + ' ' + description).includes(match));
                return overview ? matched.map((row) => ({ ...row, label: row.label + ' · 이름 후보' })) : matched;
            }).catch(() => null) : null;
            const wiki_task = overview ? names_task : (async () => {
                const wiki = new URL('https://ko.wikipedia.org/w/api.php');
                wiki.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: query, srlimit: '5', format: 'json' });
                const response = await fetch_fn(wiki, {
                    headers: { Accept: 'application/json', 'User-Agent': 'KeywordLab/0.1 (public research)' },
                    signal: AbortSignal.timeout(7500)
                });
                if (!response.ok) throw Error('Search unavailable');
                const data = await response.json();
                if (!Array.isArray(data.query?.search)) throw Error('Search unavailable');
                return data.query.search.filter((x) => Number.isSafeInteger(x.pageid))
                    .map((x) => safe_result(x.title, x.snippet, 'https://ko.wikipedia.org/?curid=' + x.pageid)).filter(Boolean);
            })().catch(() => null);
            const [wiki, web] = await Promise.all([wiki_task, web_task]);
            const items = [...new Map([...official, ...(wiki ?? []), ...(web ?? [])].map((row) => [row.url, row])).values()];
            return { keyword, status: items.length ? 'matches' : wiki || web ? 'empty' : 'unavailable', items };
        }));
        const name_candidates = !needs_name && groups.some((group) => !group.items.length)
            ? await (names_task ?? discover_public_names(target, { fetch_fn })) : [];
        const has_broadcasts = groups.some(({ items }) => items.some(({ category }) => category));
        const provider = web_ok ? '공개 웹(Brave) · 위키미디어' : '위키미디어';
        return send(200, { provider, groups, name_candidates, has_broadcasts });
    };
}

