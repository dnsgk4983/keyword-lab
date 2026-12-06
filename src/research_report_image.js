const palette = [
    { paper: "#E5E8FD", ink: "#38348B", pop: "#4B43A9" },
    { paper: "#DDF1EF", ink: "#175653", pop: "#275D55" },
    { paper: "#F5E5EC", ink: "#753856", pop: "#894266" },
    { paper: "#F7EDDA", ink: "#6E421E", pop: "#80522C" },
];

function compact(value) {
    return String(value ?? "").replace(/\s+/gu, " ").trim();
}

function distinct_items(items = []) {
    return [...new Map(items.filter(({ url }) => url).map((item) => [item.url, item])).values()];
}

function evidence_terms(items, keyword) {
    const generic = new Set(["커버곡", "합방", "공포 게임", keyword].map((term) => term.toLowerCase()));
    if (keyword.endsWith("게임")) {
        for (const tag of ["카페탐방", "기념 콘텐츠", "수능풀이", "신의상"]) generic.add(tag);
    }
    const terms = new Map();
    for (const { terms: item_terms } of items) {
        if (!Array.isArray(item_terms)) {
            continue;
        }
        for (const term of new Set(item_terms.map(compact))) {
            const key = term.toLowerCase();
            if (term && !generic.has(key)) {
                const previous = terms.get(key);
                terms.set(key, { term, count: (previous?.count ?? 0) + 1 });
            }
        }
    }
    return [...terms.values()].sort((a, b) => b.count - a.count).slice(0, 3).map(({ term }) => term);
}

export function report_content(target, ranked, name_candidates = []) {
    const is_candidate = ({ label }) => compact(label).includes("이름 후보");
    const topics = ranked.map((group) => ({ ...group, items: group.items.filter((item) => !is_candidate(item)) }))
        .map((group) => ({ ...group, count: distinct_items(group.items).length }))
        .filter(({ count }) => count > 0);
    const cards = [...topics].sort((a, b) => {
        const a_named = a.items.some(({ terms }) => Array.isArray(terms) && terms.length > 0);
        const b_named = b.items.some(({ terms }) => Array.isArray(terms) && terms.length > 0);
        return Number(b_named) - Number(a_named) || b.count - a.count;
    }).slice(0, 4).map(({ keyword, items }) => {
        const distinct = distinct_items(items);
        const terms = evidence_terms(distinct, keyword);
        const labels = terms.map((term) => Array.from(term).length > 17 ? term.replace(/\s+\([^)]*\)$/u, "") : term);
        const sample = distinct.find(({ title }) => compact(title));
        const platforms = [...new Set(distinct.map(({ label }) => compact(label).split(" · ").at(-1)).filter(Boolean))];
        return { topic: keyword, count: distinct.length, terms: labels, sample: keyword === "편집 영상" || keyword === "기타 다시보기" ? "세부 키워드 미분류" : compact(sample?.title), platforms };
    });
    const candidates = distinct_items([...name_candidates, ...ranked.flatMap(({ items }) => items).filter(is_candidate)]);
    if (!cards.length && candidates.length) {
        cards.push({
            topic: "이름 검색 후보",
            count: candidates.length,
            terms: [],
            sample: compact(candidates[0].title),
            platforms: [],
            is_candidate: true,
        });
    }
    return {
        target: compact(target),
        cards,
        source_total: distinct_items(topics.flatMap(({ items }) => items)).length,
        topic_total: topics.length,
        candidate_total: candidates.length,
    };
}

function rounded(ctx, x, y, width, height, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = color;
    ctx.fill();
}

function font(ctx, size, weight) {
    ctx.font = weight + " " + size + "px 'Malgun Gothic', system-ui, sans-serif";
}

function wrap(ctx, value, max_width, max_lines) {
    const characters = Array.from(compact(value));
    const lines = [];
    let current = "";
    for (const character of characters) {
        if (current && ctx.measureText(current + character).width > max_width) {
            lines.push(current.trim());
            current = character;
            if (lines.length === max_lines) {
                let last = lines[max_lines - 1];
                while (last && ctx.measureText(last + "…").width > max_width) {
                    last = Array.from(last).slice(0, -1).join("");
                }
                lines[max_lines - 1] = last.trim() + "…";
                return lines;
            }
        } else {
            current += character;
        }
    }
    if (current) {
        lines.push(current.trim());
    }
    return lines;
}

function text(ctx, value, x, baseline, options) {
    const { size, weight = 600, color = "#222840", width = 510, max_lines = 1, step = size * 1.4 } = options;
    font(ctx, size, weight);
    ctx.fillStyle = color;
    const lines = wrap(ctx, value, width, max_lines);
    lines.forEach((line, index) => ctx.fillText(line, x, baseline + index * step));
    return lines.length;
}

function draw_bubble(ctx, card, index, x, y, width, height) {
    const style = palette[index % palette.length];
    const inset = width * 0.10;
    const inner_width = width - 2 * inset;
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = "#FAF8FF";
    ctx.lineWidth = 4;
    ctx.stroke();

    const aligned = (value, base, options) => {
        ctx.textAlign = "center";
        const result = text(ctx, value, x + width / 2, base, { width: inner_width, ...options });
        ctx.textAlign = "start";
        return result;
    };
    const count = card.is_candidate ? "후보 " + card.count + "건" : "출처 " + card.count + "개";
    aligned(count, y + height * 0.24, { size: 15, weight: 800, color: style.ink });
    const title_lines = aligned(card.topic, y + height * 0.41, { size: 23, weight: 850, max_lines: 2, step: 24 });
    const label = card.terms.length ? card.terms.join(" · ") : card.sample;
    if (card.terms.length && title_lines === 1) {
        card.terms.slice(0, 3).forEach((term, line) => {
            aligned(term, y + height * 0.52 + 17 + line * 19, { size: 15 });
        });
    } else {
        aligned(label, y + height * 0.41 + title_lines * 25, { size: 17, max_lines: title_lines === 1 ? 2 : 1, step: 20 });
    }
}

function bubble_position(index, count, highest, total) {
    if (total === 1) {
        return [117, 365, 366, 200];
    }
    const centers = [[198, 435], [418, 508], [177, 625], [388, 696]];
    const [cx, cy] = centers[index];
    const ratio = Math.sqrt(count / Math.max(1, highest));
    const width = 218 + 89 * ratio;
    const height = 160 + 40 * ratio;
    return [cx - width / 2, cy - height / 2, width, height];
}

export async function make_report_png(target, ranked, name_candidates) {
    await document.fonts?.ready;
    const report = report_content(target, ranked, name_candidates);
    const width = 600;
    const height = report.cards.length > 2 ? 895 : 695;
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("NO_CANVAS");
    }
    ctx.scale(2, 2);
    const gradient = ctx.createLinearGradient(0, 0, width, 260);
    gradient.addColorStop(0, "#222140");
    gradient.addColorStop(1, "#3A3263");
    ctx.fillStyle = "#FAF8FF";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 265);

    ctx.strokeStyle = "rgba(221, 213, 255, .22)";
    ctx.lineWidth = 1.2;
    for (const radius of [32, 54, 78, 102, 126]) {
        ctx.beginPath();
        ctx.arc(539, 39, radius, 0, Math.PI * 2);
        ctx.stroke();
    }
    rounded(ctx, 536, 35, 7, 7, 3.5, "#E4D6FF");
    text(ctx, "검색 결과 아카이브", 34, 54, { size: 19, weight: 700, color: "#DED7FC" });
    const title_rows = text(ctx, report.target, 32, 122, { size: 52, weight: 850, color: "#FFF", width: 534, max_lines: 2, step: 60 });
    text(ctx, "관련 키워드 한눈에 보기", 35, title_rows > 1 ? 222 : 180, { size: 23, weight: 600, color: "#E5DFFC" });

    rounded(ctx, 31, 241, 538, 77, 17, "#FFFFFF");
    const summary_text = report.source_total
        ? "확인된 주제 " + report.topic_total + "개   ·   고유 출처 " + report.source_total + "개"
        : report.candidate_total ? "이름 검색 후보 " + report.candidate_total + "건" : "확인된 출처 없음";
    text(ctx, summary_text, 51, 287, { size: 23, weight: 800, color: "#332C60", width: 496 });

    const highest = Math.max(...report.cards.map(({ count }) => count), 1);
    ctx.fillStyle = "#D8D3EA";
    for (let grid_y = 352; grid_y < height - 110; grid_y += 20) {
        for (let grid_x = 40; grid_x < 568; grid_x += 20) {
            ctx.beginPath();
            ctx.arc(grid_x, grid_y, 0.85, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    report.cards.forEach((card, index) => {
        draw_bubble(ctx, card, index, ...bubble_position(index, card.count, highest, report.cards.length));
    });
    const note_y = height - 70;
    text(ctx, "이 이미지에 담긴 범위", 34, note_y, { size: 16, weight: 800, color: "#3F3766" });
    const note = report.source_total
        ? "원의 크기는 각 주제의 출처 수를 나타내요. 언급 횟수는 아니에요."
        : report.candidate_total ? "동명이인이 포함될 수 있어요. 원문에서 동일 인물인지 확인해 주세요." : "이 검색에서 확인된 주제가 없어요.";
    text(ctx, note, 34, note_y + 25, { size: 16, color: "#4C466C", width: 532, max_lines: 2, step: 20 });
    text(ctx, "일부 주제만 담았어요. 전체 출처와 원문 링크는 CSV에서 확인해 주세요.", 34, height - 18, { size: 15, color: "#625C80" });

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG_EXPORT")), "image/png");
    });
}