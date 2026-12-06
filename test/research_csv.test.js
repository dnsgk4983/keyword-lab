import assert from "node:assert/strict";
import test from "node:test";
import { keyword_counts, research_csv } from "../shared/research_csv.js";

test("keyword counts use unique source links per keyword", () => {
    assert.deepEqual(keyword_counts([
        { keyword: "생일", items: [{ url: "x" }, { url: "x" }, { url: "y" }, {}] },
        { keyword: "취미" },
    ]), [{ keyword: "생일", count: 2 }, { keyword: "취미", count: 0 }]);
});

test("CSV protects formula cells, preserves Korean, escapes quotes, and includes name results", () => {
    const csv = research_csv("황운하", [{
        keyword: "  =1+1",
        items: [{ label: "위키", title: '제목 "인용"', description: "첫 줄\n둘째 줄", url: "https://example.com" }],
    }], [{ title: "＠함수", label: "뉴스" }]);
    assert.equal(csv.at(0), "\uFEFF");
    assert.ok(csv.includes('"황운하","\'  =1+1","키워드 결과","위키","제목 ""인용""","첫 줄\n둘째 줄","https://example.com"\r\n'));
    assert.ok(csv.includes('"황운하","","이름 검색 결과","뉴스","\'＠함수","",""\r\n'));
});