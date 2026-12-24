# 바둑왕 되기 대작전 · 신선 할아버지의 바둑 여행

6세 아이와 함께하는 바둑 학습 앱 (v13) — GitHub Pages PWA 배포판.

- 주소: https://banotame-ai.github.io/sh-baduk/
- 설치: 갤럭시 탭 크롬에서 주소 열기 → ⋮ → 앱 설치(홈 화면에 추가)

## 놀이
- 8단계 64레슨 모험 · 오늘의 복습 · 스티커북/바둑판 가게 · 사활 퀴즈
- 놀이터: 실전 바둑(9줄 새싹 할아버지/진짜 실력, **1P vs CPU 초급·중급·고급**, **2P 번갈아 두기**, 19줄) · **기보 따라두기**(4개) · 오목 · 돌 따먹기

## 파일
- `index.html` — 단일 HTML 앱 (폰트·로비 이미지 내장)
- `manifest.webmanifest` — PWA 매니페스트 (상대 경로 `./`)
- `sw.js` — 서비스워커 (HTML network-first, 자산 stale-while-revalidate, 캐시 `sh-baduk-6`, 항목별 프리캐시·3초 타임아웃·오프라인 안내 카드)
- `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `lobby-hero.jpg`

## 업데이트 방법
새 `index.html`을 올리면 앱을 켤 때(온라인) 자동으로 최신 버전이 반영됩니다. 자산 목록이 바뀌면 `sw.js`의 `CACHE_NAME`을 올려 주세요.
