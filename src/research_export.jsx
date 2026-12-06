import { useState } from "react";
import { group_broadcast_results } from "../shared/broadcast_sources.js";
import { keyword_counts, research_csv } from "../shared/research_csv.js";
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

function fit_text(ctx, value, max_width) {
    const chars = Array.from(String(value).replace(/\s+/gu, " "));
    if (ctx.measureText(chars.join("")).width <= max_width) {
        return chars.join("");
    }
    while (chars.length && ctx.measureText(chars.join("") + "…").width > max_width) {
        chars.pop();
    }
    return chars.join("") + "…";
}

function representative_sources(groups, name_candidates) {
    const sources = [];
    const used = new Set();
    const add = (item, context, limit) => {
        const key = context + "\n" + item?.url;
        if (sources.length >= limit || !item?.title || !item.url || used.has(key)) {
            return;
        }
        used.add(key);
        sources.push({ ...item, context });
    };

    for (const { keyword, items = [] } of groups) {
        const first_new = items.find((item) => item.title && item.url);
        add(first_new, keyword, 6);
    }
    for (const item of name_candidates) {
        add(item, "이름 검색", 8);
    }
    for (const { keyword, items = [] } of groups) {
        for (const item of items) {
            add(item, keyword, 8);
        }
    }
    return sources;
}

async function make_png(target, counts, sources) {
    await document.fonts?.ready;
    const canvas = document.createElement("canvas");
    const width = 900;
    const rows = Math.ceil(counts.length / 3);
    const height = 208 + rows * 70 + (sources.length ? 64 + sources.length * 67 : 0);
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("NO_CANVAS");
    }
    ctx.scale(2, 2);
    const put = (value, x, y, size, color, weight = 500, max = width - x - 46) => {
        ctx.font = weight + " " + size + "px system-ui, 'Malgun Gothic', sans-serif";
        ctx.fillStyle = color;
        ctx.fillText(fit_text(ctx, value, max), x, y);
    };
    const block = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    };
    block(0, 0, width, height, "#f3f5fd");
    block(28, 28, width - 56, height - 56, "#ffffff");
    put("KEYWORD LAB / 결과 요약", 56, 70, 17, "#4b4f9d", 700);
    put(target, 56, 119, 34, "#20223d", 750);
    put("키워드별 출처 수 · 같은 링크는 한 번만 집계", 56, 156, 17, "#555b78");
    counts.forEach(({ keyword, count }, index) => {
        const x = 56 + (index % 3) * 268;
        const y = 177 + Math.floor(index / 3) * 70;
        block(x, y, 252, 58, ["#eeecff", "#eaf3fc", "#f3eef8"][index % 3]);
        put(keyword, x + 14, y + 22, 15, "#20223d", 650, 226);
        put(count ? count + "건" : "미확인", x + 14, y + 43, 14, "#48477a", 700, 226);
    });
    if (sources.length) {
        const y = 203 + rows * 70;
        put("주요 검색 결과", 56, y, 20, "#4b4f9d", 700);
        sources.forEach(({ context, label, title, description }, index) => {
            const row_y = y + 37 + index * 67;
            put([context, label, title].filter(Boolean).join(" · "), 56, row_y, 17, "#20223d", 650);
            if (description) {
                put(description, 56, row_y + 24, 15, "#555b78");
            }
        });
    }
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG_EXPORT")), "image/png");
    });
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
            save_blob(await make_png(target, counts, representative_sources(ranked, nameCandidates)), filename + ".png");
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