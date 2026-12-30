import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';

// Runs against scripts/local-backend.mjs: the real migrations and access rules, in memory.
const unique = (name: string) => `${name} ${randomUUID().slice(0, 8)}`;
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const body = (page: Page) => page.getByRole('textbox', { name: 'Article body' });
const status = (page: Page) => page.getByRole('banner').getByRole('status');
const photo = (width = 1200, height = 800) =>
  sharp({ create: { width, height, channels: 3, background: '#7a5c3e' } })
    .jpeg()
    .toBuffer();
async function signIn(page: Page, email = 'writer@example.test', password = 'local-writer') {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
async function newPiece(page: Page, title: string, text: string) {
  await page.goto('/admin/content/new');
  await page.getByLabel('Title', { exact: true }).fill(title);
  await body(page).click();
  await page.keyboard.type(text);
  await expect(status(page)).toHaveText('Draft · Saved');
  await expect(page).toHaveURL(/\/admin\/content\/[0-9a-f-]+\/edit$/);
}
async function publish(page: Page) {
  await page.getByRole('button', { name: 'Publish', exact: true }).click();
  await page.getByRole('button', { name: 'Publish now' }).click();
  await expect(status(page)).toHaveText('Live');
}
async function menu(page: Page, item: string) {
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
  await expect(page).toHaveURL(/\/admin$/);
});

test('an ordinary account cannot enter the studio', async ({ browser, baseURL }) => {
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await signIn(visitor, 'reader@example.test', 'local-reader');
  await expect(visitor.getByRole('alert').first()).toContainText('Administrator access required');
  await visitor.goto('/admin/content');
  await expect(visitor).toHaveURL(/\/admin\/login/);
});

test('write, publish, edit privately, publish the edits, then take it down', async ({
  page,
  browser,
  baseURL,
}) => {
  const title = unique('First piece');
  await newPiece(page, title, 'The original opening line.');
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  const url = `/work/${slug(title)}`;
  expect((await visitor.goto(url))?.status()).toBe(404);
  await publish(page);
  expect((await visitor.goto(url))?.status()).toBe(200);
  await expect(visitor.locator('article')).toContainText('The original opening line.');

  await body(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' A private second thought.');
  await expect(status(page)).toHaveText('Edits saved, not live yet');
  await visitor.reload();
  await expect(visitor.locator('article')).not.toContainText('private second thought');
  await page.reload();
  await expect(body(page)).toContainText('A private second thought.');
  await expect(status(page)).toHaveText('Edits saved, not live yet');

  await page.getByRole('button', { name: 'Publish changes' }).click();
  await expect(status(page)).toHaveText('Live');
  await visitor.reload();
  await expect(visitor.locator('article')).toContainText('A private second thought.');

  await body(page).click();
  await page.keyboard.type('Oops. ');
  await expect(status(page)).toHaveText('Edits saved, not live yet');
  await menu(page, 'Discard unpublished edits');
  await page.getByRole('button', { name: 'Discard edits' }).click();
  await expect(status(page)).toHaveText('Live');
  await expect(body(page)).not.toContainText('Oops.');

  await menu(page, 'Take off the site');
  await expect(status(page)).toHaveText('Draft · Saved');
  expect((await visitor.reload())?.status()).toBe(404);
});

test('saves a piece with no title or a Hindi title, and two with the same title', async ({
  page,
}) => {
  await page.goto('/admin/content/new');
  await body(page).click();
  await page.keyboard.type('Words before a title.');
  await expect(status(page)).toHaveText('Draft · Saved');
  await page.reload();
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('');
  await page.getByLabel('Title', { exact: true }).fill('सबसे कठिन फैसला');
  await expect(status(page)).toHaveText('Draft · Saved');
  await publish(page);

  const title = unique('Twin');
  await newPiece(page, title, 'One.');
  await newPiece(page, title, 'Two.');
});

test('leaving straight after typing keeps the words, and Back is not a conflict', async ({
  page,
}) => {
  const title = unique('Quick exit');
  await newPiece(page, title, 'Start.');
  await body(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' Typed just before leaving.');
  await page.getByRole('link', { name: 'Back to your writing' }).click();
  await expect(page.getByRole('heading', { name: 'Your writing' })).toBeVisible();
  await page.waitForTimeout(500);
  await page.goBack();
  await expect(body(page)).toContainText('Typed just before leaving.');
  await body(page).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' And more.');
  await expect(status(page)).toHaveText('Draft · Saved');
});

test('every kind of formatting can be saved', async ({ page }) => {
  await newPiece(page, unique('Formats'), 'A heading');
  await page.getByLabel('Text style').selectOption('2');
  await expect(status(page)).toHaveText('Saving soon…');
  await expect(status(page)).toHaveText('Draft · Saved');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Link', exact: true }).click();
  await page.getByLabel('Link to').fill('example.com');
  await page.getByRole('button', { name: 'Add link' }).click();
  for (const block of ['Pull quote', 'Callout', 'Script table', 'Divider', 'Numbered list']) {
    await page.keyboard.press('ControlOrMeta+End');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await page.getByRole('option', { name: new RegExp(`^${block}`) }).click();
    await expect(status(page)).toHaveText('Draft · Saved');
  }
  await page.getByRole('button', { name: 'Footnote' }).click();
  await page.getByLabel('Note', { exact: true }).fill('A source.');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(status(page)).toHaveText('Draft · Saved');
  await page.reload();
  await expect(body(page).locator('h2')).toHaveText('A heading');
  await expect(body(page).locator('a')).toHaveAttribute('href', 'https://example.com');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('dialog').getByRole('region', { name: 'Notes' })).toContainText(
    'A source.',
  );
});

test('the slash menu adds blocks from the keyboard', async ({ page }) => {
  await newPiece(page, unique('Blocks'), 'Intro.');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/script c');
  // A space ends the search, so the menu closes and the text stays as typed.
  await expect(page.getByRole('listbox', { name: 'Add a block' })).toBeHidden();
  for (let i = 0; i < 9; i++) await page.keyboard.press('Backspace');
  await page.keyboard.type('/cue');
  await expect(page.getByRole('option', { name: /Script cue/ })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(body(page).getByLabel('Dialogue')).toBeVisible();
  await expect(body(page)).not.toContainText('/cue');
  await body(page).getByLabel('Dialogue').fill('Two teaspoons of sugar.');
  await expect(status(page)).toHaveText('Draft · Saved');
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('dialog').locator('article')).toContainText(
    'Two teaspoons of sugar.',
  );
});

test('a large phone photo becomes the cover and shows on the public page', async ({
  page,
  browser,
  baseURL,
}) => {
  const title = unique('Photo piece');
  await newPiece(page, title, 'With a cover.');
  const noise = Buffer.alloc(4200 * 3000 * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 7919 + (i >> 5) * 104729) % 251;
  const large = await sharp(noise, { raw: { width: 4200, height: 3000, channels: 3 } })
    .jpeg({ quality: 95 })
    .toBuffer();
  expect(large.length).toBeGreaterThan(4 * 1024 * 1024);
  await page.getByRole('button', { name: 'Add a cover' }).click();
  await page
    .getByLabel('Upload images')
    .setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: large });
  await expect(page.getByLabel('Cover caption')).toBeVisible({ timeout: 30_000 });
  await expect(status(page)).toHaveText('Draft · Saved');
  await publish(page);
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await visitor.goto(`/work/${slug(title)}`);
  const image = visitor.locator('article figure img');
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(2400);
});

test('pasting from Google Docs keeps the words and never blocks saving', async ({ page }) => {
  await newPiece(page, unique('Paste'), 'Before. ');
  await body(page).evaluate((element) => {
    const data = new DataTransfer();
    data.setData(
      'text/html',
      '<b style="font-weight:normal" id="docs-internal-guid-1"><p><span>From Docs, </span><strong>boldly</strong>.</p><p><img src="https://example.test/a.png"></p></b>',
    );
    data.setData('text/plain', 'From Docs, boldly.');
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));
  });
  await expect(body(page)).toContainText('From Docs, boldly.');
  await expect(body(page).locator('strong')).toHaveText('boldly');
  await expect(page.getByText('pictures have to be added separately')).toBeVisible();
  await expect(status(page)).toHaveText('Draft · Saved');
});

test('pasting a picture uploads it into the text', async ({ page }) => {
  await newPiece(page, unique('Picture'), 'Before.');
  const bytes = [...(await photo(300, 200))];
  await body(page).evaluate((element, bytes) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], 'pasted.jpg', { type: 'image/jpeg' }));
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));
  }, bytes);
  await expect(body(page).locator('figure img')).toBeVisible();
  await expect(status(page)).toHaveText('Draft · Saved');
});

test('imports a text file, and explains what to do with a PDF', async ({ page }) => {
  await page.goto('/admin/content/new');
  const input = page.getByLabel('Import a document');
  await expect(input).toBeEnabled();
  await input.setInputFiles({
    name: 'story.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF'),
  });
  await expect(page.getByText(/Open this file in Google Docs/)).toBeVisible();
  const name = unique('Old story');
  await input.setInputFiles({
    name: `${name}.txt`,
    mimeType: 'text/plain',
    buffer: Buffer.from('First <paragraph>.\nSame paragraph.\n\nSecond — with a dash.'),
  });
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue(name);
  await expect(body(page).locator('p')).toHaveCount(2);
  await expect(body(page)).toContainText('First <paragraph>.');
  await expect(status(page)).toHaveText('Draft · Saved');
});

test('tags are created while writing and earlier versions can be restored', async ({ page }) => {
  await newPiece(page, unique('Tagged'), 'Version one.');
  await page.getByRole('button', { name: 'Details' }).click();
  const tag = unique('crime');
  await page.getByLabel('Tags').fill(tag);
  await page.keyboard.press('Enter');
  await expect(page.getByText(`#${tag}`).first()).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await publish(page);
  await body(page).click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Version two.');
  await expect(status(page)).toHaveText('Edits saved, not live yet');
  await page.getByRole('button', { name: 'Publish changes' }).click();
  await expect(status(page)).toHaveText('Live');
  await menu(page, 'Earlier versions');
  await page
    .getByRole('button', { name: /Was live/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Restore this version' }).click();
  await expect(body(page)).toHaveText('Version one.');
  await expect(status(page)).toHaveText('Edits saved, not live yet');
});

test('a change in another tab pauses saving and offers a copy', async ({ page, context }) => {
  await newPiece(page, unique('Two tabs'), 'Shared start.');
  const other = await context.newPage();
  await other.goto(page.url());
  await body(other).click();
  await other.keyboard.type('Other tab. ');
  await expect(status(other)).toHaveText('Draft · Saved');
  await body(page).click();
  await page.keyboard.type('My tab. ');
  await expect(status(page)).toHaveText('Changed elsewhere');
  const before = page.url();
  await page.getByRole('button', { name: 'Keep mine as a copy' }).click();
  await expect(page).not.toHaveURL(before);
  await expect(body(page)).toContainText('My tab.');
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue(/\(my copy\)$/);
});

test('homepage order and introduction are managed from the studio', async ({
  page,
  browser,
  baseURL,
}) => {
  const titles = [unique('Alpha'), unique('Beta')];
  for (const title of titles) {
    await newPiece(page, title, 'Text.');
    await publish(page);
  }
  await page.goto('/admin/homepage');
  const work = page.getByRole('region', { name: 'Work', exact: true });
  for (const title of titles)
    await work.getByLabel('Add a Work piece').selectOption({ label: title });
  await work.getByRole('button', { name: `Move ${titles[1]} up` }).click();
  await work.getByRole('button', { name: 'Save Work' }).click();
  await expect(page.getByText('Homepage updated.')).toBeVisible();
  await page.goto('/admin/settings');
  await page.getByLabel('Projects').fill('Writing *Something New*.');
  await page.getByRole('button', { name: 'Save introduction' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();

  const visitor = await (await browser.newContext({ baseURL, reducedMotion: 'reduce' })).newPage();
  await visitor.goto('/');
  const cards = visitor.locator('#work h3');
  await expect(cards).toHaveText([titles[1], titles[0]]);
  await expect(visitor.locator('#about em')).toHaveText('Something New');
});

test('the studio fits a phone and passes accessibility checks', async ({ page }) => {
  await newPiece(page, unique('A rather long title that has to wrap on a phone'), 'Text.');
  const editor = page.url();
  await page.setViewportSize({ width: 375, height: 740 });
  for (const path of [
    editor,
    '/admin',
    '/admin/content',
    '/admin/homepage',
    '/admin/media',
    '/admin/tags',
    '/admin/settings',
  ]) {
    await page.goto(path);
    await expect(page.locator('h1, #post-title').first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      `${path} scrolls sideways`,
    ).toBe(true);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${path}: ${v.id} ${v.nodes[0].html}`)).toEqual([]);
  }
});
