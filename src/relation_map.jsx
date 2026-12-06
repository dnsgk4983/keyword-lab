import React, { useMemo, useState } from 'react';
import { related_groups } from '../shared/relations.js';

export default function RelationMap({ target, groups }) {
    const [open, set_open] = useState(true);
    const [selection, set_selection] = useState(null);
    const branches = useMemo(() => related_groups(target, groups), [target, groups]);
    const picked = branches[selection?.branch]?.terms.find((term) => term.key === selection?.key);

    return (
        <section className="relation_map" aria-label="연관 단어 관계도">
            <div className="relation_head">
                <div>
                    <h3>연관 단어 관계도</h3>
                    <p>검색 자료에 나온 단어를 자동으로 묶어요. 연결 자체가 사실을 확인했다는 뜻은 아니에요.</p>
                </div>
                {!!branches.length && <button type="button" className="quiet" aria-expanded={open} aria-controls="relation_content" onClick={() => set_open(!open)}>
                    {open ? '관계도 접기' : '관계도 열기'}
                </button>}
            </div>
            {!branches.length && <p className="muted">관계도로 보여줄 단어를 찾지 못했어요.</p>}
            {!!branches.length && <div id="relation_content" hidden={!open}>
                <div className="relation_diagram">
                    <div className="relation_root"><small>검색 대상</small><strong>{target}</strong></div>
                    <ul className="relation_branches">
                        {branches.map((branch, index) => <li className="relation_branch" key={branch.keyword}>
                            <h4>{branch.keyword}</h4>
                            <ul className="relation_terms">
                                {branch.terms.map((term) => <li key={term.key}>
                                    <button type="button" className="relation_term" aria-label={term.word + ' · 자료 ' + term.sources.length + '건'} aria-pressed={selection?.branch === index && selection?.key === term.key}
                                        onClick={() => set_selection({ branch: index, key: term.key })}>
                                        {term.word}<small aria-hidden="true">{term.sources.length}</small>
                                    </button>
                                </li>)}
                            </ul>
                        </li>)}
                    </ul>
                </div>
                <div className="relation_evidence" aria-live="polite">
                    {picked ? <>
                        <h4>{picked.word} <small>등장 자료 {picked.sources.length}건</small></h4>
                        <ul>
                            {picked.sources.map((source) => <li key={source.url}>
                                <small>{source.label}</small>
                                <a href={source.url} target="_blank" rel="noreferrer">{source.title}<span> (새 탭)</span></a>
                            </li>)}
                        </ul>
                    </> : <p>단어를 누르면 등장한 자료를 볼 수 있어요. 옆 숫자는 자료 수예요.</p>}
                </div>
            </div>}
        </section>
    );
}
