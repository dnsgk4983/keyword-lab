# Keyword Lab

메리투어와 독립된 캐릭터·인물·브랜드 키워드 리서치 도구입니다.

## 실행

Node.js 22.13+가 필요합니다.

    npm install
    npm run dev

http://127.0.0.1:5187

대상 하나, 쉼표로 구분한 키워드 최대 6개를 검색합니다.
기본 자동 수집은 한국어 위키백과를 이용하고, 직접 검증해 등록한 공식 출처도 함께 보여줍니다. 검토해 등록한 본인 채널과 팬 자료도 유형을 구분해 표시합니다. 검색 영역의 Google·유튜브·네이버·X·디시인사이드·치지직·네이버 카페는 외부 검색 링크이며 자동 수집 결과가 아닙니다. X는 로그인 상태에 따라 검색이 제한될 수 있습니다.
Brave Search API를 쓸 수 있다면 .env.example을 .env로 복사하고 BRAVE_SEARCH_API_KEY를 입력하세요. 키는 서버에서만 사용합니다.
검색 후보 원문과 출처 표시가 먼저이며, AI 요약·Supabase·공개 배포는 아직 적용하지 않았습니다. 검색 기록은 현재 브라우저에만 저장합니다.

    npm test
    npm run build
    npm run preview

로컬 preview는 로컬 API를 포함합니다. GitHub Pages에서는 브라우저가 한국어 위키백과 공개 API에 직접 요청하고 등록된 출처를 함께 보여줍니다. Brave Search 키는 로컬 서버에서만 사용하며 브라우저 번들에 넣지 않습니다.

    npm run build:pages

GitHub Pages에는 소스가 아닌 dist의 내용을 게시합니다. 이 빌드의 기준 경로는 /keyword-lab/입니다.

