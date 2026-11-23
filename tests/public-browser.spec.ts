import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function noOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);
}

async function publicLayoutBounds(page: Page) {
  const brand = page.getByRole('banner').getByRole('link', { name: 'Chirag Mohan' });
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const heading = page.getByRole('heading', { level: 1 });
  return {
    brandLeft: (await brand.boundingBox())?.x,
    navRight: await nav.evaluate((element) => element.getBoundingClientRect().right),
    headingLeft: (await heading.boundingBox())?.x,
    contentInset: await page
      .locator('main > div')
      .evaluate((element) => getComputedStyle(element).paddingTop),
  };
}

test('splash types the name, reveals handwriting, lifts the pen and completes', async ({
  page,
}) => {
  await page.goto('/');
  const splash = page.getByTestId('splash');
  await expect(splash).toBeVisible();
  await expect(splash.locator('span').first()).toHaveText('Chirag Mohan');
  const mask = splash.locator('mask rect');
  await expect.poll(async () => Number(await mask.getAttribute('width'))).toBeGreaterThan(0);
  await expect(splash.locator('g[filter]')).toHaveAttribute('transform', /translate\(.+rotate\(/);
  await expect
    .poll(async () => {
      const transform = await splash.locator('g[filter]').getAttribute('transform');
      return Number(transform?.match(/translate\([^,]+,\s*([^)]+)\)/)?.[1] ?? 54);
    })
    .toBeLessThan(40);
  await expect(splash).toBeHidden({ timeout: 11_000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Stories Crafted for Restless Minds.',
  );
});

for (const method of ['click', 'Escape', 'Enter', 'Space'] as const) {
  test(`splash can be skipped using ${method}`, async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('splash')).toBeVisible();
    if (method === 'click') await page.getByTestId('splash').click({ position: { x: 10, y: 10 } });
    else await page.keyboard.press(method);
    await expect(page.getByTestId('splash')).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  });
}

test('reduced motion bypasses the splash', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByTestId('splash')).toBeHidden();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('completed splash does not replay after client navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Skip introduction/ }).click();
  await expect(page.getByTestId('splash')).toBeHidden();
  await page.evaluate(() => {
    (window as Window & { publicNavigationMarker?: boolean }).publicNavigationMarker = true;
  });
  await page.getByRole('link', { name: 'My Works', exact: true }).click();
  await expect(page).toHaveURL(/\/work$/);
  await page.getByRole('link', { name: 'Chirag Mohan', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('splash')).toBeHidden();
  expect(
    await page.evaluate(
      () => (window as Window & { publicNavigationMarker?: boolean }).publicNavigationMarker,
    ),
  ).toBe(true);
});

for (const width of [375, 768, 1024, 1440]) {
  test(`homepage and standalone pages fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByTestId('splash')).toBeHidden();
    const homepage = await publicLayoutBounds(page);
    for (const [name, id] of [
      ['Works', 'work'],
      ['Blog', 'blog'],
      ['About', 'about'],
      ['Contact', 'contact'],
    ]) {
      await page
        .getByRole('navigation', { name: 'Main navigation' })
        .getByRole('link', { name, exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`/${id}$`));
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await publicLayoutBounds(page)).toEqual(homepage);
      if (id === 'about')
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('About Me');
      await noOverflow(page);
    }
    await page.goto('/');
    await page.screenshot({
      path: test.info().outputPath(`homepage-${width}.png`),
      fullPage: true,
    });
    for (const category of ['work', 'blog']) {
      await page.goto(`/${category}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        category === 'work' ? 'My Works' : 'My Blog',
      );
      await noOverflow(page);
    }
  });
}

for (const category of ['work', 'blog']) {
  test(`${category} archive stays separate and missing detail returns HTTP 404`, async ({
    page,
  }) => {
    await page.goto(`/${category}`);
    await expect(page.getByLabel('Search writing')).toBeVisible();
    const cards = page.locator('main a.work-card');
    const count = await cards.count();
    if (!count) await expect(page.getByText('No writing found', { exact: true })).toBeVisible();
    else
      for (const card of await cards.all())
        await expect(card).toHaveAttribute('href', new RegExp(`^/${category}/[^/]+$`));
    const response = await page.goto(`/${category}/public-test-piece-that-does-not-exist-7e80b1`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Writing not found.' })).toBeVisible();
  });
}

test('unauthenticated visitors cannot enter the studio', async ({ page }) => {
  for (const route of [
    '/admin',
    '/admin/content',
    '/admin/content/new',
    '/admin/content/12345678-1234-4234-8234-123456789abc/edit',
    '/admin/media',
    '/admin/tags',
    '/admin/settings',
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/admin\/login(?:\?.*)?$/);
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  }
});

test('unconfigured studio explains setup without exposing a login form', async ({ page }) => {
  test.skip(
    process.env.PUBLIC_E2E_NO_SUPABASE !== '1',
    'Run against a server without Supabase configuration with PUBLIC_E2E_NO_SUPABASE=1.',
  );
  await page.goto('/admin/login');
  await expect(page.getByText(/The studio is not configured yet/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toHaveCount(0);
});

for (const route of ['/', '/work', '/blog', '/admin/login']) {
  test(`WCAG A/AA accessibility: ${route}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    if (route === '/') await expect(page.getByTestId('splash')).toBeHidden();
    // Exclude only the framework's development overlay, never application content.
    const results = await new AxeBuilder({ page })
      .exclude('nextjs-portal')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}

test('the public contact page exposes the inquiry fields', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.getByRole('heading', { name: 'Contact', level: 1 })).toBeVisible();
  for (const label of ['Name', 'Email', 'Message']) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible();
  }
  const button = page.getByRole('button', { name: 'Send message' });
  await expect(button).toBeVisible();
  if (await button.isDisabled())
    await expect(page.getByText('Email delivery is coming soon.')).toBeVisible();
});
