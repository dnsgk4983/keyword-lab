export function normalize_query(value) {
    return String(value ?? '').normalize('NFKC').trim().replace(/\s+/gu, ' ');
}

export function parse_keywords(values) {
    const raw = Array.isArray(values) ? values : String(values ?? '').split(/[,，\n]/u);
    const unique = new Map();
    for (const value of raw) {
        const term = normalize_query(value);
        const key = term.toLocaleLowerCase('ko-KR');
        if (term && !unique.has(key)) {
            unique.set(key, term.slice(0, 60));
        }
    }
    return [...unique.values()].slice(0, 6);
}

export function source_links(target, keyword) {
    const terms = '"' + target.replaceAll('"', '') + '" ' + keyword;
    const query = encodeURIComponent(terms);
    const site_search = (site) => 'https://www.google.com/search?q=' + encodeURIComponent(terms + ' site:' + site);
    return [
        { name: '웹', url: 'https://www.google.com/search?q=' + query },
        { name: '유튜브', url: 'https://www.youtube.com/results?search_query=' + query },
        { name: '네이버', url: 'https://search.naver.com/search.naver?query=' + query },
        { name: 'X', url: 'https://x.com/search?q=' + query + '&src=typed_query' },
        { name: '디시인사이드', url: site_search('gall.dcinside.com') },
        { name: '치지직', url: site_search('chzzk.naver.com') },
        { name: '네이버 카페', url: site_search('cafe.naver.com') }
    ];
}

export function source_label(url) {
    try {
        const host = new URL(url).hostname.replace(/^www\./u, '');
        if (host === 'stellive.me') return '스텔라이브 공식 사이트';
        if (host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be') return '유튜브 · 채널 확인 필요';
        if (host === 'wikipedia.org' || host.endsWith('.wikipedia.org')) return '위키백과 · 2차 자료';
        if (host === 'x.com' || host === 'twitter.com') return 'X · 작성자 확인 필요';
        if (host === 'gall.dcinside.com') return '디시인사이드 · 커뮤니티 자료';
        if (host === 'chzzk.naver.com' || host === 'm.chzzk.naver.com') return '치지직 · 방송/클립 출처 확인 필요';
        if (host === 'cafe.naver.com' || host === 'm.cafe.naver.com') return '네이버 카페 · 작성자 확인 필요';
        return '웹 자료 · 출처 확인 필요';
    } catch {
        return '출처 확인 필요';
    }
}
