import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { preview } from 'vite';

const capture = process.argv.includes('--screenshots');
const initial = process.argv.includes('--overview-only');
const browserErrors = [];
const sceneAssetRequests = new Set();
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const address = server.httpServer.address();
const url = `http://127.0.0.1:${address.port}/?diagnostics`;
let browser;

const zoomIs = (zoom, expected) => Math.abs(zoom - expected) < .003;
const state = (page) => page.evaluate(() => window.terasDiagnostics());
const reset = async (page) => {
  await page.locator('#reset').click();
  await page.waitForFunction(() => {
    const { zoom, x, y } = window.terasDiagnostics();
    return Math.abs(zoom - 1) < .002 && Math.abs(x) < .002 && Math.abs(y) < .002;
  });
};
const start = async (page) => {
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (request.resourceType() === 'image' || /\.(?:png|jpe?g|webp|avif|hdr|exr|ktx2?|glb|gltf)$/i.test(path)) {
      sceneAssetRequests.add(request.url());
    }
  });
  await page.goto(url);
  await page.waitForFunction(() => window.terasDiagnostics?.().frames.length > 0);
  await page.locator('h1').waitFor();
  await page.evaluate(() => document.fonts.ready);
};
const screenshot = async (page, name) => {
  if (!capture && !initial) return;
  await page.evaluate(() => document.activeElement.blur());
  await page.screenshot({ path: `screenshots/${name}.png` });
};
const settleZoom = (page, zoom) => page.waitForFunction(
  (goal) => Math.abs(window.terasDiagnostics().zoom - goal) < .002, zoom,
);
const assertLighting = async (page, preset) => {
  assert.equal((await state(page)).preset, preset);
  assert.equal(await page.locator('#viewport').getAttribute('data-lighting'), preset);
  for (const option of ['day', 'dusk']) {
    assert.equal(await page.locator(`#${option}`).getAttribute('aria-pressed'), String(option === preset));
  }
};

async function profilePan(page, { x, y }) {
  const before = await state(page);
  const lastFrame = before.frames.at(-1).timestamp;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 150, y + 55, { steps: 24 });
  await page.mouse.up();
  await page.waitForFunction((startX) => Math.abs(window.terasDiagnostics().x - startX) > .4, before.x);
  await page.waitForTimeout(460);
  const frames = (await state(page)).frames.filter((frame) => frame.timestamp > lastFrame).slice(1);
  assert(frames.length >= 10, 'Collect a sustained sample while panning');
  assert(frames.every(({ frameMs }) => frameMs > 0 && frameMs < 250), 'Camera frames should stay responsive');
  const percentile = (key, p) => {
    const samples = frames.map((frame) => frame[key]).sort((a, b) => a - b);
    return +samples[Math.min(samples.length - 1, Math.floor(samples.length * p))].toFixed(1);
  };
  return {
    zoom: +before.zoom.toFixed(2), samples: frames.length,
    medianFrameMs: percentile('frameMs', .5), p95FrameMs: percentile('frameMs', .95),
    medianCpuMs: percentile('cpuMs', .5), calls: frames[0].calls, triangles: frames[0].triangles,
  };
}

try {
  const args = ['--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];
  browser = await chromium.launch({ channel: process.env.TERAS_BROWSER ?? 'chrome', args });
  if (capture || initial) await mkdir('screenshots', { recursive: true });

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await start(desktop);
  await assertLighting(desktop, 'dusk');
  await screenshot(desktop, 'overview');
  const gpu = await desktop.locator('canvas').evaluate((canvas) => {
    const context = canvas.getContext('webgl2');
    const extension = context.getExtension('WEBGL_debug_renderer_info');
    return extension ? context.getParameter(extension.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER);
  });

  if (initial) {
    await desktop.locator('#cutaway').click();
    await desktop.waitForTimeout(260);
    await screenshot(desktop, 'cutaway');
    console.log({ gpu, overview: (await state(desktop)).frames[0], browserErrors });
  } else {
    const viewport = await desktop.locator('#scene').boundingBox();
    const mid = { x: viewport.x + viewport.width / 2, y: viewport.y + viewport.height / 2 };
    const overview = await profilePan(desktop, mid);
    await reset(desktop);
    await desktop.locator('#zoom-in').click();
    await settleZoom(desktop, 1.28);
    await desktop.locator('#zoom-out').click();
    await settleZoom(desktop, 1);
    await desktop.locator('#zoom-out').click();
    await settleZoom(desktop, 1 / 1.28);
    await desktop.locator('#zoom-out').click();
    await settleZoom(desktop, .76);
    assert(await desktop.locator('#zoom-out').isDisabled());
    await reset(desktop);
    for (let i = 0; i < 6; i++) await desktop.locator('#zoom-in').click();
    await settleZoom(desktop, 3.65);
    assert(await desktop.locator('#zoom-in').isDisabled());
    await reset(desktop);

    await desktop.mouse.move(mid.x - 15, mid.y - 10);
    await desktop.mouse.wheel(0, -135);
    await desktop.waitForFunction(() => window.terasDiagnostics().zoom > 1.24);
    await desktop.mouse.down();
    await desktop.mouse.move(mid.x + 95, mid.y + 45, { steps: 9 });
    await desktop.mouse.up();
    await desktop.waitForFunction(() => Math.abs(window.terasDiagnostics().x) > .75);
    await reset(desktop);

    for (const id of ['zoom-in', 'zoom-out', 'cutaway', 'dusk', 'day', 'scene']) {
      await desktop.keyboard.press('Shift+Tab');
      assert.equal(await desktop.evaluate(() => document.activeElement.id), id);
    }
    assert(await desktop.locator('#scene').evaluate((node) => node.matches(':focus-visible')));
    await desktop.keyboard.press('ArrowRight');
    await desktop.waitForFunction(() => window.terasDiagnostics().x > .55);
    await desktop.keyboard.press('Equal');
    await settleZoom(desktop, 1.24);
    await desktop.keyboard.press('Home');
    await settleZoom(desktop, 1);
    await desktop.keyboard.press('r');
    await desktop.waitForFunction(() => window.terasDiagnostics().cutaway);
    assert.equal(await desktop.locator('#cutaway').getAttribute('aria-pressed'), 'true');
    await desktop.keyboard.press('Tab');
    assert.equal(await desktop.evaluate(() => document.activeElement.id), 'day');
    assert(await desktop.locator('#day').evaluate((node) => node.matches(':focus-visible')));
    await desktop.keyboard.press('Enter');
    await assertLighting(desktop, 'day');
    await desktop.keyboard.press('Tab');
    assert.equal(await desktop.evaluate(() => document.activeElement.id), 'dusk');
    await desktop.keyboard.press('Space');
    await assertLighting(desktop, 'dusk');
    await desktop.keyboard.press('Tab');
    assert.equal(await desktop.evaluate(() => document.activeElement.id), 'cutaway');
    await desktop.keyboard.press('Space');
    assert.equal(await desktop.locator('#cutaway').getAttribute('aria-pressed'), 'false');

    await desktop.locator('#cutaway').click();
    await desktop.waitForFunction(() => window.terasDiagnostics().cutaway);
    await screenshot(desktop, 'cutaway');
    await desktop.locator('#cutaway').click();
    await desktop.waitForFunction(() => !window.terasDiagnostics().cutaway);

    await desktop.mouse.move(mid.x + 150, mid.y - 35);
    await desktop.mouse.wheel(0, -235);
    await settleZoom(desktop, Math.exp(.00165 * 235));
    await screenshot(desktop, 'terrace-detail');
    const terrace = await profilePan(desktop, mid);
    await reset(desktop);
    await desktop.locator('#cutaway').click();
    await desktop.mouse.move(mid.x - 125, mid.y - 100);
    await desktop.mouse.wheel(0, -385);
    await desktop.mouse.wheel(0, -105);
    await settleZoom(desktop, Math.exp(.44 + .00165 * 105));
    await screenshot(desktop, 'interior-detail');
    const interior = await profilePan(desktop, mid);
    const beforeLighting = await state(desktop);
    for (const preset of ['day', 'dusk']) {
      const lastFrame = (await state(desktop)).frames.at(-1).timestamp;
      await desktop.locator(`#${preset}`).click();
      await desktop.waitForFunction((time) => window.terasDiagnostics().frames.at(-1).timestamp > time, lastFrame);
      await assertLighting(desktop, preset);
      const after = await state(desktop);
      assert(after.cutaway);
      for (const key of ['x', 'y', 'zoom']) assert(Math.abs(after[key] - beforeLighting[key]) < .002);
    }

    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true,
      hasTouch: true, reducedMotion: 'reduce',
    });
    await start(mobile);
    await assertLighting(mobile, 'dusk');
    await screenshot(mobile, 'mobile');
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    const tools = await mobile.locator('.tools button').all();
    for (const tool of tools) {
      const box = await tool.boundingBox();
      assert(box.width >= 44 && box.height >= 44);
    }

    await mobile.locator('#zoom-in').tap();
    await settleZoom(mobile, 1.28);
    await mobile.locator('#zoom-out').tap();
    await settleZoom(mobile, 1);
    await mobile.locator('#cutaway').tap();
    assert((await state(mobile)).cutaway);
    await mobile.locator('#day').tap();
    await assertLighting(mobile, 'day');
    await mobile.locator('#dusk').tap();
    await assertLighting(mobile, 'dusk');
    assert((await state(mobile)).cutaway);
    const drawing = await mobile.locator('#scene').boundingBox();
    const cx = Math.round(drawing.x + drawing.width / 2);
    const cy = Math.round(drawing.y + drawing.height / 2);
    const session = await mobile.context().newCDPSession(mobile);
    const touch = (type, points) => session.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
    await touch('touchStart', [[cx - 25, cy], [cx + 25, cy]]);
    await touch('touchMove', [[cx - 50, cy], [cx + 50, cy]]);
    await touch('touchEnd', []);
    await mobile.waitForFunction(() => window.terasDiagnostics().zoom > 1.65);
    await touch('touchStart', [[cx, cy]]);
    await touch('touchMove', [[cx + 42, cy + 14]]);
    await touch('touchEnd', []);
    await mobile.waitForFunction(() => Math.abs(window.terasDiagnostics().x) > .50);
    await mobile.locator('#reset').tap();
    await settleZoom(mobile, 1);
    assert(zoomIs((await state(mobile)).zoom, 1));
    const mobileBuffer = (await state(mobile)).drawingBuffer;
    await mobile.setViewportSize({ width: 320, height: 640 });
    assert(await mobile.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    assert((await mobile.locator('.tools').boundingBox()).width <= 320);

    const noGraphics = await browser.newPage();
    await noGraphics.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return type === 'webgl2' ? null : getContext.apply(this, [type, ...rest]);
      };
    });
    await noGraphics.goto(url);
    await noGraphics.getByText('The 3D viewer could not start.', { exact: false }).waitFor();
    assert(await noGraphics.locator('#zoom-in').isDisabled());
    assert(await noGraphics.locator('#day').isDisabled());
    assert(await noGraphics.locator('#dusk').isDisabled());

    assert.deepEqual(browserErrors, []);
    console.log('Chrome QA passed. Day and Dusk preserve camera and cutaway. All controls, zoom limits, mouse, keyboard, emulated touch and WebGL fallback worked without console errors.');
    console.log(JSON.stringify({
      browser: browser.version(), gpu,
      sceneAssetRequests: [...sceneAssetRequests],
      desktop: {
        width: 1440, height: 1000, overview, terrace, interior,
      },
      mobile: { cssWidth: 390, cssHeight: 844, drawingBuffer: mobileBuffer },
    }, null, 2));
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await new Promise((resolve) => server.httpServer.close(resolve));
  }
}
