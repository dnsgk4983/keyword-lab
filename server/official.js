import { normalize_query } from '../shared/query.js';

const mary_names = new Set(['토키노메리', 'tokinomary']);
const profile_url = 'https://stellive.me/mary';
const fan_url = 'https://d.namu.moe/w/토키노%20메리';
const video_url = 'https://www.youtube.com/watch?v=q4ABdGflPbc';

const profile_fields = [
    [['생일', '생년월일', 'birthday'], '공식 프로필에 생일은 6월 13일로 표기돼요.', '6월 13일'],
    [['키', '신장', 'height'], '공식 프로필에 키는 159cm로 표기돼요.', '159cm'],
    [['팬네임', '팬덤명', '팬이름'], '공식 프로필에 팬네임은 단추로 표기돼요.', '단추']
];

export function curated_sources(target, keyword) {
    const name = normalize_query(target).toLowerCase().replaceAll(' ', '');
    const topic = normalize_query(keyword).toLowerCase().replaceAll(' ', '');
    if (!mary_names.has(name)) return [];
    const profile = profile_fields.find(([aliases]) => aliases.includes(topic));
    if (profile) {
        return [{
            title: '토키노 메리 공식 프로필',
            description: profile[1],
            terms: [profile[2]],
            url: profile_url,
            label: '공식 프로필'
        }];
    }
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
    const dislikes = ['싫어하는것', '싫어하는거', '불호', 'dislikes'].includes(topic);
    const likes = ['좋아하는것', '좋아하는거', '취향', '좋아하는음식', 'likes'].includes(topic);
    if (!likes && !dislikes) return [];
    return [{
        title: '토키노 메리 · 성격 및 취향',
        description: dislikes
            ? '팬 위키에는 무서운 것을 싫어한다고 정리돼 있어요. 샤워를 싫어한다는 내용은 솜인형 설정과 함께 소개돼요.'
            : '팬 위키에는 취미로 바느질과 노래, 즐기는 음식·음료로 연어와 밀크티가 정리돼 있어요.',
        url: fan_url,
        label: '팬 위키 · 원본 발언 미확인',
        terms: dislikes ? ['무서운 것', '샤워', '솜인형'] : ['바느질', '노래', '연어', '밀크티']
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
