import { normalize_query } from './query.js';

function name_key(value) {
    return normalize_query(value).replace(/\s*\([^)]*\)\s*$/u, '').toLocaleLowerCase('ko-KR').replace(/[\s·-]+/gu, '');
}

function plain(value) {
    return String(value ?? '').replace(/<[^>]+>/gu, '').replace(/&quot;/gu, '"')
        .replace(/&#39;/gu, "'").replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&amp;/gu, '&');
}

export async function discover_public_names(target, { signal, fetch_fn = fetch } = {}) {
    const normalized = normalize_query(target);
    const key = name_key(normalized);
    if (!key || signal?.aborted) return [];
    const wiki_url = new URL('https://ko.wikipedia.org/w/api.php');
    wiki_url.search = new URLSearchParams({
        action: 'query',
        list: 'search',
        srsearch: '"' + normalized.replaceAll('"', '') + '"',
        srlimit: '8',
        format: 'json',
        origin: '*'
    });
    const data_url = new URL('https://www.wikidata.org/w/api.php');
    data_url.search = new URLSearchParams({
        action: 'wbsearchentities',
        search: normalized,
        language: 'ko',
        uselang: 'ko',
        limit: '8',
        format: 'json',
        origin: '*'
    });
    const timeout = AbortSignal.timeout(3800);
    const request_signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const get_json = async (url) => {
        try {
            const response = await fetch_fn(url, { credentials: 'omit', signal: request_signal });
            return response.ok ? await response.json() : {};
        } catch {
            return {};
        }
    };
    const [wiki, wikidata] = await Promise.all([get_json(wiki_url), get_json(data_url)]);
    const wiki_rows = Array.isArray(wiki.query?.search) ? wiki.query.search : [];
    const data_rows = Array.isArray(wikidata.search) ? wikidata.search : [];
    const pages = wiki_rows
        .filter((item) => Number.isSafeInteger(item.pageid) && name_key(plain(item.title)) === key)
        .map((item) => ({
            title: plain(item.title),
            description: plain(item.snippet),
            url: 'https://ko.wikipedia.org/?curid=' + item.pageid,
            label: '한국어 위키백과 · 이름 후보'
        }));
    const entities = data_rows
        .filter((item) => /^Q[1-9]\d*$/u.test(item.id ?? '') && [item.label, item.match?.text].some((name) => name_key(name) === key))
        .map((item) => ({
            title: plain(item.label || normalized),
            description: plain(item.description),
            url: 'https://www.wikidata.org/wiki/' + item.id,
            label: '위키데이터 · 이름 후보'
        }));
    return [...new Map([...pages, ...entities].map((item) => [item.url, item])).values()].slice(0, 8);
}
