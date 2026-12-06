import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discover_public_names } from '../shared/public_names.js';
import { curated_sources } from '../server/official.js';
import { create_research_handler } from '../server/research.js';

function fixture(url) {
    assert.equal(url.searchParams.get('origin'), '*');
    if (url.hostname === 'www.wikidata.org') {
        return Response.json({ search: [
            { id: 'Q77', label: '공개 예시', description: '가수' },
            { id: 'Q78', label: '다른 이름', description: '기자' },
            { id: 'not-entity', label: '공개 예시' }
        ] });
    }
    return Response.json({ query: { search: [
        { pageid: 42, title: '공개 예시 (작가)', snippet: '<span>작가</span>' },
        { pageid: 43, title: '다른 이름', snippet: '공개 예시를 언급하더라도 제목은 다른 대상' }
    ] } });
}

test('등록되지 않은 이름은 위키백과와 위키데이터에서 찾고 이름 후보로 구분', async () => {
    const rows = await discover_public_names('공개 예시', { fetch_fn: fixture });
    assert.equal(rows.length, 2);
    assert.deepEqual(rows.map((item) => item.description), ['작가', '가수']);
    assert.ok(rows.every((item) => item.label.includes('이름 후보')));
});

test('키워드 없이 검색한 경우 이름 자료와 공식 출처를 보여줌', async () => {
    const handler = create_research_handler({ fetch_fn: fixture });
    let output;
    await handler({ method: 'GET', url: '/?target=' + encodeURIComponent('공개 예시') }, {
        writeHead(status) { assert.equal(status, 200); },
        end(value) { output = JSON.parse(value); }
    });
    assert.equal(output.groups[0].keyword, '개요');
    assert.equal(output.groups[0].items.length, 2);
    assert.equal(curated_sources('텐코 시부키', '생일')[0].terms[0], '3월 21일');
    assert.ok(curated_sources('부키', '싫어하는 거')[0].label.includes('미확인'));
});
