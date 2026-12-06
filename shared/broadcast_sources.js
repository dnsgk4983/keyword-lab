import { normalize_query } from './query.js';
import { youtube_catalog } from './youtube_catalog.js';

function topic_key(value) {
    return normalize_query(value).toLowerCase().replace(/[\s\p{P}]/gu, '');
}

const subjects = new Map();
const shibuki = [
    ['노래·커버', '여우비', '2024년 8월 공개한 커버곡.', 'sWZoIawG0tA', 'YouTube', ['여우비', '커버곡']],
    ['노래·커버', 'Sabotage', '2024년 12월 공개한 커버곡.', '6cv-HiNVgqA', 'YouTube', ['Sabotage', '커버곡']],
    ['노래·커버', 'UNDEAD', '2025년 7월 공개한 YOASOBI 곡 커버.', '9KFsI34I1bs', 'YouTube', ['UNDEAD', '커버곡']],
    ['노래·커버', '메리크리', '2025년 12월 공개한 BoA 곡 커버.', '30dd8K_i-38', 'YouTube', ['메리크리', '커버곡']],
    ['노래·커버', 'DAYBREAK FRONTLINE', '2026년 1월 공개한 커버곡.', 'I8hFyN32Ysk', 'YouTube', ['DAYBREAK FRONTLINE', '커버곡']],
    ['노래·커버', '혁명도중', '2026년 10월 공개한 커버곡.', '3Xf1Wt7Z-RY', 'YouTube', ['혁명도중', '커버곡']],
    ['게임', '봉켓몬 알아보기', '치지직에 공개된 봉켓몬 다시보기.', '13823102', '치지직', ['봉켓몬']],
    ['게임', '스텔 내전', '2025년 12월 스텔라이브 내전. 치지직에 리그 오브 레전드로 분류됐어요.', '10775784', '치지직', ['리그 오브 레전드', '스텔 내전', '합방']],
    ['게임', '파피 플레이타임 5', '치지직의 파피 플레이타임 다시보기.', '11849082', '치지직', ['파피 플레이타임', '공포 게임']],
    ['게임', '봉켓몬', '치지직에 마인크래프트로 분류된 봉켓몬 방송.', '13972436', '치지직', ['마인크래프트', '봉켓몬']],
    ['게임', '할로우 나이트', '2026년 7월 방송을 본인의 다시보기 채널에 공개했어요.', 'kN_SW-sjBSU', 'YouTube', ['할로우 나이트']],
    ['게임', '부키선배를 듣는 날', '치지직에 마인크래프트로 분류된 다시보기.', '16074182', '치지직', ['마인크래프트']],
    ['소통 방송', '텐코 시부키입니다', '치지직에서 Talk로 분류된 다시보기.', '12866664', '치지직', ['저스트 채팅', '소통 방송']]
];


const game_names = [
    ['마인크래프트', /마인크래프트|스텔마크|봉켓몬/iu],
    ['리그 오브 레전드', /리그 오브 레전드|(?:[\[+ ])롤(?:w\b|[\]+ .])/iu],
    ['발헤임', /발헤임/iu],
    ['배틀그라운드', /배틀그라운드|배그/iu],
    ['다크 소울 3', /다크소울3/iu],
    ['더 롱 다크', /더 롱 다크/iu],
    ['이스케이프 프롬 덕코프', /이스케이프 프롬 덕코프/iu],
    ['돈스타브 투게더', /돈스타브 투게더/iu],
    ['이터널 리턴', /이터널 리턴|이리갬빗/iu],
    ['오버워치', /오버워치|러너리그|루시우|마우가/iu],
    ['로블록스', /로블록스/iu],
    ['봉누도', /봉누도/iu],
    ['머신파티', /머신파티/iu],
    ['엘시티2', /엘시티2/iu],
    ['스파이더맨', /스파이더맨/iu],
    ['곤 피싱', /곤 피싱/iu],
    ['명조', /명조/iu]
];

function catalog_rows(rows, replay = false) {
    return rows.map(([id, title]) => {
        const matches = game_names.filter(([, pattern]) => pattern.test(title)).map(([name]) => name);
        const features = [
            [/합방|스텔\s*5인큐|w\./iu, '합방'],
            [/신의상|한복/iu, '신의상'],
            [/기념|졸업/iu, '기념 콘텐츠'],
            [/카페탐방/iu, '카페탐방'],
            [/수능풀이/iu, '수능풀이']
        ].filter(([pattern]) => pattern.test(title)).map(([, term]) => term);
        const song = title.match(/^(.+?)\s*(?:[|/]\s*[^|/]*\bcover\b|-\s*담유이\s*cover)/iu);
        const category = song ? '노래·커버' : matches.length ? '게임' : features.includes('합방') ? '합방'
            : features.length ? '소통 방송' : replay ? '기타 다시보기' : '편집 영상';
        const terms = song ? [song[1].trim(), '커버곡'] : [...matches, ...features];
        const date = title.match(/\[(\d{4}\.\d{2}\.\d{2})\]$/u)?.[1];
        const description = [date, replay ? '본인 다시보기 채널' : '본인 유튜브 채널', terms.length ? terms.join(' · ') : '세부 주제 미분류']
            .filter(Boolean).join(' · ');
        return [category, title.trim(), description, id, 'YouTube', terms];
    });
}

function register(names, rows) {
    const distinct = [...new Map(rows.map((row) => [row[4] + ':' + row[3], row]).reverse()).values()].reverse();
    for (const name of names) subjects.set(topic_key(name), distinct);
}

register(['텐코 시부키', '시부키', '부키', 'Tenko Shibuki', '스텔라이브 텐코 시부키'], [
    ...shibuki, ...catalog_rows(youtube_catalog.replay, true), ...catalog_rows(youtube_catalog.main)
]);
register(['담유이', '프로젝트 아이 담유이', '프로젝트아이 담유이', 'project i 담유이', '허니즈 담유이', 'DamYui'], [
    ...catalog_rows(youtube_catalog.damyui)
]);

const all_topics = new Set(['방송스타일', '방송', '방송콘텐츠', '방송활동', '활동', '다시보기', '콘텐츠']);
const aliases = new Map([
    ['노래커버', ['노래', '음악', '커버', '커버곡', '유튜브']],
    ['게임', ['게임방송', '플레이한게임']],
    ['소통방송', ['소통', '저챗', '저스트채팅', '토크', 'talk']],
    ['편집영상', ['클립', '하이라이트']],
    ['기타다시보기', ['기타']]
]);

function to_source([category, title, description, id, platform, terms]) {
    return {
        title,
        description,
        url: platform === 'YouTube' ? 'https://www.youtube.com/watch?v=' + id : 'https://chzzk.naver.com/video/' + id,
        label: '본인 영상 · ' + platform,
        terms,
        category
    };
}

export function broadcast_sources(target, keyword) {
    const key = topic_key(keyword);
    if (!key) return [];
    const rows = subjects.get(topic_key(target)) ?? [];
    return rows.filter(([category, title, , , , terms]) => {
        const group = topic_key(category);
        return all_topics.has(key) || group === key || (aliases.get(group) ?? []).includes(key)
            || [title, ...terms].some((term) => topic_key(term) === key);
    }).map(to_source);
}

export function discovery_topics(target, keywords, lookup) {
    if (keywords.length !== 1 || keywords[0] !== '개요') return keywords;
    const profile = ['생일', '키', '팬네임'].filter((topic) => lookup(target, topic).length);
    const activity = [...new Set((subjects.get(topic_key(target)) ?? []).map(([category]) => category))];
    return profile.length || activity.length ? [...profile, ...activity] : keywords;
}

export function group_broadcast_results(groups) {
    const reserved = new Set(groups.map(({ keyword }) => keyword));
    return groups.flatMap((group) => {
        const sections = [...new Set(group.items.map(({ category }) => category).filter(Boolean))];
        if (sections.length < 2) return [group];
        const categorized = [...sections, null].map((category) => {
            const items = group.items.filter((item) => (item.category ?? null) === category);
            const label = category ?? '기타 자료';
            const keyword = reserved.has(label) ? group.keyword + ' · ' + label : label;
            reserved.add(keyword);
            return { ...group, keyword, items };
        });
        return categorized.filter(({ items }) => items.length);
    });
}
