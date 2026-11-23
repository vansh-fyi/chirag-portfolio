import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;
test.skip(
  process.env.E2E_DISPOSABLE_SUPABASE !== '1' || !email || !password,
  'Requires a disposable Supabase project and dedicated admin credentials.',
);

test('admin can save, preview, upload, publish and unpublish a piece', async ({
  page,
  browser,
  baseURL,
}) => {
  if (!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname)) {
    throw new Error('Run the app locally against a disposable backend.');
  }
  const slug = `studio-test-${randomUUID()}`;
  const title = slug;
  const body = 'This disposable test article verifies the publishing workflow.';
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(email ?? '');
  await page.getByLabel('Password').fill(password ?? '');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/content/new');
  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByRole('textbox', { name: 'Article body' }).fill(body);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/content\/[0-9a-f-]+\/edit$/);
  await expect(page.getByText('Saved to server', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Article body' })).toHaveText(body);

  await page.getByRole('button', { name: 'Add cover image' }).click();
  const picker = page.getByRole('dialog', { name: 'Choose cover image' });
  await picker.getByLabel('Upload image').setInputFiles({
    name: `${slug}.png`,
    mimeType: 'image/png',
    buffer: await sharp({ create: { width: 16, height: 16, channels: 3, background: '#a8a29e' } })
      .png()
      .toBuffer(),
  });
  await picker.getByLabel('Alternative text').fill('Solid test image');
  await picker.getByRole('button', { name: 'Upload image', exact: true }).click();
  await expect(picker.getByText('Image uploaded.', { exact: true })).toBeVisible();
  await picker.getByRole('button', { name: 'Use image', exact: true }).first().click();
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  const preview = page.getByRole('dialog', { name: /Live article preview/ });
  await expect(preview.locator('article')).toContainText(body);
  await page.keyboard.press('Escape');

  const visitor = await browser.newContext({ baseURL });
  try {
    const publicPage = await visitor.newPage();
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await page.getByRole('button', { name: 'Publish now' }).click();
    await expect(page.getByText('Saved to server', { exact: true })).toBeVisible();
    expect((await publicPage.goto(`/work/${slug}`))?.status()).toBe(200);
    await expect(publicPage.locator('article')).toContainText(body);
    await expect(publicPage.getByRole('img', { name: 'Solid test image' })).toBeVisible();
    await page.getByRole('button', { name: 'Unpublish', exact: true }).click();
    await expect(page.getByText('Saved to server', { exact: true })).toBeVisible();
    expect((await publicPage.reload())?.status()).toBe(404);
  } finally {
    await visitor.close();
  }
});
