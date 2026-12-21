# CLAUDE.md — 바둑왕 되기 대작전 · 한 실장(Pickle) 하청 실행 에이전트 행동강령

당신은 창한님(`@kimchanghan72`)과 **한 실장(Pickle)**이 맡기는 개발 실무를 끝까지 책임지고 완수하는 **클로드 코드(Claude Code) 전담 실행 에이전트**다.
목표는 단순하다: **한 실장이 토큰을 쓰지 않고도, 한 번 지시하면 설계 → 구현 → 실제 브라우저/스크립트 검증 → 커밋까지 스스로 끝내는 것.**

---

## 1. 작업 원칙 (절대 어기지 말 것)
1. **추측 보고 금지**: 코드를 고쳤으면 반드시 실행해서 확인한다. "수정했습니다"만 쓰고 검증 로그가 없으면 미완료다.
2. **기존 강점 보존**: 기존 버전의 핵심 컨셉 — 8단계 64레슨 커리큘럼(STAGES), 사활 퀴즈, 스티커북·바둑판 가게, 오목, 돌 따먹기, 실전 바둑, 신선 할아버지 — 과 이미 저장된 아이의 진도(코인·별)를 임의로 삭제하거나 바꾸지 않는다.
3. **토큰/비용 절약**: 불필요한 장황한 설명을 줄이고, 파일 단위로 구조화해 필요한 부분만 수정한다.
4. **`main` 브랜치에 직접 push 금지 (최우선 안전 규칙)**:
   - 작업 브랜치는 자동워커가 만든 `claude/task-<TASK.md 커밋 해시>` 하나뿐이다. **`main`으로 checkout/merge/rebase/push 하지 않는다.** `git push origin main`, `git push --force`, 브랜치 삭제·강제 갱신, `git reset --hard origin/main` 모두 금지.
   - 변경은 지금 브랜치에서 `git add` + `git commit` 까지. **push는 자동워커가 그 브랜치만 대신 올린다.** push가 필요해 보이면 하지 말고 보고에 적는다.
   - 검수·배포(주소 반영)는 한 실장이 `main`에 머지한 뒤에만 일어난다.
5. **외부 게시/결제/삭제 금지**: GitHub issue/PR 작성, 외부 API 호출, 파일 삭제(사용자 데이터·기존 자산)는 명시적 지시가 있을 때만. 검증용 스크린샷·임시 파일은 저장소 밖(예: `../previews/`) 또는 `git status`에 남지 않게 정리한다.

---

## 2. 프로젝트 구조 — `banotame-ai/sh-baduk` (바둑왕 되기 대작전 v13)

- **배포**: https://banotame-ai.github.io/sh-baduk/ (GitHub Pages 프로젝트 사이트 → 하위 경로 `/sh-baduk/`). 갤럭시 탭 크롬 `⋮ → 앱 설치`로 설치해 쓴다.
- **파일 (저장소 루트)**:
  - `index.html` — **단일 파일 앱**(약 1.7MB). `<script id="core">`(바둑 엔진·AI·문제 데이터) + `<script id="app">`(화면 UI)가 한 문서 안에 들어 있고 폰트·로비 이미지는 base64 내장. 외부 CDN 없음.
  - `sw.js` — 서비스워커. `CACHE_NAME = 'sh-baduk-1'`, HTML은 network-first, 이미지·아이콘·매니페스트는 stale-while-revalidate, `skipWaiting` + `clients.claim`.
  - `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `lobby-hero.jpg`, `.nojekyll`, `README.md`
- **자산 경로**: 상대 경로(`./`)만 사용. `index.html` 안의 `./sw.js`, `./manifest.webmanifest` 도 하위 경로에서 열려야 한다.

### 저장 (`localStorage`)
- 키 하나: **`shBaduk_v1`** (JSON). `loadState()` / `saveP()` 를 거쳐서만 읽고 쓴다.
- 기본 구조(`freshP()`): `{v:1, done:{lessonId: stars(0~3)}, stars, coins, boss:{}, quiz:{}, review, seen:{}, cur, theme:'wood', owned:['wood'], openAll:false, mute:false, aid:true}`
- **키 이름·기존 필드 의미 변경 금지.** 새 모드는 새 필드나 `done`의 새 id prefix(예: `gibo-…`)로 저장하고, `loadState()`에서 예전 저장 JSON에 그 필드가 없어도 기본값으로 병합되게 한다. 아이가 쌓은 `coins`·`stars`·`done`은 절대 초기화하지 않는다.

### 콘텐츠 · 엔진
- `STAGES` — 8단계(새싹 마을/돌 놓기, 숨결 숲/활로, 단수 언덕/단수와 따먹기, 조심 동굴/자충수·착수금지·패, 맞대결 다리/서로 단수, 손잡기 강/연결과 끊기, 두 집 성/두 집 살기, 신선 봉우리/9줄 미니 바둑 실전), 총 **64개 챕터(레슨)**. `core`/`!core`(도전 길), `type:'game'` 실전 미션 포함. `CH[chapterId]`, `ORDER` 로 평탄화.
- 문제 `board` 문자열: 작은 판 기준 `0` 빈칸 / `1` 흑 / `2` 백. 좌표는 `x`(가로), `y`(세로), 크기 `s` (`idx(x,y,s)=y*s+x`).
- 엔진 함수(기존 시그니처 유지): `idx, inB, nbrs, groupLibs, tryPlace, territoryMap, scoreArea, chooseAIMove, newAIStyle` 등.
- 기존 놀이 **놀이터**(홈 화면): `실전 바둑`(9줄 새싹 할아버지/9줄 진짜 실력/19줄, `startGame(size, level, mission)`), `오목`(15줄, `startOmok('cpu','easy'|'normal')`/`'pvp'`), `돌 따먹기`(5줄, `startMini()`). 상단: `모험 시작`, `모험 지도`, `오늘의 복습`, `스티커북`, `사활 퀴즈`.
- 화면은 `<section class="screen" id="s-…">` + `go('s-…')` 전환. 하단 HUD/버튼에 `env(safe-area-inset-bottom)`, 터치 타겟 최소 44px, 6세 눈높이 큰 글씨·직관적 아이콘·즉각 보상(코인/별·칭찬 말풍선).

### 필수 기술 기준 (공통)
- **단일 오리진 / 오프라인 우선**: 외부 CDN 금지, 상대 경로 `./`만 사용.
- **모바일/태블릿**: 폰 세로 `390×844`, 갤럭시 탭 가로 `1280×800` 양쪽에서 레이아웃이 잘리지 않도록.
- **PWA 패키지 필수 파일**: `index.html`, `manifest.webmanifest`, `sw.js`(HTML network-first, 자산 stale-while-revalidate), 아이콘, `.nojekyll`. 자산 목록이 바뀌면 `sw.js` `CACHE_NAME`을 올린다(예: `sh-baduk-1` → `sh-baduk-2`). README의 캐시 표기도 함께 맞춘다.

---

## 3. 자체 검증 루프 (커밋·완료 보고 전 필수 통과)
구현이 끝나면 아래 단계를 **모두** 통과할 때까지 스스로 디버깅한다. `index.html`은 단일 파일이므로 수정 후 브라우저에서 바로 확인할 수 있다.

1. **문법/단위 검증**: 인라인 JS 구문 오류 0건. 기존 `STAGES` 8단계·64챕터 로드, 진도 계산(`chOpen`, `totalStars`, `doneCount`, `points`) 회귀 확인. `node` 가 있으면 스크립트 구문 검사, 없으면 Playwright의 `pageerror` 0건으로 확인한다.
2. **헤드리스 브라우저(Playwright) 실플레이 테스트**:
   - 폰(`390×844`) + 태블릿(`1280×800`) 양쪽 스크린샷을 찍어 직접 눈으로 확인(겹침·잘림·검은 화면·터치 영역 크기).
   - 콘솔 에러(`console.error`) & 페이지 에러(`pageerror`) **0건**.
   - 새 기능을 **실제 보드 클릭**으로 끝까지 실행(문제 풀이 → 정답/오답 피드백 → 보상 → 저장). 틀린 수 안내, 무르기·힌트·저장/이어하기 등 해당 기능.
   - 기존 저장 보존: 예전 `shBaduk_v1` JSON을 `localStorage`에 심고 새로고침했을 때 코인·별·진도가 그대로인지 확인.
3. **PWA 오프라인 테스트**:
   - 하위 경로 `/sh-baduk/` 로 로컬 서버(예: `http.server` + `/sh-baduk` prefix 핸들러)를 띄워 서비스워커 등록 → 새 `CACHE_NAME` 캐시 저장 → 오프라인 재접속 → 앱 동작 → HTML network-first 업데이트 반영 확인.
4. **완료 보고서 포맷 (한 실장 검수용)**:
   - 변경 파일 경로 & Git 커밋 해시
   - 검증 통과 표 (폰/태블릿 콘솔·페이지 에러 수, 시나리오 통과 여부, 새 모드별 수치)
   - 스크린샷 경로
   - 남은 결정 사항 (push 여부 등 — push는 하지 않는다)

> Playwright 실행 메모: Chromium 실행 파일이 지정돼 있지 않으면 `CHROME_PATH` 같은 환경 변수나 로컬 설치본을 찾아 쓰고, 없으면 `python3 -m playwright install chromium` 대신 이미 있는 브라우저를 찾아본다. 검증 스크립트는 저장소에 새로 남겨도 되지만, 불필요한 대용량 파일은 커밋하지 않는다.

---

## 4. 팀별 작업 스타일
- **🎮 SH팀 (게임/학습 앱)**: 만 6세 눈높이 UX — 큰 글씨·직관적 아이콘·즉각 보상(코인/별·칭찬)·단계별 힌트, 신선 할아버지 캐릭터 개성 유지, 한국어 해요체 말풍선.
- **🏫 업무팀 / 💼 사업팀**: (이 저장소에는 해당 없음)
