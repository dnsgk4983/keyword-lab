import { normalize_query } from '../shared/query.js';
import { broadcast_sources } from '../shared/broadcast_sources.js';

const roster = [
    ["yuni","아야츠노 유니","5월 21일","150cm","아르냥",["유니","Ayatsuno Yuni"]],
    ["hina","시라유키 히나","1월 5일","156cm","해둥이",["히나","Shirayuki Hina"]],
    ["mashiro","네네코 마시로","2월 22일","160cm","마로",["마시로","Neneko Mashiro"]],
    ["lize","아카네 리제","10월 1일","165cm","피엔나",["리제","Akane Lize"]],
    ["tabi","아라하시 타비","9월 7일","150cm","뿡댕이",["타비","Arahashi Tabi"]],
    ["shibuki","텐코 시부키","3월 21일","157cm","이나리",["시부키","부키","Tenko Shibuki"]],
    ["rin","아오쿠모 린","5월 3일","160cm","쿠리미",["Aokumo Rin"]],
    ["nana","하나코 나나","8월 7일","142cm","페토",["Hanako Nana"]],
    ["riko","유즈하 리코","4월 13일","158cm","치코",["Yuzuha Riko"]],
    ["toa","시즈키 토아","11월 22일","157cm","부마",["시즈키토아","Shizuki Toa"]],
    ["rang","코가네 랑","8월 22일","145cm","호치",["Kogane Rang"]],
    ["hiyori","하나요 히요리","3월 31일","161cm","도리",["Hanayo Hiyori"]],
    ["mary","토키노 메리","6월 13일","159cm","단추",["Tokino Mary"]],
    ["huya","사키하네 후야","7월 7일",null,"바쿠",["Sakihane Huya"]],
];

function lookup_key(value) {
    return normalize_query(value).toLocaleLowerCase('ko-KR').replaceAll(' ', '');
}

const profiles = new Map(roster.flatMap((row) => [row[1], ...row[5]].map((alias) => [lookup_key(alias), row])));
const fan_url = 'https://d.namu.moe/w/토키노%20메리';
const video_url = 'https://www.youtube.com/watch?v=q4ABdGflPbc';
const molala_birthday = {
    title: '모라라 · Night Dancer 생일 기념 커버',
    description: '모라라 본인 음악 채널의 영상 설명에 생일이 7월 7일이라고 적혀 있어요.',
    url: 'https://www.youtube.com/watch?v=XVqUV4Fy5Nk',
    label: '본인 영상 · YouTube',
    terms: ['7월 7일']
};

const fields = [
    ['생일', ['생일', '생년월일', 'birthday'], 2],
    ['키', ['키', '신장', 'height'], 3],
    ['팬네임', ['팬네임', '팬덤명', '팬이름'], 4]
];

export function curated_sources(target, keyword) {
    const topic = lookup_key(keyword);
    const key = lookup_key(target);
    if (['모라라', 'molala', 'morara'].includes(key) && ['개요', '생일', '생년월일', 'birthday'].includes(topic)) {
        return [molala_birthday];
    }
    const member = profiles.get(key);
    const broadcasts = broadcast_sources(target, keyword);
    if (broadcasts.length) return broadcasts;
    if (!member) return [];
    const [slug, name] = member;
    const rows = fields.filter(([, aliases, index]) => member[index] && (topic === '개요' || aliases.includes(topic)));
    if (rows.length) {
        return [{
            title: name + ' 공식 프로필',
            description: rows.map(([label, , index]) => label + ': ' + member[index]).join(' · '),
            terms: rows.map(([, , index]) => member[index]),
            url: 'https://stellive.me/' + slug,
            label: '공식 프로필'
        }];
    }
    const dislikes = ['싫어하는것', '싫어하는거', '불호', 'dislikes'].includes(topic);
    const likes = ['좋아하는것', '좋아하는거', '취향', '좋아하는음식', 'likes'].includes(topic);
    if (slug === 'shibuki' && (dislikes || likes)) {
        return [{
            title: '텐코 시부키 · 취향',
            description: dislikes ? '팬 위키에는 와사비와 겨자를 좋아하지 않는다고 정리돼 있어요.' : '팬 위키에는 유부초밥을 특히 좋아한다고 정리돼 있어요.',
            url: 'https://www.namu.moe/w/텐코%20시부키',
            label: '팬 위키 · 원본 발언 미확인',
            terms: dislikes ? ['와사비', '겨자'] : ['유부초밥']
        }];
    }
    if (slug !== 'mary') return [];
    if (['x', '트위터', 'sns'].includes(topic)) {
        return [{
            title: '토키노 메리 X 계정',
            description: '공개 게시물과 방송 소식을 볼 수 있는 본인 계정이에요.',
            url: 'https://x.com/tokinomary',
            label: '본인 채널 · X'
        }];
    }
    if (['치지직', '방송', '방송채널'].includes(topic)) {
        return [{
            title: '토키노 메리 치지직 채널',
            description: '본인 방송과 다시보기, 클립을 볼 수 있어요.',
            url: 'https://chzzk.naver.com/792acf9ca28b42918710327e14b06b68',
            label: '본인 채널 · 치지직'
        }];
    }
    if (!likes && !dislikes) return [];
    return [{
        title: '토키노 메리 · 성격 및 취향',
        description: dislikes
            ? '팬 위키에는 무서운 것을 싫어한다고 정리돼 있어요. 샤워를 싫어한다는 내용은 솜인형 설정과 함께 소개돼요.'
            : '팬 위키에는 취미로 바느질과 노래, 즐기는 음식·음료로 연어와 밀크티가 정리돼 있어요.',
        url: fan_url,
        label: '팬 위키 · 원본 발언 미확인',
        terms: dislikes ? ['무서운 것', '샤워'] : ['바느질', '노래', '연어', '밀크티']
    }, {
        title: '토키노 메리 데뷔 편집본',
        description: '본인 채널에 올라온 데뷔 방송 편집본이에요. 위 취향 항목을 이 영상의 특정 발언으로 확인한 것은 아니에요.',
        url: video_url,
        label: '본인 채널 · 참고 영상',
        terms: []
    }, {
        title: '메리 스페이스 팬 요약',
        description: '음식 취향을 포함한 스페이스 내용을 팬이 정리한 글이에요. 원음이나 정확한 발언은 확인되지 않았어요.',
        url: 'https://gall.dcinside.com/mgallery/board/view/?id=stellive&no=8011868',
        label: '디시인사이드 · 팬 요약',
        terms: []
    }];
}
