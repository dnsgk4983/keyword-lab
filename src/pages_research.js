import { discovery_topics } from '../shared/broadcast_sources.js';
import { curated_sources } from '../server/official.js';
import { source_label } from '../shared/query.js';
import { discover_public_names } from '../shared/public_names.js';

function plain_text(html) {
    return new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.trim();
}

export async function research_on_pages(target, keywords, signal) {
    keywords = discovery_topics(target, keywords, curated_sources);
    const names_task = keywords.includes('개요') ? discover_public_names(target, { signal }) : null;
    const groups = await Promise.all(keywords.map(async (keyword) => {
        const registered = curated_sources(target, keyword);
        if (keyword === '개요') {
            const items = [...registered, ...(await names_task)];
            return { keyword, status: items.length ? 'matches' : 'empty', items };
        }
        try {
            const url = new URL('https://ko.wikipedia.org/w/api.php');
            url.search = new URLSearchParams({
                action: 'query',
                list: 'search',
                srsearch: '"' + target.replaceAll('"', '') + '"' + (keyword === '개요' ? '' : ' ' + keyword),
                srlimit: '5',
                format: 'json',
                origin: '*'
            });
            const timeout = AbortSignal.timeout(7500);
            const response = await fetch(url, {
                credentials: 'omit',
                signal: AbortSignal.any([signal, timeout])
            });
            if (!response.ok) throw Error('Search unavailable');
            const data = await response.json();
            if (!Array.isArray(data.query?.search)) throw Error('Search unavailable');
            const rows = data.query.search.filter((item) => Number.isSafeInteger(item.pageid)).map((item) => {
                const link = 'https://ko.wikipedia.org/?curid=' + item.pageid;
                return { title: plain_text(item.title), description: plain_text(item.snippet), url: link, label: source_label(link) };
            });
            const items = [...new Map([...registered, ...rows].map((item) => [item.url, item])).values()];
            return { keyword, status: items.length ? 'matches' : 'empty', items };
        } catch {
            return { keyword, status: registered.length ? 'matches' : 'unavailable', items: registered };
        }
    }));
    const name_candidates = !names_task && groups.some((group) => !group.items.length)
        ? await discover_public_names(target, { signal })
        : [];
    const has_broadcasts = groups.some(({ items }) => items.some(({ category }) => category));
    return { provider: '한국어 위키백과', groups, name_candidates, has_broadcasts };
}
