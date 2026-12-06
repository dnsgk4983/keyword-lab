import assert from 'node:assert/strict';
import test from 'node:test';
import { broadcast_sources, discovery_topics, group_broadcast_results } from '../shared/broadcast_sources.js';
import { curated_sources } from '../server/official.js';
import { related_groups } from '../shared/relations.js';

test('시부키 이름만 검색해도 확보된 방송 자료를 여러 주제로 나눈다', () => {
    const topics = discovery_topics('텐코 시부키', ['개요'], curated_sources);
    for (const topic of ['생일', '키', '팬네임', '노래·커버', '게임', '소통 방송']) assert.ok(topics.includes(topic));
});

test('방송 스타일은 실제 양쪽 플랫폼 영상에서 게임과 음악 등 여러 단어를 찾는다', () => {
    const items = curated_sources('시부키', '방송 스타일');
    assert.ok(items.length >= 70);
    assert.equal(new Set(items.map(({ url }) => url)).size, items.length);
    assert.deepEqual(new Set(items.map(({ url }) => new URL(url).hostname)), new Set(['www.youtube.com', 'chzzk.naver.com']));
    const [{ terms }] = related_groups('텐코 시부키', [{ keyword: '방송 스타일', items }], 18);
    for (const term of ['마인크래프트', '리그 오브 레전드', '발헤임']) {
        assert.ok(terms.some(({ word, sources }) => word === term && sources.length));
    }
});

test('질문과 다른 방송을 끼워넣거나 다른 사람에게 시부키 자료를 합치지 않는다', () => {
    assert.equal(broadcast_sources('텐코 시부키', '생일').length, 0);
    assert.equal(broadcast_sources('유즈하 리코', '방송 스타일').length, 0);
    assert.deepEqual(discovery_topics('이효리', ['개요'], curated_sources), ['개요']);
    assert.deepEqual(discovery_topics('시부키', ['방송 스타일'], curated_sources), ['방송 스타일']);
});

test('방송 스타일 차트는 넓은 한 주제를 실제 영상 분류로 쪼갠다', () => {
    const items = broadcast_sources('텐코 시부키', '방송 스타일');
    const sections = group_broadcast_results([{ keyword: '방송 스타일', items }]);
    assert.ok(sections.length >= 4);
    assert.equal(sections.flatMap(({ items }) => items).length, items.length);
});

test('소속을 포함한 담유이 검색도 실제 공개 자료를 반환한다', () => {
    const topics = discovery_topics('프로젝트 아이 담유이', ['개요'], curated_sources);
    assert.ok(topics.includes('게임') && topics.includes('노래·커버'));
    assert.equal(curated_sources('프로젝트 아이 담유이', '방송 스타일').length, 30);
    assert.ok(curated_sources('담유이', '로블록스').length >= 2);
});
