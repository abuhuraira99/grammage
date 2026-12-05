import { expect, test, type Page } from '@playwright/test';

/** Fails the test on any uncaught page error or console error. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon|apple-touch-icon/.test(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function noHorizontalOverflow(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, 'page must not scroll sideways').toBeLessThanOrEqual(cw + 1);
}

test.describe('landing', () => {
  test('renders the hero, a live weight and the sections', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('weighed by');
    await expect(page.getByRole('heading', { name: 'A label someone can check.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Three ways the number goes down.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Offsets never move the number.' })).toBeVisible();
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test('quick weigh recalculates when inputs change', async ({ page }) => {
    await page.goto('/');
    const index = page.locator('.index li').first();
    const before = (await index.locator('.index__w').textContent())?.trim();
    await page.getByLabel('Servers (8 vCPU)').fill('40');
    await expect(index.locator('.index__w')).not.toHaveText(before ?? '');
  });

  test('the index riffles the swatch book', async ({ page }) => {
    await page.goto('/');
    await page.locator('.index button', { hasText: 'Model inference API' }).click();
    await expect(page.locator('.index button[aria-pressed="true"]')).toContainText('Model inference API');
    await expect(page.locator('.leaf[aria-hidden="false"] .name')).toHaveText('Model inference API');
  });

  test('the swatch book riffles with the arrow keys', async ({ page }) => {
    await page.goto('/');
    await page.locator('.fan').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.leaf[aria-hidden="false"] .name')).toHaveText('Photo-sharing API');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.leaf[aria-hidden="false"] .name')).toHaveText('Your service');
  });

  test('build the full label opens the studio with the quick label', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Build the full label/ }).click();
    await expect(page).toHaveURL(/\/studio/);
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Your service');
  });
});

test.describe('studio and label', () => {
  test('publishing produces a label page with the same score and a code', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Model inference API' }).click();
    const name = page.getByLabel('Name', { exact: true });
    await name.fill('E2E inference');
    // The visible numeral settles with an animation; the screen-reader copy holds the final value.
    const score = await page.locator('.studio__label .weight__line .visually-hidden').textContent();
    await page.getByRole('button', { name: /Publish label/ }).click();
    await expect(page).toHaveURL(/\/label#t=/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('E2E inference');
    await expect(page.locator('.crumb .mono')).toHaveText(/^GR-[0-9A-F]{4}-[0-9A-F]{4}$/);
    await expect(page.locator('.view__card .weight__line .visually-hidden')).toHaveText(score!);
    await expect(page.locator('img.badge')).toHaveJSProperty('complete', true);
    expect(errors).toEqual([]);
  });

  test('blocking errors disable publishing and explain why', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Blank' }).click();
    await expect(page.getByRole('button', { name: /Publish label/ })).toBeDisabled();
    await expect(page.locator('.errors')).toContainText('Give the software a name');
  });

  test('excluding a component without a reason warns', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Photo-sharing API' }).click();
    const cdn = page.locator('.cmp', { hasText: 'CDN egress' });
    await cdn.locator('.switch').click();
    await expect(cdn.getByText('Why is it excluded?')).toBeVisible();
    await expect(cdn.locator('.issues')).toContainText('excluded without a reason');
  });

  test('the reduction plan combines levers', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Photo-sharing API' }).click();
    const boxes = page.getByLabel('Include in plan');
    await boxes.first().check();
    await expect(page.locator('.plan__total')).toContainText('lower than today');
  });

  test('the draft survives a reload', async ({ page }) => {
    await page.goto('/studio');
    await page.getByLabel('Name', { exact: true }).fill('Remember me');
    await page.waitForTimeout(700);
    await page.reload();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Remember me');
  });

  test('a damaged label link fails gracefully', async ({ page }) => {
    await page.goto('/label#t=not-a-real-token');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This label link is damaged.');
    await page.goto('/label');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No label in this link.');
  });

  test('the label flips to show its working', async ({ page }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: /Publish label/ }).click();
    await page.locator('.view__card').getByRole('button', { name: 'The working' }).click();
    await expect(page.locator('.view__card .card')).toHaveClass(/flipped/);
    await expect(page.locator('.view__card .formula')).toBeVisible();
  });
});

test.describe('grid, claims, compare, method', () => {
  test('grid page shows live data or a clear fallback, and ranks regions', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/grid');
    await expect(page.locator('.live svg, .fail').first()).toBeVisible({ timeout: 20_000 });
    await page.getByRole('tab', { name: 'Azure' }).click();
    await expect(page.locator('.rb li').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Countries' }).click();
    await page.getByLabel('Find a country').fill('Pakistan');
    await expect(page.locator('.rb li')).toHaveCount(1);
    await noHorizontalOverflow(page);
    expect(errors.filter((e) => !e.includes('503'))).toEqual([]);
  });

  test('claims checker reacts to inputs', async ({ page }) => {
    await page.goto('/claims');
    await expect(page.locator('.verdict', { hasText: '24/7 carbon-free energy' })).toContainText('47%');
    await page.getByLabel('The claim appears on a product sold to consumers in the EU').check();
    await expect(page.locator('.verdict', { hasText: 'Carbon neutral' }).locator('.pill')).toHaveText('With conditions');
    await page.getByRole('button', { name: 'Clear and enter mine' }).click();
    await expect(page.locator('.verdict', { hasText: 'Carbon neutral' }).locator('.pill')).toHaveText('Not enough data');
  });

  test('compare explains totals versus intensity', async ({ page }) => {
    await page.goto('/compare');
    await page.getByRole('button', { name: 'Load an example' }).click();
    await expect(page.locator('.verdict__text')).toContainText('Total emissions went up');
  });

  test('method page and 404', async ({ page }) => {
    await page.goto('/method');
    await expect(page.getByRole('heading', { name: 'How a label is calculated.' })).toBeVisible();
    await expect(page.locator('#api')).toContainText('/api/sci');
    await page.goto('/this-page-does-not-exist');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing printed on this page.');
  });

  test('navigation works without full reloads', async ({ page, isMobile }) => {
    await page.goto('/');
    if (isMobile) await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('link', { name: 'Claims', exact: true }).first().click();
    await expect(page).toHaveURL(/\/claims$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Test a climate claim');
  });
});

test.describe('api', () => {
  const label = {
    v: 1,
    name: 'CI label',
    date: '2026-12-06',
    periodHours: 730,
    unit: { name: 'request', count: 1_000_000 },
    components: [
      { id: 'a', kind: 'compute', name: 'API', included: true, grid: 'aws:eu-west-2', hosting: 'public-cloud', method: 'measured', measuredKwh: 100, pue: 1, embodiedKg: 0, lifespanYears: 4, hostShare: 1, count: 1, hours: 730, tdpW: 0, utilization: 0.5, memoryGb: 0 },
    ],
  };

  test('health, compute, badge and errors', async ({ request }) => {
    expect((await request.get('/api/health')).ok()).toBe(true);

    const res = await request.post('/api/sci', { data: label });
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body.code).toMatch(/^GR-/);
    expect(body.sci.value).toBeGreaterThan(0);
    expect(body.links.badge).toContain('/b/');

    const again = await request.get(`/api/sci?l=${body.token}`);
    expect((await again.json()).sci.value).toBeCloseTo(body.sci.value);

    const badge = await request.get(new URL(body.links.badge).pathname);
    expect(badge.headers()['content-type']).toContain('image/svg+xml');
    expect(await badge.text()).toContain('CO₂e / request');

    expect((await request.post('/api/sci', { data: { nope: true } })).status()).toBe(422);
    expect((await request.get('/api/sci?l=garbage!')).status()).toBe(400);
    expect((await request.get('/api/grid?zone=mars')).status()).toBe(404);
    expect((await request.get('/api/does-not-exist')).status()).toBe(404);
    expect(await (await request.get('/b/garbage.svg')).text()).toContain('invalid label');
  });
});
