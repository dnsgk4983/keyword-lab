import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { normalize_query, parse_keywords, source_links } from '../shared/query.js';
import KeywordAtlas from './keyword_atlas.jsx';
import ResearchExport from './research_export.jsx';
import { research_on_pages } from './pages_research.js';
import './styles.scss';

const suggested = ['생일', '좋아하는 것', '싫어하는 것'];
const history_key = 'keyword_lab_recents_v1';
const result_tabs = [
    { id: 'sources', text: '검색 결과' },
    { id: 'atlas', text: '키워드 정리' },
    { id: 'export', text: '차트·저장' }
];

function read_history() {
    try {
        const found = JSON.parse(localStorage.getItem(history_key) || '[]');
        return Array.isArray(found) ? found.slice(0, 8) : [];
    } catch {
        return [];
    }
}

function save_history(rows) {
    try {
        if (rows.length) {
            localStorage.setItem(history_key, JSON.stringify(rows));
        } else {
            localStorage.removeItem(history_key);
        }
    } catch {}
}

function history_id(row) {
    return JSON.stringify([row.target, row.keywords]);
}

function App() {
    const [target, set_target] = useState('');
    const [keyword_text, set_keyword_text] = useState('');
    const [history, set_history] = useState(read_history);
    const [history_notice, set_history_notice] = useState('');
    const history_ref = useRef(null);
    const [active, set_active] = useState(null);
    const [result_tab, set_result_tab] = useState('sources');
    const [busy, set_busy] = useState(false);
    const [notice, set_notice] = useState('');
    const running = useRef(null);
    const results_ref = useRef(null);
    const keywords = parse_keywords(keyword_text);

    async function submit(event) {
        event.preventDefault();
        const subject = normalize_query(target);
        if (!subject) return;
        const searched = keywords.length ? keywords : ['개요'];
        running.current?.abort();
        const controller = new AbortController();
        running.current = controller;
        const next = { target: subject, keywords: searched };
        const unique = [next, ...history.filter((row) => row.target !== subject || row.keywords.join() !== searched.join())].slice(0, 8);
        set_history(unique);
        save_history(unique);
        set_history_notice('');
        set_busy(true);
        set_result_tab('sources');
        set_notice('');
        set_active({ ...next, groups: [] });
        const query = new URLSearchParams({ target: subject });
        searched.forEach((term) => query.append('keyword', term));
        try {
            let body;
            if (import.meta.env.MODE === 'pages') {
                const api = import.meta.env.VITE_RESEARCH_API_URL;
                if (api) {
                    try {
                        const url = new URL(api);
                        if (url.protocol !== 'https:') throw Error('Insecure API');
                        url.search = query;
                        const timeout = AbortSignal.timeout(9000);
                        const response = await fetch(url, { credentials: 'omit', signal: AbortSignal.any([timeout, controller.signal]) });
                        if (!response.ok) throw Error('API unavailable');
                        const result = await response.json();
                        if (!Array.isArray(result.groups)) throw Error('Invalid results');
                        body = result;
                    } catch {}
                }
                if (!body && !controller.signal.aborted) body = await research_on_pages(subject, searched, controller.signal);
            } else {
                const response = await fetch('/api/research?' + query, { signal: controller.signal });
                if (!response.ok) throw Error('API unavailable');
                body = await response.json();
            }
            if (!controller.signal.aborted) set_active({ ...next, ...body });
        } catch {
            if (!controller.signal.aborted) set_notice('자동 수집 서버에 연결하지 못했어요. 아래 검색 링크로 원문을 찾을 수 있어요.');
        } finally {
            if (!controller.signal.aborted) {
                set_busy(false);
                if (window.matchMedia('(max-width: 710px)').matches) { setTimeout(() => results_ref.current?.scrollIntoView({ block: 'start' }), 0); }
            }
        }
    }

    function delete_history(index) {
        const updated = index === undefined ? [] : history.filter((_, position) => position !== index);
        set_history(updated);
        save_history(updated);
        set_history_notice(updated.length ? '검색 기록을 삭제했어요.' : '최근 검색 기록이 없어요.');
        requestAnimationFrame(() => {
            const buttons = history_ref.current?.querySelectorAll('.remove_recent');
            const next = buttons?.[Math.min(index ?? 0, buttons.length - 1)];
            (next ?? history_ref.current)?.focus({ preventScroll: true });
        });
    }

    function switch_tab_with_key(event) {
        const index = result_tabs.findIndex((tab) => tab.id === result_tab);
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? result_tabs.length - 1
            : (index + (event.key === 'ArrowRight' ? 1 : -1) + result_tabs.length) % result_tabs.length;
        set_result_tab(result_tabs[next].id);
        document.getElementById('tab_' + result_tabs[next].id)?.focus();
    }

    function jump_to_result(event, index) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const id = 'result_' + index;
        const section = document.getElementById(id);
        if (!section) return;
        event.preventDefault();
        if (window.location.hash !== '#' + id) {
            window.history.pushState(null, '', '#' + id);
        }
        section.focus({ preventScroll: true });
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        section.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    }

    function use_example() {
        set_target('토키노 메리');
        set_keyword_text(suggested.join(', '));
    }

    const group_for = (term) => active?.groups.find((group) => group.keyword === term);
    const result_keywords = active?.groups.length ? active.groups.map(({ keyword }) => keyword) : (active?.keywords ?? []);
    const source_count = new Set(active?.groups.flatMap((group) => group.items.map(({ url }) => url)) ?? []).size;

    return (
        <div className="lab">
            <header className="masthead">
                <div className="brand_mark" aria-hidden="true">KL</div>
                <span>Keyword Lab</span>
                <small>캐릭터 리서치</small>
            </header>
            <main>
                <section className="intro">
                    <p className="eyebrow">CHARACTER INDEX</p>
                    <h1>캐릭터 키워드 탐색</h1>
                    <p className="intro_body">이름과 궁금한 키워드를 넣고, 공식 자료와 참고 자료를 나눠 보세요.</p>
                </section>
                <div className="query_stack">
                    <form className="research_form" onSubmit={submit}>
                        <div className="form_top">
                            <h2>검색 조건</h2>
                            <button className="quiet" type="button" onClick={use_example}>메리 예시</button>
                        </div>
                        <label htmlFor="target">캐릭터</label>
                        <input id="target" value={target} onChange={(event) => set_target(event.target.value)} placeholder="이름 또는 활동명" maxLength={90} required />
                        <label htmlFor="keywords">키워드 (선택) <small>{keywords.length}/6 · 쉼표로 구분</small></label>
                        <textarea id="keywords" value={keyword_text} onChange={(event) => set_keyword_text(event.target.value)} placeholder="생일, 좋아하는 것, 싫어하는 것" rows={3} maxLength={450} />
                        {!!keywords.length && <div className="chips" aria-label="입력한 키워드">{keywords.map((term) => <span key={term}>{term}</span>)}</div>}
                        <button className={'run' + (busy ? ' is_searching' : '')} disabled={busy || !normalize_query(target)}>
                            {busy && <span className="search_spinner" aria-hidden="true" />}
                            {busy ? '키워드 검색 중…' : '키워드 검색'}
                        </button>
                    </form>
                    {(history.length > 0 || history_notice) && <section className="history" ref={history_ref} tabIndex={-1} aria-label="최근 검색">
                        <div className="history_head">
                            <h2>최근 검색</h2>
                            {history.length > 0 && <button className="clear_history" type="button" onClick={() => delete_history()}>전체 삭제</button>}
                        </div>
                        {history.length > 0 && <ul className="recent_list">
                            {history.map((row, index) => <li className="recent_row" key={history_id(row)}>
                                <button className="recent" onClick={() => {
                                    set_target(row.target);
                                    set_keyword_text(row.keywords.join(', '));
                                    document.getElementById('target')?.focus();
                                }} type="button">
                                    <strong>{row.target}</strong>
                                    <span>{row.keywords.join(' · ')}</span>
                                </button>
                                <button className="remove_recent" type="button" aria-label={row.target + ' · ' + row.keywords.join(', ') + ' 검색 기록 삭제'} onClick={() => delete_history(index)}>삭제</button>
                            </li>)}
                        </ul>}
                        <p className={history.length ? 'visually_hidden' : 'muted'} role="status">{history_notice}</p>
                    </section>}
                </div>
                <section ref={results_ref} className={'results' + (active ? '' : ' empty_board')} aria-busy={busy} aria-label="검색 결과">
                    <div className="results_head">
                        <p className="eyebrow">SOURCE INDEX</p>
                        <h2>{active?.target ?? '검색 결과'}</h2>
                        <p className="muted" role="status">{!active ? '검색하면 여기에 키워드별 출처가 표시돼요.'
                            : busy ? '키워드별 출처를 찾고 있어요.'
                            : notice || (result_keywords.length + '개 주제 · 출처 ' + source_count + '건 · 자동 검색: ' + active.provider + (active.has_broadcasts ? ' · 방송 표본 포함' : ''))}</p>
                    </div>
                    <div className="search_track" aria-hidden="true">{busy && <span />}</div>
                    {active && <>
                        {!busy && !notice && <div className="result_tabs" role="tablist" aria-label="결과 보기" onKeyDown={switch_tab_with_key}>
                            {result_tabs.map((tab) => <button key={tab.id} type="button" className="result_tab" role="tab" id={'tab_' + tab.id}
                                aria-controls={'panel_' + tab.id} aria-selected={result_tab === tab.id} tabIndex={result_tab === tab.id ? 0 : -1}
                                onClick={() => set_result_tab(tab.id)}>{tab.text}</button>)}
                        </div>}
                        {!busy && !notice && <section role="tabpanel" id="panel_atlas" aria-labelledby="tab_atlas" tabIndex={0} hidden={result_tab !== 'atlas'}>
                            <KeywordAtlas target={active.target} groups={active.groups} />
                        </section>}
                        {!busy && !notice && <section role="tabpanel" id="panel_export" aria-labelledby="tab_export" tabIndex={0} hidden={result_tab !== 'export'}>
                            <ResearchExport target={active.target} groups={active.groups} nameCandidates={active.name_candidates ?? []} />
                        </section>}
                        <section id="panel_sources" role={!busy && !notice ? 'tabpanel' : undefined}
                            aria-labelledby={!busy && !notice ? 'tab_sources' : undefined} tabIndex={!busy && !notice ? 0 : undefined} hidden={result_tab !== 'sources'}>
                            <nav className="result_index" aria-label="결과 바로가기">
                                {result_keywords.map((term, index) => <a key={term} href={'#result_' + index} onClick={(event) => jump_to_result(event, index)}>{term}<span>{busy ? '…' : (group_for(term)?.items.length ?? 0)}</span></a>)}
                            </nav>
                            {!!active.name_candidates?.length && <aside className="result_group name_candidates" aria-label="이름으로 찾은 후보">
                                <div className="group_title"><h3>이름으로 찾은 후보</h3></div>
                                <p className="muted">키워드 자료와는 별개예요. 동명이인일 수 있으니 원문에서 확인해 주세요.</p>
                                <ul>
                                    {active.name_candidates.map((item) => <li key={item.url}>
                                        <small>{item.label}</small>
                                        <h4>{item.title}</h4>
                                        {item.description && <p>{item.description}</p>}
                                        <a className="source_open" href={item.url} target="_blank" rel="noreferrer">원문 열기 <span>새 탭</span></a>
                                    </li>)}
                                </ul>
                            </aside>}
                            {active.has_broadcasts && !busy && <p className="muted">방송 키워드는 확인한 공개 영상의 제목과 분류를 기준으로 정리했어요. 전체 방송 기록이나 언급 빈도는 아니에요.</p>}
                            {result_keywords.includes('개요') && !busy && <p className="muted">개요에는 이름이 같은 공개 자료가 포함돼요. 다른 사람의 자료일 수 있어요.</p>}
                            <div className="result_list">
                                {result_keywords.map((term, index) => {
                                    const group = group_for(term);
                                    return <article className="result_group" key={term} id={'result_' + index} tabIndex={-1}>
                                        <div className="group_title">
                                            <h3>{term}</h3>
                                            <span className="result_badge">{busy ? '검색 중' : group?.items.length ? '자료 ' + group.items.length + '건' : group?.status === 'empty' ? '자료 없음' : '검색 실패'}</span>
                                        </div>
                                        {group?.items.length ? <ul>{group.items.map((item) => <li key={item.url}>
                                            <small>{item.label}</small>
                                            <h4>{item.title}</h4>
                                            <p>{item.description}</p>
                                            <a className="source_open" href={item.url} target="_blank" rel="noreferrer"
                                                aria-label={item.title + ' 원문 열기 (새 탭)'}>
                                                {item.label.includes('영상') ? '영상 열기' : '원문 열기'}
                                                <span>새 탭</span>
                                            </a>
                                        </li>)}</ul> : !busy && <p className="muted">{group?.status === 'empty' ? '자동 검색과 등록 자료에서 찾지 못했어요. 외부 검색 링크는 별도로 열 수 있어요.' : '자동 검색을 완료하지 못했어요.'}</p>}
                                        <div className="external_search">
                                            <p>다른 사이트에서 검색 <small>새 탭</small></p>
                                            <div className="links" role="group" aria-label={term + ' 직접 검색'}>
                                                {source_links(active.target, term).map((source) => <a key={source.name} href={source.url} target="_blank" rel="noreferrer"
                                                    aria-label={term + ' · ' + source.name + '에서 검색 (새 탭)'}>{source.name === '웹' ? 'Google' : source.name}</a>)}
                                            </div>
                                        </div>
                                    </article>;
                                })}
                            </div>
                        </section>
                    </>}
                </section>
            </main>
        </div>
    );
}


createRoot(document.getElementById('root')).render(<App />);
