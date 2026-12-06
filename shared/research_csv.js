export function keyword_counts(groups = []) {
    return groups.map(({ keyword, items = [] }) => ({
        keyword,
        count: new Set(items.map(({ url }) => url).filter(Boolean)).size,
    }));
}

function csv_cell(value) {
    const plain = String(value ?? "").replace(/\0/g, "");
    const safe = /^[\s\uFEFF]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(plain) ? "'" + plain : plain;
    return '"' + safe.replace(/"/g, '""') + '"';
}

export function research_csv(target, groups = [], name_candidates = []) {
    const rows = [["검색어", "관련 키워드", "결과 유형", "출처", "제목", "요약", "링크"]];
    for (const { keyword, items = [] } of groups) {
        for (const { label, title, description, url } of items) {
            rows.push([target, keyword, "키워드 결과", label, title, description, url]);
        }
    }
    for (const { label, title, description, url } of name_candidates) {
        rows.push([target, "", "이름 검색 결과", label, title, description, url]);
    }
    return "\uFEFF" + rows.map((row) => row.map(csv_cell).join(",")).join("\r\n") + "\r\n";
}