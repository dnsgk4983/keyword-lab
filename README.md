# Keyword Lab

키워드 검색과 주제 카드, 원문 확인, CSV·PNG 저장을 제공하는 공개 인물·캐릭터 리서치 도구입니다.

## 로컬에서 열기

Node.js 22.13 이상이 필요합니다.

    npm install
    npm run dev

http://127.0.0.1:5187

## 검색 범위

키워드는 쉼표로 최대 6개까지 입력할 수 있습니다. 생략하면 등록 자료의 주제 또는 위키미디어의 이름 후보를 보여줍니다. 동일 이름 후보는 같은 사람으로 단정하지 않습니다. 등록한 방송 링크는 공개 영상의 표본이며, 차트는 언급 빈도가 아니라 검색 결과의 고유 링크 수입니다.

기본 자동 검색은 위키미디어입니다. 유튜브·네이버·X·디시인사이드·치지직 등 직접 검색 버튼은 각 사이트로 이동하는 링크일 뿐, 해당 플랫폼 전체를 자동 수집하지 않습니다.

## 운영 검색 API 연결 (선택)

별도 Node 호스팅에서 시작 명령을 `npm run start:api`로 설정하세요. 서버 비밀 환경 변수에 `BRAVE_SEARCH_API_KEY`를 저장합니다. 서버의 `/healthz`가 정상 응답하면 GitHub 저장소 Actions의 **Variables**에 `VITE_RESEARCH_API_URL`을 공개 HTTPS API 주소(예: `https://your-service.example/api/research`)로 넣고 Pages 워크플로를 다시 실행합니다. 페이지가 GitHub Pages 기본 주소가 아니라면 서버의 `RESEARCH_ALLOWED_ORIGIN`도 맞춥니다.

검색 제공자 키는 서버에만 두며 `VITE_` 변수나 공개 저장소에 넣으면 안 됩니다. API가 없거나 연결되지 않으면 위키미디어와 등록 자료로 돌아갑니다. 검색 대상은 공개 웹에서 색인된 문서이며, 비공개·로그인 전용 게시물은 포함되지 않습니다.

    npm test
    npm run build:pages

GitHub Actions는 소스·소스맵을 제외한 `dist`만 게시합니다.
