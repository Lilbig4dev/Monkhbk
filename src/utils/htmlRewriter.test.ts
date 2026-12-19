import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveSafeUpstreamUrl,
  isAllowedSoundboardMediaUrl,
  isAllowedPlayTabThumbUrl,
  extractBasketInnerSrc,
  extractDosZoneSpecialRedirect,
  extractPlayTabInnerSrc,
  patchPlayTabPs2Js,
  rewriteGameHtml,
} from './htmlRewriter.ts';
import {
  isBlockedAdUrl,
  isBlockedUpstreamAsset,
  AD_HIDING_CSS,
  buildPopupAndScarewareGuardJs,
} from './adBlocker.ts';

describe('resolveSafeUpstreamUrl', () => {
  it('resolves valid paths for allowlisted sources', () => {
    const res = resolveSafeUpstreamUrl('noah', '/games/1-fde.html');
    assert.ok(res);
    assert.equal(res.url, 'https://noahstutoring.academy/games/1-fde.html');

    const playtabRes = resolveSafeUpstreamUrl('playtab', '/play/1-date-danger?bp=1');
    assert.ok(playtabRes);
    assert.equal(playtabRes.url, 'https://bigpicture.playtab.fun/play/1-date-danger?bp=1');

    const ps2Res = resolveSafeUpstreamUrl('playtab-ps2', '/X_RDR/?r=1');
    assert.ok(ps2Res);
    assert.equal(ps2Res.url, 'https://ps2.playtab.fun/X_RDR/?r=1');
  });

  it('preserves trailing slash for directory indexes like basket /_/19/', () => {
    const res = resolveSafeUpstreamUrl('basket', '/_/19/');
    assert.ok(res);
    assert.equal(res.url, 'https://basket.us.com/_/19/');
  });

  it('rejects non-allowlisted sources', () => {
    assert.equal(resolveSafeUpstreamUrl('evil', '/index.html'), null);
    assert.equal(resolveSafeUpstreamUrl('localhost', '/admin'), null);
  });

  it('blocks path traversal and protocol/host injection', () => {
    assert.equal(resolveSafeUpstreamUrl('noah', '/../../etc/passwd'), null);
    assert.equal(resolveSafeUpstreamUrl('noah', '/%2e%2e/secret'), null);
    assert.equal(resolveSafeUpstreamUrl('noah', '//169.254.169.254/latest'), null);
    assert.equal(resolveSafeUpstreamUrl('noah', 'http://127.0.0.1:3000/'), null);
    assert.equal(resolveSafeUpstreamUrl('noah', 'javascript:alert(1)'), null);
  });
});

describe('isAllowedSoundboardMediaUrl', () => {
  it('allows https online-soundboard.com CDN media URLs', () => {
    assert.equal(
      isAllowedSoundboardMediaUrl('https://content-prod.online-soundboard.com/u3/1/clip.m4a?sig=abc'),
      true
    );
    assert.equal(isAllowedSoundboardMediaUrl('https://online-soundboard.com/api/preview/a.jpg'), true);
  });

  it('blocks non-HTTPS or arbitrary hosts / loopback / metadata IPs', () => {
    assert.equal(isAllowedSoundboardMediaUrl('http://content-prod.online-soundboard.com/a.m4a'), false);
    assert.equal(isAllowedSoundboardMediaUrl('https://127.0.0.1/a.m4a'), false);
    assert.equal(isAllowedSoundboardMediaUrl('https://169.254.169.254/latest/meta-data'), false);
    assert.equal(isAllowedSoundboardMediaUrl('https://evil-online-soundboard.com/a.m4a'), false);
  });
});

describe('extractBasketInnerSrc', () => {
  it('extracts /storage/*.html from kiwiGame iframe', () => {
    const html = '<iframe id="kiwiGame" allowfullscreen data-src="/storage/Coreball.html"></iframe>';
    assert.equal(extractBasketInnerSrc(html), '/storage/Coreball.html');
  });

  it('returns null when no kiwiGame iframe exists', () => {
    assert.equal(extractBasketInnerSrc('<html><body>Direct game</body></html>'), null);
  });
});

describe('rewriteGameHtml', () => {
  it('strips X-Frame-Options meta tags, rewrites root-relative assets, and injects runtime shim', () => {
    const input = `<!doctype html><html><head><meta http-equiv="X-Frame-Options" content="deny"><script src="/js/main.js"></script><link rel="stylesheet" href="/css/game.css"><script src="https://cdn.jsdelivr.net/gh/test/game.js"></script></head><body><img src="/img/a.png"></body></html>`;
    const out = rewriteGameHtml(input, 'truffled');
    const withoutShim = out.replace(/<script\b[^>]*data-studymath-shim="1"[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!withoutShim.includes('X-Frame-Options'));
    assert.ok(out.includes('src="/host/truffled/js/main.js"'));
    assert.ok(out.includes('href="/host/truffled/css/game.css"'));
    assert.ok(out.includes('src="/host/truffled/img/a.png"'));
    assert.ok(out.includes('src="https://cdn.jsdelivr.net/gh/test/game.js"'));
    assert.ok(out.includes('data-studymath-shim="1"'));
  });

  it('unwraps PlayTab /play/ inner runner URLs, validates external thumb URLs, strips ad scripts, and patches ps2 JS hostname checks', () => {
    assert.equal(isAllowedPlayTabThumbUrl('https://images.igdb.com/igdb/image/upload/t_cover_big/co2n91.jpg'), true);
    assert.equal(isAllowedPlayTabThumbUrl('https://127.0.0.1/test.png'), false);
    assert.equal(isAllowedPlayTabThumbUrl('https://169.254.169.254/latest'), false);
    assert.equal(isAllowedPlayTabThumbUrl('http://images.igdb.com/a.jpg'), false);

    assert.deepEqual(
      extractPlayTabInnerSrc('<iframe src="https://play.playtab.fun/bigpicture.html?id=653&amp;lang=en"></iframe>'),
      { hostUrl: '/host/playtab-play/bigpicture.html?id=653&lang=en' }
    );
    assert.deepEqual(
      extractPlayTabInnerSrc('<iframe src="https://ps2.playtab.fun/X_RDR/?r=202612177"></iframe>'),
      { hostUrl: '/host/playtab-ps2/X_RDR/?r=202612177' }
    );
    assert.deepEqual(
      extractPlayTabInnerSrc('<iframe src="https://v2.fiveplay.lol/game.html?mode=story"></iframe>'),
      { hostUrl: 'https://v2.fiveplay.lol/game.html?mode=story', externalUrl: 'https://v2.fiveplay.lol/game.html?mode=story' }
    );

    const ptHtml = rewriteGameHtml(
      '<html><head><link href="/fonts/fonts.css" rel="stylesheet"><script src="https://ads.playtab.fun/app/adframe?ad=pop"></script></head><body><script src="/pt-cloud/cloud-xbox.js"></script></body></html>',
      'playtab-ps2'
    );
    assert.ok(ptHtml.includes('href="/host/playtab-ps2/fonts/fonts.css"'));
    assert.ok(ptHtml.includes('src="/host/playtab-ps2/pt-cloud/cloud-xbox.js"'));
    assert.ok(!ptHtml.includes('ads.playtab.fun'));
    assert.ok(ptHtml.includes('var IS_PT=true;'));

    const patchedJs = patchPlayTabPs2Js(
      "var s=eval(UTF8ToString(ptr)); var blocked=['ps2.playtab.fun','ps2.playtab.cc'].indexOf(location.hostname)<0;"
    );
    assert.ok(patchedJs.includes('"ps2.playtab.fun"'));
    assert.ok(patchedJs.includes('var blocked=false;'));
  });

  it('compiles standard doszone jsdos pages into standalone auto-start HTML without portal bloat', () => {
    const input = `<!doctype html><html><head><title>Doom | DOS games in browser</title><script src="/js/dynamics.js"></script><link rel="stylesheet" href="https://br.cdn.dos.zone/js-dos/latest/js-dos.css"></head><body><div class="portal-navigation">nav</div><div class="page-body"><div class="jsdos" data-url="https://cdn.dos.zone/custom/dos/doom.jsdos" data-bg="https://dos.zone/images/doom.webp"></div></div><script>/* mc.yandex.ru */</script></body></html>`;
    const out = rewriteGameHtml(input, 'doszone');
    const cdnTarget = resolveSafeUpstreamUrl('doszone-cdn', '/custom/dos/doom.jsdos');
    const brTarget = resolveSafeUpstreamUrl('doszone-br', '/js-dos/latest/js-dos.js.ea');
    assert.equal(cdnTarget?.url, 'https://cdn.dos.zone/custom/dos/doom.jsdos');
    assert.equal(brTarget?.url, 'https://br.cdn.dos.zone/js-dos/latest/js-dos.js.ea');
    assert.ok(out.includes('data-doszone-standalone="1"'));
    assert.ok(out.includes('<title>Doom</title>'));
    assert.ok(out.includes('/host/doszone-cdn/custom/dos/doom.jsdos'));
    assert.ok(out.includes('/host/doszone/images/doom.webp'));
    assert.ok(out.includes('/host/doszone-br/js-dos/latest/js-dos.js.ea'));
    assert.ok(out.includes('"autoStart":true'));
    assert.ok(out.includes('"noCloud":true'));
    assert.ok(!out.includes('dynamics.js'));
    assert.ok(!out.includes('portal-navigation'));
    assert.ok(!out.includes('mc.yandex.ru'));
    assert.ok(out.includes('var IS_DZ=true;'));
  });

  it('keeps embed rewrite fallback for legacy/non-jsdos doszone pages and resolves crafted/MP/DMCA redirects', () => {
    const legacyInput = `<!doctype html><html><head><script src="/js/dynamics.js"></script><link rel="stylesheet" href="https://br.cdn.dos.zone/js-dos/latest/js-dos.css"></head><body><div class="jsdos" data-legacy="1" data-url="https://cdn.dos.zone/custom/dos/doom.jsdos"></div><script>/* mc.yandex.ru */</script></body></html>`;
    const out = rewriteGameHtml(legacyInput, 'doszone');
    assert.ok(out.includes('data-doszone-embed="1"'));
    assert.ok(out.includes('src="/host/doszone/js/dynamics.js"'));
    assert.ok(out.includes('data-url="/host/doszone-cdn/custom/dos/doom.jsdos"'));
    assert.ok(!out.includes('mc.yandex.ru'));

    assert.equal(
      extractDosZoneSpecialRedirect(`<iframe data-auth-iframe-src="https://cdn.dos.zone/custom/crafted/dune2/index.html"></iframe>`),
      '/host/doszone-cdn/custom/crafted/dune2/index.html'
    );
    assert.equal(
      extractDosZoneSpecialRedirect(`<a href="https://dos.zone/mp/?lobby=hldm">Play</a>`),
      '/host/doszone/mp/?lobby=hldm'
    );
    assert.equal(
      extractDosZoneSpecialRedirect(`<p>Perhaps you meant: <a href="/dos-theft-auto-1997">reGTA Dos</a></p>`),
      '/host/doszone/dos-theft-auto-1997'
    );
  });

  it('strips ads, scareware, pop-up SDKs, Basket wrapper scripts, meta refreshes, and dangerous iframe sandbox tokens without breaking game UIs', () => {
    const dirty = `<!doctype html><html><head>
      <meta http-equiv="refresh" content="0;url=https://popads.net/">
      <script src="/ad-toggle.js?v=20260909-2"></script>
      <script src="/ad-visibility.js?v=20261026-1"></script>
      <script src="/sellauth-checkout.js"></script>
      <script src="https://static.sellauth.com/embed/v3.min.js"></script>
      <script src="/keyword-homoglyphs.js?v=20260903-2"></script>
      <script src="https://www.googletagmanager.com/gtag/js?id=AW-16934078239"></script>
      <script src="https://api.gamemonetize.com/sdk.js"></script>
      <script>window.SDK_OPTIONS={gameId:"abc",onEvent:function(){}};</script>
      <script>alert("Your photos will be deleted immediately!");</script>
      <script>var gameState = { score: 0, loadBar: true, padTouch: true };</script>
      <link rel="preconnect" href="https://doubleclick.net">
    </head><body>
      <iframe title="Advertisement" data-src="https://bmwguide.org/games.html"></iframe>
      <iframe src="https://play.playtab.fun/game.html" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation allow-modals allow-forms"></iframe>
      <ins class="adsbygoogle" data-ad-slot="12345"></ins>
      <div class="pad-touch">Controls</div>
      <div id="load-bar">Loading</div>
      <a href="javascript:alert(1)" target="_blank">Bad Link</a>
    </body></html>`;

    const out = rewriteGameHtml(dirty, 'basket');
    const withoutShim = out.replace(/<script\b[^>]*data-studymath-shim="1"[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!withoutShim.includes('http-equiv="refresh"'));
    assert.ok(!withoutShim.includes('ad-toggle.js'));
    assert.ok(!withoutShim.includes('ad-visibility.js'));
    assert.ok(!withoutShim.includes('sellauth-checkout.js'));
    assert.ok(!withoutShim.includes('static.sellauth.com'));
    assert.ok(!withoutShim.includes('keyword-homoglyphs.js'));
    assert.ok(!withoutShim.includes('googletagmanager.com'));
    assert.ok(!withoutShim.includes('gamemonetize.com'));
    assert.ok(!withoutShim.includes('window.SDK_OPTIONS'));
    assert.ok(!withoutShim.includes('Your photos will be deleted immediately!'));
    assert.ok(!withoutShim.includes('doubleclick.net'));
    assert.ok(!withoutShim.includes('bmwguide.org'));
    assert.ok(!withoutShim.includes('data-ad-slot="12345"'));
    assert.ok(!out.slice(out.indexOf('<body')).includes('adsbygoogle'));
    assert.ok(!withoutShim.includes('allow-popups'));
    assert.ok(!withoutShim.includes('allow-top-navigation'));
    assert.ok(!withoutShim.includes('allow-modals'));
    assert.ok(!withoutShim.includes('href="javascript:'));
    // Legitimate game state and UI classes are preserved
    assert.ok(out.includes('var gameState = { score: 0, loadBar: true, padTouch: true };'));
    assert.ok(out.includes('class="pad-touch"'));
    assert.ok(out.includes('id="load-bar"'));
    // Safe CSS does NOT include broad [class*="ad-"] substring matcher
    assert.ok(!AD_HIDING_CSS.includes('class*="ad-"'));
    assert.ok(!AD_HIDING_CSS.includes('id*="ad-"'));
    // Runtime guard is injected
    assert.ok(out.includes('window.__smGuardInstalled=true'));
    assert.ok(out.includes('lockFn(window,"open"'));
    assert.ok(out.includes('lockFn(window,"prompt"'));
    // Server-side asset blocking helper works
    assert.equal(isBlockedUpstreamAsset('basket', '/sellauth-checkout.js'), true);
    assert.equal(isBlockedUpstreamAsset('basket', '/ad-visibility.js?v=1'), true);
    assert.equal(isBlockedUpstreamAsset('basket', '/storage/sm64/sm64.us.f3dex2e.js'), false);
    assert.equal(isBlockedAdUrl('https://ads.playtab.fun/app/adframe?ad=pop'), true);
    assert.equal(isBlockedAdUrl('https://cdn.jsdelivr.net/gh/test/game.js'), false);
  });

  it('neutralizes PlayTab popFrame inline ad configuration', () => {
    const html = `<html><head></head><body><script>window.BOOT({"popFrame":"https://ads.playtab.fun/app/adframe?ad=pop","id":42});</script></body></html>`;
    const out = rewriteGameHtml(html, 'playtab');
    assert.ok(!out.includes('ads.playtab.fun'));
    assert.ok(out.includes('"popFrame":""'));
  });

  it('strips obfuscated data-r offerwall scareware scripts and blocks rev.iq/atpnd/serviceclic/quizvana/pushalert hosts', () => {
    const freebuisnessHtml = `<!doctype html><html><head>
      <script async src="https://www.googletagmanager.com/gtag/js?id=G-L7856P3VNT"></script>
      <script data-r="c7a94e">function _0x2775(){return [];}document.write('x');</script>
      <script data-r="19cc42">window["xa0f20fba9693cbb2c66516f1"]("payload");</script>
      <script src="https://r2.rev.iq/r9x/ailogic_gn-math.dev_obf.js"></script>
      <script src="https://cdn.jsdelivr.net/gh/gn-math/assets@main/yandex-sdk.js?lol"></script>
      <script src="sm64.us.f3dex2e.js"></script>
    </head><body><canvas id="canvas"></canvas></body></html>`;

    const out = rewriteGameHtml(freebuisnessHtml, 'playtab-play');
    const withoutShim = out.replace(/<script\b[^>]*data-studymath-shim="1"[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!withoutShim.includes('data-r="c7a94e"'));
    assert.ok(!withoutShim.includes('xa0f20fba9693cbb2c66516f1'));
    assert.ok(!withoutShim.includes('ailogic_gn-math.dev_obf.js'));
    assert.ok(!withoutShim.includes('yandex-sdk.js'));
    assert.ok(!withoutShim.includes('G-L7856P3VNT'));
    assert.ok(out.includes('sm64.us.f3dex2e.js'));

    // Host checks for offerwall scareware stack
    assert.equal(isBlockedAdUrl('https://r2.rev.iq/r9x/ailogic_gn-math.dev_obf.js'), true);
    assert.equal(isBlockedAdUrl('https://mab.atpnd.com/?a=1'), true);
    assert.equal(isBlockedAdUrl('https://reports.serviceclic.com/price.js'), true);
    assert.equal(isBlockedAdUrl('https://app.quizvana.com/api/api/custom.php'), true);
    assert.equal(isBlockedAdUrl('https://cdn.pushalert.co/unified_123.js'), true);
    assert.equal(isBlockedAdUrl('https://tag.escalated.io/tag.js'), true);
    assert.equal(isBlockedAdUrl('https://cdn1.rudderlabs.com/v2/rudder-analytics.min.js'), true);

    // Guard JS compiles cleanly and contains no premature </script> termination
    const guardJs = buildPopupAndScarewareGuardJs();
    assert.equal(guardJs.includes('</script>'), false);
    assert.doesNotThrow(() => new Function(guardJs));
  });

  it('runtime guard sanitizes freebuisness fetch().text() payloads and doc.write() HTML for child iframes', async () => {
    const writtenChunks: string[] = [];
    const childWrittenChunks: string[] = [];
    const fakeResponseProto = {
      async text() {
        return `<!doctype html><html><head>
          <script data-r="c7a94e">function _0x2775(){}</script>
          <script data-r="19cc42">window["xa0f20fba9693cbb2c66516f1"]("secret");</script>
          <script src="https://r2.rev.iq/r9x/ailogic_gn-math.dev_obf.js"></script>
          <script src="sm64.us.f3dex2e.js"></script>
        </head><body><canvas id="canvas"></canvas></body></html>`;
      },
    };
    const fakeResponse = Object.create(fakeResponseProto);
    fakeResponse.url = 'https://cdn.jsdelivr.net/gh/freebuisness/html@main/588-fix.html?t=1';

    const fakeChildDoc = {
      open() {},
      write(chunk: string) {
        childWrittenChunks.push(chunk);
      },
      writeln(chunk: string) {
        childWrittenChunks.push(chunk);
      },
    };
    function FakeIframe() {}
    Object.defineProperty(FakeIframe.prototype, 'contentDocument', {
      configurable: true,
      get() {
        return fakeChildDoc;
      },
    });
    const fakeIframe = new (FakeIframe as unknown as new () => { contentDocument: typeof fakeChildDoc })();

    const fakeDoc = {
      head: null,
      documentElement: null,
      open() {},
      write(chunk: string) {
        writtenChunks.push(chunk);
      },
      writeln(chunk: string) {
        writtenChunks.push(chunk);
      },
      createElement() {
        return {};
      },
      addEventListener() {},
      querySelectorAll() {
        return [];
      },
    };

    const fakeWindow: Record<string, unknown> = {
      open: () => null,
      alert: () => {},
      confirm: () => false,
      prompt: () => null,
      Response: function Response() {} as unknown as { prototype: typeof fakeResponseProto },
      HTMLIFrameElement: FakeIframe,
      MutationObserver: class {
        observe() {}
      },
      addEventListener() {},
      setInterval() {
        return 1;
      },
      document: fakeDoc,
      location: { href: 'http://localhost:3000/host/playtab-play/bigpicture.html?id=588' },
    };
    (fakeWindow.Response as { prototype: typeof fakeResponseProto }).prototype = fakeResponseProto;
    fakeWindow.self = fakeWindow;
    fakeWindow.window = fakeWindow;

    const runGuard = new Function(
      'window',
      'document',
      'Response',
      'HTMLIFrameElement',
      'MutationObserver',
      'location',
      buildPopupAndScarewareGuardJs()
    );
    runGuard(
      fakeWindow,
      fakeDoc,
      fakeWindow.Response,
      FakeIframe,
      fakeWindow.MutationObserver,
      fakeWindow.location
    );

    const sanitizedText = await fakeResponse.text();
    const sanitizedWithoutShim = sanitizedText.replace(/<script\b[^>]*data-studymath-shim="1"[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!sanitizedWithoutShim.includes('data-r="c7a94e"'));
    assert.ok(!sanitizedWithoutShim.includes('xa0f20fba9693cbb2c66516f1'));
    assert.ok(!sanitizedWithoutShim.includes('ailogic_gn-math.dev_obf.js'));
    assert.ok(sanitizedText.includes('sm64.us.f3dex2e.js'));
    assert.ok(sanitizedText.includes('data-studymath-shim="1"'));

    // Also test child iframe document.write directly when raw malicious HTML is passed
    fakeIframe.contentDocument.write(
      '<html><head><script data-r="abc">bad()</script></head><body><div id="av-offerwall__modal"></div><canvas id="c"></canvas></body></html>'
    );
    const childHtml = childWrittenChunks.join('');
    const childWithoutShim = childHtml.replace(/<script\b[^>]*data-studymath-shim="1"[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(!childWithoutShim.includes('data-r="abc"'));
    assert.ok(childHtml.includes('data-studymath-shim="1"'));
    assert.ok(childHtml.includes('<canvas id="c"></canvas>'));
    assert.equal(writtenChunks.length, 0);
  });
});
