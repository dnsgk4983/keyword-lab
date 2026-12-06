import { normalize_query } from './query.js';

const ignored = new Set(('그리고 또한 등의 관련 대한 위해 통한 통해 경우 정도 현재 아직 있다 없는 있는 있습니다 ' +
    '공식 프로필 토키노 메리에 출처 통해 채널 사이트 자료 영상 방송 다시보기 정리 요약 키워드 원문 확인 확인된 않아요 ' +
    '본인 경우 내용 해당 발언 특정 못했어요 못한 아니에요 소개 소개돼요 이렇게 대해 says the and from with that this about into their they which some').split(' '));

function words(text) {
    const result = normalize_query(text).match(/\p{L}[\p{L}\p{N}]{1,24}/gu) ?? [];
    return result.map((word) => word.replace(/^([가-힣]{2,}?)(?:에서는|에는|에서|으로|에게|부터|까지|처럼|은|는|을|를|이|가|과|와|도|로)$/u, '$1'));
}

function valid(word, skip) {
    const key = word.toLocaleLowerCase('ko-KR');
    return !skip.has(key) && !ignored.has(key) && !/^(?:https?|www)$|(?:돼요|해요|있어요|없어요|않았어요|했어요|이라고|한다고|라고|된다|한다|위한|하는)$/u.test(word);
}

export function related_groups(target, groups, limit = 6) {
    return groups.map((group) => {
        const skip = new Set(words(target + ' ' + group.keyword).map((word) => word.toLocaleLowerCase('ko-KR')));
        const candidates = new Map();
        for (const item of group.items) {
            const curated = Array.isArray(item.terms);
            const extracted = curated ? item.terms.map(normalize_query) : words(item.description || item.title);
            for (const word of new Set(extracted)) {
                if (!word || (!curated && !valid(word, skip))) continue;
                const key = word.toLocaleLowerCase('ko-KR');
                const entry = candidates.get(key) ?? { key, word, score: 0, sources: [] };
                if (!entry.sources.some((source) => source.url === item.url)) {
                    entry.sources.push(item);
                    entry.score += curated ? 4 : 1;
                }
                candidates.set(key, entry);
            }
        }
        const terms = [...candidates.values()].sort((a, b) => b.score - a.score).slice(0, limit);
        return { keyword: group.keyword, terms };
    }).filter((group) => group.terms.length);
}
