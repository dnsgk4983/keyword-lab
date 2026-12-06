import { useState } from "react";
import { group_broadcast_results } from "../shared/broadcast_sources.js";
import { keyword_counts, research_csv } from "../shared/research_csv.js";
import { make_report_png } from "./research_report_image.js";
import "./research_export.scss";

function save_blob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    try {
        link.click();
    } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
}

export default function Research_export({ target, groups = [], nameCandidates = [] }) {
    const [saving, set_saving] = useState(false);
    const [status, set_status] = useState("");
    const ranked = group_broadcast_results(groups).map((group) => ({ ...group, ...keyword_counts([group])[0] })).sort((a, b) => b.count - a.count);
    const counts = ranked.map(({ keyword, count }) => ({ keyword, count }));
    const distinct_sources = new Set(groups.flatMap(({ items = [] }) => items.map(({ url }) => url).filter(Boolean))).size;
    const matched_topics = counts.filter(({ count }) => count > 0).length;
    const has_results = groups.some(({ items }) => items?.length) || nameCandidates.length > 0;
    const filename = "키워드랩_" + (String(target).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim().slice(0, 70) || "검색결과");

    const download_csv = () => {
        try {
            save_blob(new Blob([research_csv(target, groups, nameCandidates)], { type: "text/csv;charset=utf-8" }), filename + ".csv");
            set_status("CSV 다운로드를 시작했어요.");
        } catch {
            set_status("CSV를 저장하지 못했어요. 다시 시도해 주세요.");
        }
    };
    const download_png = async () => {
        set_saving(true);
        set_status("");
        try {
            save_blob(await make_report_png(target, ranked, nameCandidates), filename + ".png");
            set_status("PNG 다운로드를 시작했어요.");
        } catch {
            set_status("이미지를 저장하지 못했어요. 다시 시도해 주세요.");
        } finally {
            set_saving(false);
        }
    };

    return (
        <section className="research_export" aria-label="검색 결과 요약과 내보내기">
            <header className="research_export_header">
                <div>
                    <p className="research_export_kicker">검색 리포트</p>
                    <h3>{target} · 주제별 자료</h3>
                    <p>출처 수를 보여줘요. 방송에서 언급된 횟수는 아니에요.</p>
                </div>
                <div className="research_export_actions">
                    <button type="button" disabled={!has_results} onClick={download_csv}>CSV 저장</button>
                    <button type="button" disabled={!has_results || saving} onClick={download_png}>
                        {saving ? "이미지 만드는 중…" : "이미지 저장"}
                    </button>
                </div>
            </header>
            <div className="research_export_summary">
                <div><span>자료가 있는 주제</span><strong>{matched_topics}<small> / {counts.length}</small></strong></div>
                <div><span>전체 고유 출처</span><strong>{distinct_sources}<small>건</small></strong></div>
            </div>
            {counts.length > 0 && (
                <ol className="research_export_topics" aria-label="주제별 출처 수 (많은 순)">
                    {ranked.map(({ keyword, count, status: search_status, items }) => (
                        <li key={keyword}>
                            <div className="research_export_row">
                                <span>{keyword}</span>
                                <strong>{count ? count + "건" : search_status === "unavailable" ? "검색 실패" : "미확인"}</strong>
                            </div>
                            {count > 0 && <details>
                                <summary>출처 보기</summary>
                                <ul>{[...new Map(items.filter(({ url }) => url).map((item) => [item.url, item])).values()].map(({ title, url, label }) => (
                                    <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a><small>{label}</small></li>
                                ))}</ul>
                            </details>}
                        </li>
                    ))}
                </ol>
            )}
            {!distinct_sources && <p>연결된 키워드 출처가 아직 없어요.</p>}
            {nameCandidates.length > 0 && <p>이름 검색 결과 {nameCandidates.length}건은 키워드 집계에 포함되지 않아요.</p>}
            <p className="research_export_status" role="status">{status}</p>
        </section>
    );
}