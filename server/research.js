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
        const provider = key ? 'Brave Search' : '한국어 위키백과';
        const names_task = keywords.includes('개요') ? discover_public_names(target, { fetch_fn }) : null;
        const groups = await Promise.all(keywords.map(async (keyword) => {
            const query = '"' + target.replaceAll('"', '') + '"' + (keyword === '개요' ? '' : ' ' + keyword);
            const official = curated_sources(target, keyword);
            if (keyword === '개요') {
                const items = [...official, ...(await names_task)];
                return { keyword, status: items.length ? 'matches' : 'empty', items };
            }
            try {
                const wiki = new URL('https://ko.wikipedia.org/w/api.php');
                wiki.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: query, srlimit: '5', format: 'json' });
                const brave = new URL('https://api.search.brave.com/res/v1/web/search');
                brave.search = new URLSearchParams({ q: query, count: '5', search_lang: 'ko' });
                const response = await fetch_fn(key ? brave : wiki, {
                    headers: key ? { Accept: 'application/json', 'X-Subscription-Token': key }
                        : { Accept: 'application/json', 'User-Agent': 'KeywordLabLocal/0.1 (public research prototype)' },
                    signal: AbortSignal.timeout(7500)
                });
                if (!response.ok) throw Error('Search unavailable');
                const data = await response.json();
                if (data.error) throw Error('Search unavailable');
                const rows = key ? (data.web?.results ?? []).map((x) => safe_result(x.title, x.description, x.url))
                    : (data.query?.search ?? []).map((x) => safe_result(x.title, x.snippet, 'https://ko.wikipedia.org/?curid=' + x.pageid));
                const items = [...new Map([...official, ...rows].filter(Boolean).map((row) => [row.url, row])).values()];
                return { keyword, status: items.length ? 'matches' : 'empty', items };
            } catch {
                return { keyword, status: official.length ? 'matches' : 'unavailable', items: official };
            }
        }));
        const name_candidates = !names_task && groups.some((group) => !group.items.length)
            ? await discover_public_names(target, { fetch_fn })
            : [];
        const has_broadcasts = groups.some(({ items }) => items.some(({ category }) => category));
        return send(200, { provider, groups, name_candidates, has_broadcasts });
    };
}

