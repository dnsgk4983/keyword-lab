import assert from 'node:assert/strict';
import { test } from 'node:test';
import { related_groups } from '../shared/relations.js';

test('연관 단어는 실제 출처와 연결하고, 중복 URL을 한 건으로 셈', () => {
    const fan = { title: '메리 취향', description: '바느질과 연어를 좋아하는 메리', url: 'https://example.com/fan', label: '팬 요약' };
    const channel = { title: '공식 프로필', terms: ['6월 13일'], url: 'https://example.com/official', label: '공식' };
    const result = related_groups('토키노 메리', [
        { keyword: '좋아하는 것', items: [fan, fan] },
        { keyword: '생일', items: [channel] },
        { keyword: '자료 없음', items: [] }
    ]);
    assert.deepEqual(result.map((row) => row.keyword), ['좋아하는 것', '생일']);
    assert.deepEqual(result[0].terms.map((term) => term.word), ['바느질', '연어']);
    assert.deepEqual(result[0].terms[0].sources, [fan]);
    assert.equal(result[1].terms[0].word, '6월 13일');
});
