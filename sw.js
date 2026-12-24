/* 바둑왕 되기 대작전 — Service Worker (sh-baduk-6)
   - 화면(HTML)은 network-first + 3초 타임아웃: 인터넷이 되면 항상 최신 index.html을 받고,
     3초 안에 안 오거나 실패하면 캐시된 화면으로 연다.
   - 이미지·아이콘·매니페스트는 stale-while-revalidate: 캐시로 바로 보여 주고 뒤에서 최신으로 바꿔 둔다.
   - 프리캐시는 항목별로 따로 받는다(한 파일이 실패해도 나머지는 담긴다).
   - 캐시 조회는 모두 ignoreSearch(?test=1 같은 쿼리가 붙어도 열린다).
   - redirected 응답은 깨끗한 Response로 다시 감싸서 저장·응답한다.
   - 캐시가 완전히 비어 있고 오프라인이면 종이빛 안내 카드(HTML)를 보여 준다.
   - 버전을 올리면 activate에서 옛 캐시를 지운다. 설치 즉시 skipWaiting + clients.claim. */
'use strict';

const CACHE_NAME = 'sh-baduk-6';
const HTML_TIMEOUT_MS = 3000;
const MATCH_OPTS = { ignoreSearch: true };
const PRECACHE = [
  './',
  './manifest.webmanifest',
  './lobby-hero.jpg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

/* redirected 응답을 깨끗한 Response로 다시 감싼다(내비게이션 거부 방지). */
function unredirect(response) {
  if (!response || !response.redirected) return Promise.resolve(response);
  return response.blob().then((body) => new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  }));
}

function isCacheable(response) {
  return !!response && response.ok && (response.type === 'basic' || response.type === 'default');
}

function putClean(request, response) {
  // response는 이미 clean(redirected=false)이어야 한다.
  return caches.open(CACHE_NAME)
    .then((cache) => cache.put(request, response))
    .catch(() => {});
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.allSettled(
      PRECACHE.map((url) =>
        fetch(new Request(url, { cache: 'reload' }))
          .then((response) => {
            if (!response || !response.ok) throw new Error('precache ' + url + ' ' + (response && response.status));
            return unredirect(response);
          })
          .then((clean) => cache.put(url, clean))
      )
    )).then((results) => {
      const okCount = results.filter((r) => r.status === 'fulfilled').length;
      if (okCount === 0) throw new Error('precache: all items failed');
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isHTMLRequest(request, url) {
  if (request.mode === 'navigate') return true;
  if (request.destination === 'document') return true;
  const path = url.pathname;
  return path.endsWith('/') || path.endsWith('/index.html') || path.endsWith('.html');
}

/* 캐시가 완전히 비었을 때 보여 줄 종이빛 안내 카드 (외부 요청 0건, 인라인 CSS·이모지만). */
function offlinePage() {
  const html = '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<meta name="theme-color" content="#F5ECD7"><title>오프라인 상태예요 · 바둑왕 되기 대작전</title>' +
    '<style>' +
    '*{box-sizing:border-box}html,body{margin:0;height:100%}' +
    'body{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;' +
    'padding:24px 20px calc(24px + env(safe-area-inset-bottom));' +
    'background:linear-gradient(180deg,#F5ECD7 0%,#EBDCBB 100%);color:#2A2320;' +
    'font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;' +
    '-webkit-text-size-adjust:100%}' +
    '.card{width:100%;max-width:520px;text-align:center;background:#FFF9EC;border:3px solid #2A2320;' +
    'border-radius:28px;padding:36px 28px 32px;box-shadow:0 8px 0 #2A2320,0 18px 40px rgba(42,35,32,.18)}' +
    '.art{font-size:84px;line-height:1.1;margin:0 0 8px}' +
    '.stones{font-size:34px;letter-spacing:10px;margin:0 0 14px}' +
    'h1{font-size:32px;margin:0 0 12px;font-weight:800;color:#2A2320}' +
    'p{font-size:21px;line-height:1.55;margin:0 0 26px;color:#4A3F38;word-break:keep-all}' +
    'button{display:inline-flex;align-items:center;justify-content:center;gap:8px;' +
    'min-width:220px;min-height:60px;padding:14px 32px;border:3px solid #2A2320;border-radius:999px;' +
    'background:#2F9E8F;color:#fff;font-size:24px;font-weight:800;font-family:inherit;cursor:pointer;' +
    'box-shadow:0 5px 0 #2A2320;touch-action:manipulation}' +
    'button:active{transform:translateY(4px);box-shadow:0 1px 0 #2A2320}' +
    '.tip{margin:22px 0 0;font-size:17px;color:#C8452E;font-weight:700;word-break:keep-all}' +
    '@media (max-height:520px){.card{padding:20px}.art{font-size:56px}.stones{display:none}p{margin-bottom:16px}}' +
    '</style></head><body>' +
    '<main class="card" role="main">' +
    '<div class="art" aria-hidden="true">🌥️🎋</div>' +
    '<div class="stones" aria-hidden="true">⚫⚪⚫</div>' +
    '<h1>오프라인 상태예요</h1>' +
    '<p>인터넷에 연결한 뒤 다시 시도해 주세요.<br>신선 할아버지가 바둑판을 닦으며 기다릴게요!</p>' +
    '<button type="button" onclick="location.reload()">🔄 다시 시도</button>' +
    '<div class="tip">와이파이가 켜져 있는지 확인해 보세요</div>' +
    '</main></body></html>';
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

/* HTML 캐시 폴백: request → ./index.html → ./ → 안내 카드 */
function htmlFromCache(request) {
  return caches.match(request, MATCH_OPTS)
    .then((hit) => hit || caches.match('./index.html', MATCH_OPTS))
    .then((hit) => hit || caches.match('./', MATCH_OPTS))
    .then((hit) => (hit ? unredirect(hit) : offlinePage()))
    .catch(() => offlinePage());
}

function htmlNetworkFirst(request) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HTML_TIMEOUT_MS);
  return fetch(request, { cache: 'no-store', signal: controller.signal })
    .then((response) => {
      clearTimeout(timer);
      return unredirect(response);
    })
    .then((clean) => {
      if (isCacheable(clean)) putClean(request, clean.clone());
      return clean;
    })
    .catch(() => {
      clearTimeout(timer);
      controller.abort();
      return htmlFromCache(request);
    });
}

function assetStaleWhileRevalidate(request) {
  return caches.match(request, MATCH_OPTS).then((cached) => {
    const network = fetch(request)
      .then((response) => unredirect(response))
      .then((clean) => {
        if (isCacheable(clean)) putClean(request, clean.clone());
        return clean;
      })
      .catch(() => null);
    if (cached) return unredirect(cached);
    return network.then((response) => response || caches.match(request, MATCH_OPTS)
      .then((hit) => (hit ? unredirect(hit) : new Response('', { status: 504, statusText: 'Offline' }))));
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (isHTMLRequest(request, url)) {
    event.respondWith(htmlNetworkFirst(request));
    return;
  }
  event.respondWith(assetStaleWhileRevalidate(request));
});
