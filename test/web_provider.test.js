import assert from 'node:assert/strict';
import test from 'node:test';
import { create_research_handler } from '../server/research.js';
import { curated_sources } from '../server/official.js';

async function research(target, keywords, fetch_fn) {
    const query = new URLSearchParams({ target });
    for (const keyword of keywords) query.append('keyword', keyword);
    let body;
    const response = { writeHead() {}, end(raw) { body = JSON.parse(raw); } };
    await create_research_handler({ key: 'fixture-key', fetch_fn })({ method: 'GET', url: '/api/research?' + query }, response);
    return body;
}

test('위키에 없는 이름도 웹 검색이 연결되면 이름만으로 동작한다', async () => {
    const result = await research('미등록테스트인물', [], async (url, options) => {
        if (url.hostname !== 'api.search.brave.com') return Response.json({});
        assert.equal(options.headers['X-Subscription-Token'], 'fixture-key');
        assert.equal(url.searchParams.get('q'), '"미등록테스트인물"');
        return Response.json({ web: { results: [
            { title: '미등록테스트인물 활동', description: '이름 후보', url: 'https://example.org/work' },
            { title: '완전히 다른 이름', description: '', url: 'https://example.org/wrong' }
        ] } });
    });
    assert.equal(result.groups[0].items.length, 1);
    assert.equal(result.groups[0].items[0].url, 'https://example.org/work');
    assert.match(result.groups[0].items[0].label, /이름 후보/u);
    assert.match(result.provider, /Brave/u);
    assert.ok(!JSON.stringify(result).includes('fixture-key'));
});

test('위키 공급자가 실패해도 확인한 공개 웹 결과를 잃지 않는다', async () => {
    const result = await research('미등록테스트인물', ['생일'], async (url) => {
        if (url.hostname !== 'api.search.brave.com') throw Error('wiki unavailable');
        return Response.json({ web: { results: [
            { title: '미등록테스트인물 공식 행사', description: '공개 자료', url: 'https://example.org/event' }
        ] } });
    });
    assert.equal(result.groups[0].items[0].url, 'https://example.org/event');
});

test('모라라의 공개 생일은 본인 영상의 날짜 설명을 근거로 한다', () => {
    const [result] = curated_sources('모라라', '생일');
    assert.deepEqual(result.terms, ['7월 7일']);
    assert.equal(result.url, 'https://www.youtube.com/watch?v=XVqUV4Fy5Nk');
});
