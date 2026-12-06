import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse_keywords, source_label, source_links } from '../shared/query.js';
import { create_research_handler } from '../server/research.js';

test('정규화, 중복 제거 및 키워드 최대 6개', () => {
    assert.deepEqual(parse_keywords(' 생일, Ａ, a, 좋아하는   것\n싫어하는 것, 1, 2, 3'), ['생일','A','좋아하는 것','싫어하는 것','1','2']);
});

test('원문 서비스별 쿼리 및 공식 도메인 오인 방지', () => {
    const links = source_links('토키노 메리', '좋아하는 것');
    assert.equal(new URL(links[1].url).searchParams.get('search_query'), '"토키노 메리" 좋아하는 것');
    assert.equal(source_label('https://stellive.me/mary'), '스텔라이브 공식 사이트');
    assert.equal(source_label('https://stellive.me.example.org'), '웹 자료 · 출처 확인 필요');
});

test('키워드별 실제 후보·빈 결과·요청 실패를 분리', async () => {
    const handler = create_research_handler({fetch_fn: async (url) => {
        const keyword = url.searchParams.get('srsearch');
        if (keyword.endsWith('고장')) throw Error('network');
        return Response.json({query:{search:keyword.endsWith('생일') ? [{title:'테스트 문서',snippet:'<span>문서</span>',pageid:42}] : []}});
    }});
    let output;
    await handler({method:'GET',url:'/?target=Mary&keyword=생일&keyword=없음&keyword=고장'}, {writeHead(){},end(value){output=JSON.parse(value);}});
    assert.deepEqual(output.groups.map((group) => group.status), ['matches', 'empty', 'unavailable']);
    assert.equal(output.groups[0].items[0].description, '문서');
});

