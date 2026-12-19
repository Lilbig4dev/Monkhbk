import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractHtmlTitle,
  prepareEmbeddedHtml,
  sanitizeOptionalBaseUrl,
  formatBytes,
} from './customHtmlRunner.ts';

test('extractHtmlTitle reads <title> tag or cleans fallback filename', () => {
  assert.equal(
    extractHtmlTitle('<html><head><title>  Slope   Game  </title></head></html>', 'slope.html'),
    'Slope Game'
  );
  assert.equal(extractHtmlTitle('<div>No title</div>', 'my_cool-game.html'), 'my cool game');
});

test('sanitizeOptionalBaseUrl allows https/http and blocks javascript scheme', () => {
  assert.equal(sanitizeOptionalBaseUrl('').ok, true);
  assert.equal(sanitizeOptionalBaseUrl('https://cdn.example.com/game/').ok, true);
  assert.equal(sanitizeOptionalBaseUrl('javascript:alert(1)').ok, false);
});

test('prepareEmbeddedHtml unwraps Module/CDATA, fixes // URLs, strips frame blockers, and adds runtime shim', () => {
  const xmlWrapped = `<Module><ModulePrefs title="Test"/><Content type="html"><![CDATA[
    <html>
      <head>
        <meta http-equiv="X-Frame-Options" content="DENY">
        <script src="//cdn.example.com/phaser.min.js"></script>
      </head>
      <body><canvas id="game"></canvas></body>
    </html>
  ]]></Content></Module>`;

  const prepared = prepareEmbeddedHtml(xmlWrapped, { baseUrl: 'https://assets.example.com/v1/' });
  const preparedWithoutShim = prepared.replace(/<script\b[^>]*data-studymath-html-runner="1"[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.ok(!prepared.includes('<Module>'));
  assert.ok(!preparedWithoutShim.includes('X-Frame-Options'));
  assert.ok(prepared.includes('https://cdn.example.com/phaser.min.js'));
  assert.ok(prepared.includes('<base href="https://assets.example.com/v1/">'));
  assert.ok(prepared.includes('data-studymath-html-runner="1"'));
  assert.ok(prepared.includes('maeExportApis_'));
});

test('prepareEmbeddedHtml wraps fragment HTML snippets into full valid document', () => {
  const snippet = '<canvas id="c"></canvas><script>console.log(1)</script>';
  const prepared = prepareEmbeddedHtml(snippet);
  assert.ok(prepared.startsWith('<!doctype html><html><head>'));
  assert.ok(prepared.includes(snippet));
});

test('formatBytes formats byte sizes concisely', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.00 MB');
});

test('prepareEmbeddedHtml strips ads, scareware, meta refresh, and injects popup guard', () => {
  const dirty = `<!doctype html><html><head>
    <meta http-equiv="refresh" content="0;url=https://clickadu.com/">
    <script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>
    <script>alert("Virus detected on your device!");</script>
  </head><body>
    <iframe src="https://bmwguide.org/ad.html"></iframe>
    <canvas id="game"></canvas>
    <script>console.log("game-ready");</script>
  </body></html>`;

  const prepared = prepareEmbeddedHtml(dirty);
  assert.ok(!prepared.includes('http-equiv="refresh"'));
  assert.ok(!prepared.includes('googlesyndication.com'));
  assert.ok(!prepared.includes('Virus detected on your device!'));
  assert.ok(!prepared.includes('bmwguide.org'));
  assert.ok(prepared.includes('window.__smGuardInstalled=true'));
  assert.ok(prepared.includes('console.log("game-ready")'));
});
