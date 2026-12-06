import React, { useMemo, useState } from 'react';
import { group_broadcast_results } from '../shared/broadcast_sources.js';
import { related_groups } from '../shared/relations.js';

export default function KeywordAtlas({ target, groups }) {
    const [selection, set_selection] = useState(null);
    const topics = useMemo(() => related_groups(target, group_broadcast_results(groups), 10), [target, groups]);
    const topic = topics[selection?.group];
    const picked = topic?.terms.find((term) => term.key === selection?.key);

    function select_term(button, group, key) {
        set_selection({ group, key });
        const tile = button.closest('.atlas_group');
        const details = tile?.querySelector('.atlas_sources');
        if (details && window.matchMedia('(max-width: 710px)').matches) {
            requestAnimationFrame(() => {
                const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                details.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' });
            });
        }
    }

    return (
        <div className="keyword_atlas">
            <p className="muted">검색 자료에서 찾은 단어예요. 카드를 누르면 출처를 볼 수 있어요.</p>
            {!topics.length && <p className="atlas_blank">정리할 단어를 찾지 못했어요.</p>}
            <div className="atlas_grid">
                {topics.map((entry, index) => <section className={'atlas_group atlas_tone_' + (index % 3)} key={entry.keyword}>
                    <div className="atlas_caption">
                        <small>{String(index + 1).padStart(2, '0')}</small>
                        <h3>{entry.keyword}</h3>
                        <small>{entry.terms.length}개</small>
                    </div>
                    <ul className="atlas_tiles">
                        {entry.terms.map((term) => <li key={term.key}>
                            <button type="button" className="atlas_tile"
                                aria-label={term.word + ' · 출처 ' + term.sources.length + '건'}
                                aria-pressed={selection?.group === index && selection?.key === term.key}
                                onClick={(event) => select_term(event.currentTarget, index, term.key)}>
                                <span>{term.word}</span>
                                <small aria-hidden="true">출처 {term.sources.length}건</small>
                            </button>
                        </li>)}
                    </ul>
                    <div className="atlas_sources" aria-live="polite" hidden={selection?.group !== index}>
                        {selection?.group === index && picked && <>
                            <h4>{picked.word} <small>출처 {picked.sources.length}건</small></h4>
                            <ul>
                                {picked.sources.map((source) => <li key={source.url}>
                                    <small>{source.label}</small>
                                    <a href={source.url} target="_blank" rel="noreferrer">{source.title} <span>(새 탭)</span></a>
                                </li>)}
                            </ul>
                        </>}
                    </div>
                </section>)}
            </div>
        </div>
    );
}
