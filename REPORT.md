# REPORT — TASK 002 서비스워커 오프라인 완전 강화 (sh-baduk-6)

## 1. 요약
- `sw.js`만 다시 짰습니다. 항목별 프리캐시(`Promise.allSettled`, `cache.addAll` 없음), `./index.html` 프리캐시 제외(6항목), `unredirect()` 래핑, 모든 `caches.match`에 `ignoreSearch:true`, HTML 3초 타임아웃 폴백, 캐시가 텅 비었을 때 보여 줄 종이빛 HTML 안내 카드를 넣었습니다.
- `CACHE_NAME`을 `sh-baduk-5`에서 `sh-baduk-6`으로 올렸고 README 캐시 표기도 고쳤습니다. `index.html`·매니페스트·이미지·아이콘·`CLAUDE.md`·`TASK-001-done.md`는 그대로입니다(`git diff --stat`에 `sw.js`·`README.md`만 나옴).
- TASK 1~7번을 모두 완료했습니다. Playwright 실측(S1·S2·3초 타임아웃·S3a·S3b·경로 회귀·기능 회귀·5→6 업그레이드)도 모두 통과했고, 콘솔·페이지 에러는 0건입니다.

## 2. 요청 대응표
| TASK.md 항목 | 결과 | 상태 |
|---|---|---|
| 1. `cache.addAll` 제거, 항목별 프리캐시 | `fetch(new Request(url,{cache:'reload'}))` → `ok`일 때만 `unredirect` 후 `cache.put`. `Promise.allSettled`로 하나씩 격리. 성공 0개일 때만 throw, 그 외에는 `skipWaiting`. `activate`에서 옛 캐시 삭제 + `clients.claim` | 완료 |
| 2. redirected 래핑 + `./index.html` 제외 | `PRECACHE` 6항목(`./` 포함, `./index.html` 없음). `unredirect()`를 ① 프리캐시 ② 네트워크 HTML/자산 응답 ③ 캐시 폴백 ④ 캐시 hit에 모두 적용. 폴백 순서: request → `./index.html` → `./` → `offlinePage()` | 완료 |
| 3. `ignoreSearch:true` 통일 | `caches.match(` 호출 5곳 모두 `MATCH_OPTS = {ignoreSearch:true}` 사용 | 완료 |
| 4. 3초 타임아웃 | `HTML_TIMEOUT_MS = 3000`, `AbortController` + `setTimeout`. 성공·실패 모두 `clearTimeout`, 실패하면 `abort()` 후 캐시 폴백. 온라인에서는 network-first 유지 | 완료 |
| 5. 밝은 HTML 안내 카드 | `text/html; charset=utf-8`, `Cache-Control: no-store`, status 200. 종이빛 그라디언트(`#F5ECD7`→`#EBDCBB`), 먹색 `#2A2320`, 옥색 버튼 `#2F9E8F`, 주홍 팁 `#C8452E`, 이모지 🌥️🎋⚫⚪. 「오프라인 상태예요」와 `🔄 다시 시도`(`onclick="location.reload()"`, 높이 66px). 외부 요청 0건, `text/plain` 0건 | 완료 |
| 6. `sh-baduk-6` + README | `CACHE_NAME='sh-baduk-6'`, README `sh-baduk-3` → `sh-baduk-6`. 업그레이드 실측: `["sh-baduk-5"]` → `["sh-baduk-6"]` | 완료 |
| 7. 유지 사항 | 게임 코드 무변경(`index.html` diff 0). 자산 SWR 유지, SW 등록 코드 그대로, `shBaduk_v1` 보존 확인 | 완료 |

### 결정과 이유
- 오프라인 카드는 **status 200**으로 응답합니다. 503이면 일부 브라우저가 콘솔에 리소스 오류를 남길 수 있어서, TASK가 권장한 200을 골랐습니다.
- 카드 문구에 신선 할아버지 한 줄(「바둑판을 닦으며 기다릴게요!」)과 와이파이 확인 팁을 넣어 6세 눈높이에 맞췄습니다.
- 내비게이션 요청은 브라우저가 redirect 모드를 `manual`로 보내기 때문에 `redirected:true`가 생기지 않습니다. 그래서 redirected 래핑은 범위 안 `/sh-baduk/r/` → 301 → `/sh-baduk/`를 `fetch()`로 불러 검증했습니다(`redirect:'follow'`가 되는 경로).

## 3. 검증 표
명령: `node --check sw.js` / 테스트 서버 `python server.py <repo> 8765`(하위 경로 `/sh-baduk/`, `/sh-baduk` 301, HTML 지연·마커·특정 파일 실패 모드) / `python test_sw.py` / `python upg_test.py` (Playwright Chromium 161, 시나리오마다 새 컨텍스트, `context.set_offline(True)`)

| 항목 | 결과 |
|---|---|
| 정적 검사 | `node --check` OK. `cache.addAll` 0건. `caches.match(` 5곳 모두 ignoreSearch. `HTML_TIMEOUT_MS = 3000`. `Cache-Control`·`no-store`·`다시 시도`·`location.reload()` 있음. `PRECACHE` 6개. `index.html` diff 0 |
| 설치 직후 (폰·1024·1280) | SW `active`/`activated`, `controller` 있음, 캐시 키 `["sh-baduk-6"]`, 항목 6개, 전 항목 `redirected=false` |
| S1 오프라인 루트 (3개 뷰포트) | 200 `text/html; charset=utf-8`, `#btnStart` 보임, 이미지 2/2 로드. 오프라인 `fetch('./lobby-hero.jpg')` 200 image/jpeg, `./icon-192.png?v=9` 200(자산 ignoreSearch). 에러 0 |
| S2 오프라인 `?test=1` (3개 뷰포트) | 200 `text/html`, 로비 정상 |
| 프리캐시 일부 실패 | `icon-512.png`가 500을 줘도 설치·활성화 성공, 나머지 5항목 캐시됨 |
| 3초 타임아웃 | HTML을 6초 지연시켰을 때 **3120~3136ms**(3회 측정)에 캐시 HTML로 화면 표시, 200 |
| network-first 갱신 | 지연을 풀고 마커를 넣자 다음 방문에서 `MARKER:T002-FRESH`가 페이지와 캐시 양쪽에 반영됨(122ms) |
| redirected 래핑 | `fetch('./r/')`(301을 따라감) → 200, 응답 `redirected=false`, 캐시 항목도 `redirected=false`. 캐시 전 항목 redirected 0건 |
| S3a | 캐시에 `./`만 남겨도 오프라인 200 + 로비. `./index.html`만 남겨도 오프라인 200 + 로비 |
| S3b (3개 뷰포트) | 200, `text/html; charset=utf-8`, `Cache-Control: no-store`, h1 「오프라인 상태예요」, 버튼 「🔄 다시 시도」(220×66, 가로 가운데, `onclick=location.reload()`), 스크롤 없음, 에러 0. 요청은 문서 URL 자신(`/sh-baduk/`)뿐이고 외부 요청 0건. 온라인으로 돌린 뒤 버튼을 누르면 앱이 열림 |
| 경로 회귀 | `/sh-baduk` → 301 → `/sh-baduk/` 200 로비, `/sh-baduk/index.html` 200 로비(SW 제어 전후 모두) |
| 기능 회귀 | `STAGES` 8개, `ORDER` 64개. 엔진·진도 함수 13개 모두 존재 |
| 저장 보존 | 옛 `shBaduk_v1`(coins 777, done 2개=별 5, mute true)을 심고 새로고침 → coins 777, totalStars 5, doneCount 2, points 5, 저장 JSON 그대로 |
| 오프라인 레슨 | 오프라인에서 `모험 시작` → 단계 이야기 모달 → `출발!` → `s-lesson` 화면과 바둑판 표시, coins 777 유지 |
| 5→6 업그레이드 | 옛 `sw.js`(sh-baduk-5) 설치 → 새 `sw.js`로 `update()` → 캐시 키 `["sh-baduk-6"]`(5 삭제), 항목 6개, 에러 0 |
| console.error / pageerror | 모든 시나리오 **0건** |

## 4. 변경 파일 · 커밋
- 수정: `sw.js`(전면 재작성), `README.md`(캐시 표기 한 줄)
- 생성: `REPORT.md`, `PROPOSALS.md`
- 커밋: `aa8bf98 TASK 002: 서비스워커 오프라인 완전 강화 (sh-baduk-6)`, 그 뒤 보고서 커밋 1개(`TASK 002: REPORT·PROPOSALS 작성`)

## 5. 스크린샷 (저장소 밖, 커밋 안 함)
`D:\pickle-junior\previews\sh-baduk-task002\`
- `phone|tab1024|tab1280-S1-offline-home.png` — 오프라인 로비. 히어로·신선 할아버지·버튼 정상
- `phone|tab1024|tab1280-S3b-offline-card.png` — 종이빛 안내 카드. 가운데 정렬, 잘림 없음
- `phone-offline-lesson.png` — 오프라인 레슨(1단계 귀·변·중앙) 정상
- 테스트 스크립트와 원본 결과: `server.py`, `test_sw.py`, `upg_test.py`, `results.json`

## 6. 미확인·한계
- 실기기(갤럭시 탭 크롬·삼성 인터넷)와 라이브 GitHub Pages에서는 확인하지 못했습니다. 로컬 Chromium 헤드리스로만 실측했습니다.
- GitHub Pages가 실제로 내비게이션에 redirected 응답을 주는 경로가 있는지는 확인하지 못했습니다. 래핑 자체는 in-scope 301 fetch로 검증했습니다.
- 3초 타임아웃은 서버 지연 모드로만 쟀습니다. CDP 네트워크 스로틀링이나 실제 느린 와이파이에서는 재지 않았습니다.

## 7. 한 실장이 할 일
- 브랜치 `claude/task-b890ade` push(자동워커)와 검수, 그리고 `main` 머지. 머지 후 라이브에서 S3b 카드와 `sh-baduk-6` 교체를 한 번 확인해 주세요.
