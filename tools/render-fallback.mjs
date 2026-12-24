/**
 * Renders the illustrated (no-WebGL) views from the same model, engine and lighting the 3D app uses.
 * Each view is a picture plus a map saying which region owns each pixel, so the app can colour any set of
 * regions afterwards and only ever colours what is really visible from that side.
 *
 *   npm run dev            (in one terminal)
 *   npm run render:views   (in another; needs Google Chrome)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const OUT = new URL('../public/assets/views/', import.meta.url);
const SIZE = 900;

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${BASE}/#/explorer`);
await page.waitForFunction(() => window.__lab?.getState().report, null, { timeout: 180_000 });
await page.evaluate(() => window.__lab.getState().engine.preloadSection());
await page.waitForFunction(() => window.__lab.getState().section.status === 'ready', null, { timeout: 180_000 });
await page.addStyleTag({
  content: 'html,body,main{background:transparent!important} body *{visibility:hidden!important} canvas{visibility:visible!important} nextjs-portal{display:none!important}',
});

const ids = await page.evaluate(() => window.__lab.getState().engine.getRegions().map((r) => r.id).sort());
const left = ids.filter((id) => !/_(rh|right)_/.test(id));
const right = ids.filter((id) => !/_(lh|left)_/.test(id));
/** What the see-through views name individually: everything hidden under the outer surface. */
const inner = ids.filter((id) => (id.startsWith('sub_') ? true : /insula|cingulate/.test(id)));

const toPose = ([x, y, z]) => ({ azimuth: (Math.atan2(x, z) * 180) / Math.PI, elevation: (Math.asin(y / Math.hypot(x, y, z)) * 180) / Math.PI });
const DIRECTIONS = { default: [-0.85, 0.35, -0.6], left: [-1, 0, 0], right: [1, 0, 0], front: [0, 0, -1], back: [0, 0, 1], top: [0, 1, 0.001], bottom: [0, -1, -0.001] };

const surface = { shadeInside: false };
const ghost = { shadeInside: false, cortexOpacity: 0.15 };
const views = [
  ...Object.entries(DIRECTIONS).map(([name, d]) => ({ name, kind: 'surface', pose: toPose(d), state: surface })),
  ...['default', 'left', 'right', 'front', 'back', 'top'].map((n) => ({ name: `inside-${n}`, kind: 'internal', pose: toPose(DIRECTIONS[n]), state: ghost })),
  // One hemisphere taken away, so the face it hides can be seen.
  { name: 'medial-left', kind: 'medial', pose: toPose(DIRECTIONS.right), state: { ...surface, isolatedIds: left } },
  { name: 'medial-right', kind: 'medial', pose: toPose(DIRECTIONS.left), state: { ...surface, isolatedIds: right } },
  ...['sagittal', 'coronal', 'axial'].map((axis) => ({
    name: `section-${axis}`, kind: 'section', state: { clip: { axis, position: 0.5, flip: false } },
    pose: toPose(DIRECTIONS[{ sagittal: 'right', coronal: 'front', axial: 'top' }[axis]]),
  })),
];

async function shoot(view, state) {
  await page.evaluate(([state, pose]) => {
    const { engine, view } = window.__lab.getState();
    engine.setState({ ...view, ...state });
    engine.setPose(pose);
  }, [state, view.pose]);
  // Volumes and framing settle over a few frames; the framing is set last so nothing overrides it.
  await page.waitForTimeout(1200);
  await page.evaluate((pose) => {
    const { engine } = window.__lab.getState();
    engine.setFraming(0, 0, 1);
    engine.setPose(pose);
    window.__flatten?.();
  }, view.pose);
  await page.waitForTimeout(500);
  return `data:image/png;base64,${(await page.screenshot({ omitBackground: true })).toString('base64')}`;
}

const bases = new Map();
for (const view of views) bases.set(view.name, await shoot(view, view.state));
console.log(`${bases.size} pictures rendered`);

// Second pass: every region in its own flat colour, no light, no tone mapping.
await page.evaluate((ids) => {
  const { engine } = window.__lab.getState();
  engine.renderer.toneMapping = 0;
  engine.scene.environment = null;
  engine.scene.traverse((o) => o.isLight && (o.intensity = 0));
  window.__flatten = () => {
    for (const [id, region] of engine.regions) {
      const n = ids.indexOf(id) + 1;
      const hex = ((n % 6) * 51 << 16) | ((Math.floor(n / 6) % 6) * 51 << 8) | (Math.floor(n / 36) * 51);
      const material = region.mesh.material;
      material.color.setHex(0);
      material.emissive.setHex(hex);
      material.emissiveIntensity = 1;
      material.toneMapped = false;
      material.needsUpdate = true;
    }
    engine.invalidate();
  };
}, ids);

const maps = new Map();
for (const view of views) {
  if (view.kind === 'section') continue;
  const whole = await shoot(view, { ...view.state, cortexOpacity: 1 });
  // In see-through views the hidden structures win wherever they are; elsewhere the surface in front does.
  const deep = view.kind === 'internal' ? await shoot(view, { ...view.state, cortexOpacity: 1, isolatedIds: inner }) : null;
  maps.set(view.name, [whole, deep]);
}
console.log(`${maps.size} region maps rendered`);

mkdirSync(OUT, { recursive: true });
const manifest = { size: SIZE, ids, views: {} };
const worker = await browser.newPage();
for (const view of views) {
  const result = await worker.evaluate(async ({ base, layers, size, count }) => {
    const read = async (url) => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const canvas = new OffscreenCanvas(size, size);
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return { canvas, data: context.getImageData(0, 0, size, size).data };
    };
    const url = async (canvas, options) => {
      const blob = await canvas.convertToBlob(options);
      return await new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result.split(',')[1]); r.readAsDataURL(blob); });
    };
    const picture = await read(base);
    const out = { picture: await url(picture.canvas, { type: 'image/webp', quality: 0.86 }) };
    if (!layers) return out;
    const index = new Uint8Array(size * size);
    const soft = new Uint8Array(size * size);
    for (const layer of layers) {
      if (!layer) continue;
      const { data } = await read(layer);
      for (let i = 0; i < size * size; i++) {
        if (data[i * 4 + 3] < 250) continue;
        const channel = [0, 1, 2].map((c) => data[i * 4 + c]);
        // Anti-aliased edges are a mix of two colours and match neither; they are filled from a neighbour below.
        if (channel.some((v) => Math.abs(v - Math.round(v / 51) * 51) > 2)) { soft[i] = 1; continue; }
        const n = Math.round(channel[0] / 51) + 6 * Math.round(channel[1] / 51) + 36 * Math.round(channel[2] / 51);
        if (n > 0 && n <= count) index[i] = n;
      }
    }
    for (let i = 0; i < size * size; i++) {
      if (soft[i] && !index[i]) index[i] = index[i - 1] || index[i + 1] || index[i - size] || index[i + size] || 0;
    }
    const canvas = new OffscreenCanvas(size, size);
    const context = canvas.getContext('2d');
    const image = context.createImageData(size, size);
    const sums = {};
    for (let i = 0; i < size * size; i++) {
      const n = index[i];
      image.data.set([n, n, n, 255], i * 4);
      if (!n) continue;
      const s = (sums[n] ??= [0, 0, 0]);
      s[0]++; s[1] += i % size; s[2] += Math.floor(i / size);
    }
    context.putImageData(image, 0, 0);
    out.map = await url(canvas, { type: 'image/png' });
    out.sums = sums;
    return out;
  }, { base: bases.get(view.name), layers: maps.get(view.name), size: SIZE, count: ids.length });

  writeFileSync(new URL(`${view.name}.webp`, OUT), Buffer.from(result.picture, 'base64'));
  const entry = { kind: view.kind, pose: { azimuth: +view.pose.azimuth.toFixed(2), elevation: +view.pose.elevation.toFixed(2) } };
  if (result.map) {
    writeFileSync(new URL(`${view.name}.ids.png`, OUT), Buffer.from(result.map, 'base64'));
    // Region index → [pixels, centre x, centre y] as fractions of the picture.
    entry.regions = Object.fromEntries(Object.entries(result.sums).map(([n, [count, x, y]]) => [n, [count, +(x / count / SIZE).toFixed(3), +(y / count / SIZE).toFixed(3)]]));
  }
  manifest.views[view.name] = entry;
}
writeFileSync(new URL('views.json', OUT), JSON.stringify(manifest));
await browser.close();
console.log(`Wrote ${views.length} views to public/assets/views/`);
