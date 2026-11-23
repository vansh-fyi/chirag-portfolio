import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const referenceURL = 'http://127.0.0.1:4174/design/index.html';
const output = path.resolve('test-results/visual-reference');
const widths = [375, 640, 768, 1024, 1440];

async function settle(page: Page, url: string, capturePath: string) {
  await page.goto(url, { waitUntil: 'load' });
  const splash = page.locator('#splashLoader,[data-testid="splash"]');
  await expect(splash).toBeVisible();
  await expect
    .poll(async () => Number(await splash.locator('mask rect').getAttribute('width')))
    .toBeGreaterThan(0);
  await page.screenshot({ path: capturePath });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.work-card img'));
    for (const image of images) image.loading = 'eager';
    await Promise.all(images.map((image) => image.decode()));
  });
  // Let the original full typewriter/handwriting/exit/entrance play naturally.
  await expect(page.locator('#splashLoader,[data-testid="splash"]')).toBeHidden({
    timeout: 20_000,
  });
  await expect(page.locator('.work-card')).toHaveCount(6);
  await expect
    .poll(() =>
      page
        .locator('.work-card')
        .last()
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    )
    .toBe(1);
  await page.waitForTimeout(500);
}

async function metrics(page: Page, reference: boolean) {
  return page.evaluate((ref) => {
    const selectors = {
      header: 'header',
      about: '#about',
      title: '#about h1',
      work: '#work',
      blog: '#blog',
      contact: '#contact',
      card: '.work-card',
      image: '.work-card img',
      cardTitle: ref ? '.work-title' : '.work-card h3',
      cardExcerpt: ref ? '.work-desc' : '.work-card p',
      sectionTitle: '#work .section-title',
    };
    const result: Record<string, unknown> = {};
    for (const [key, selector] of Object.entries(selectors)) {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`Missing measured element ${selector}`);
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      result[key] = {
        x: rect.x,
        y: rect.y + scrollY,
        width: rect.width,
        height: rect.height,
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        color: style.color,
        fontFamily: style.fontFamily,
        text: el.textContent?.replace(/\s+/g, ' ').trim(),
      };
    }
    result.body = {
      background: getComputedStyle(document.body).backgroundColor,
      width: document.body.scrollWidth,
    };
    result.images = Array.from(
      document.querySelectorAll<HTMLImageElement>('.work-card img'),
      (image) => ({
        loaded: image.complete && image.naturalWidth > 0,
        width: image.naturalWidth,
        height: image.naturalHeight,
      }),
    );
    result.cards = Array.from(document.querySelectorAll('.work-card'), (card) => ({
      title: card
        .querySelector(ref ? '.work-title' : 'h3')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim(),
      excerpt: card
        .querySelector(ref ? '.work-desc' : 'p')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim(),
    }));
    result.fonts = Array.from(document.fonts, (face) => ({
      family: face.family,
      status: face.status,
    }));
    return result;
  }, reference);
}

test.describe('authoritative homepage reference', () => {
  for (const width of widths) {
    test(`reference and Next homepage at ${width}px`, async ({ browser }, testInfo) => {
      await mkdir(output, { recursive: true });
      const context = await browser.newContext({
        viewport: { width, height: 1000 },
        reducedMotion: 'no-preference',
      });
      const reference = await context.newPage();
      const app = await context.newPage();
      try {
        await Promise.all([
          settle(reference, referenceURL, path.join(output, `reference-splash-${width}.png`)),
          settle(app, 'http://localhost:3002/', path.join(output, `next-splash-${width}.png`)),
        ]);
        const [source, actual] = await Promise.all([metrics(reference, true), metrics(app, false)]);
        await reference.screenshot({
          path: path.join(output, `reference-${width}.png`),
          fullPage: true,
        });
        await app.screenshot({ path: path.join(output, `next-${width}.png`), fullPage: true });
        const report = {
          width,
          reference: source,
          next: actual,
          intentionalDifferences: [
            'Accessible keyboard/focus and skip behavior; source is mouse-only.',
            'Semantic headings and links replace prototype divs/query-string navigation.',
            'Source CDN font rendering and self-hosted font files can differ in rasterization.',
          ],
        };
        const reportPath = path.join(output, `metrics-${width}.json`);
        await writeFile(reportPath, JSON.stringify(report, null, 2));
        await testInfo.attach(`comparison-${width}`, {
          path: reportPath,
          contentType: 'application/json',
        });
        for (const side of [source, actual]) {
          expect(side.images).toEqual(
            expect.arrayContaining([expect.objectContaining({ loaded: true })]),
          );
          expect((side.images as { loaded: boolean }[]).every((image) => image.loaded)).toBe(true);
        }
        expect(actual.cards).toEqual(source.cards);
        expect((actual.body as { width: number }).width).toBeLessThanOrEqual(width);
        expect((actual.body as { background: string }).background).toBe(
          (source.body as { background: string }).background,
        );
        for (const key of ['title', 'cardTitle', 'cardExcerpt', 'sectionTitle']) {
          const ref = source[key] as { fontSize: string; lineHeight: string };
          const next = actual[key] as { fontSize: string; lineHeight: string };
          expect.soft(next.fontSize, `${key} font size`).toBe(ref.fontSize);
          expect.soft(next.lineHeight, `${key} line height`).toBe(ref.lineHeight);
        }
        for (const key of [
          'header',
          'about',
          'title',
          'work',
          'blog',
          'contact',
          'card',
          'image',
        ]) {
          const ref = source[key] as Record<string, number>;
          const next = actual[key] as Record<string, number>;
          for (const axis of ['x', 'y', 'width', 'height']) {
            expect
              .soft(Math.abs(next[axis] - ref[axis]), `${key}.${axis} delta`)
              .toBeLessThanOrEqual(3);
          }
        }
      } finally {
        await context.close();
      }
    });
  }
});

test('published Work and Blog render their own articles and serve uncached media', async ({
  page,
  request,
}) => {
  const work = await page.goto('/work/ors');
  expect(work?.status()).toBe(200);
  await expect(page.locator('article')).toContainText('How ORS Was Discovered');
  const cover = page.locator('article figure img').first();
  await expect(cover).toBeVisible();
  const src = await cover.getAttribute('src');
  expect(src).toMatch(/^\/api\/media\//);
  const image = await request.get(src!);
  expect(image.ok()).toBe(true);
  expect(image.headers()['cache-control']).toContain('no-store');
  expect((await page.goto('/blog/choice'))?.status()).toBe(200);
  await expect(page.locator('article')).toContainText('The Toughest Choice');
  expect((await page.goto('/work/choice'))?.status()).toBe(404);
});
