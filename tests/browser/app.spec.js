import { expect, test } from '@playwright/test';

const app = '/schuettelbox/';
const shake = (page) => page.getByRole('button', { name: 'Schütteln!' });
const shown = (page) => page.locator('#shown');
const equation = (page) => page.locator('#equation');

test('controls, round completion and persistence work on the project subpath', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(app);
  await expect(page.getByRole('heading', { name: 'Schüttelbox' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await expect(equation(page)).toHaveText('10 = ? + ?');
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 11');
  const plus = page.getByRole('button', { name: 'Eine Kugel mehr' });
  for (let index = 0; index < 10; index += 1) await plus.click();
  await expect(plus).toBeDisabled();
  await expect(equation(page)).toHaveText('20 = ? + ?');
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 21');
  await page.getByText('3 Kammern', { exact: true }).click();
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 231');
  await shake(page).click();
  await page.reload();
  await expect(equation(page)).toHaveText('20 = ? + ? + ?');
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 231');
  await page.getByText('2 Kammern', { exact: true }).click();

  const minus = page.getByRole('button', { name: 'Eine Kugel weniger' });
  for (let index = 0; index < 19; index += 1) await minus.click();
  await expect(minus).toBeDisabled();
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 2');

  await page.getByText('3 Kammern', { exact: true }).click();
  await expect(equation(page)).toHaveText('1 = ? + ? + ?');
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 3');

  const cover = page.getByRole('button', { name: 'Letzte Kammer abdecken' });
  await cover.click();
  await expect(cover).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#box-description')).toContainText('Kammer 3 ist abgedeckt');
  await expect(page.locator('.chamber').last().locator('circle')).toHaveCount(0);

  const reveal = page.getByRole('button', { name: 'Lösung zeigen' });
  await reveal.click();
  await expect(equation(page)).toHaveText(/^1 = [01] \+ [01] \+ [01]$/);
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 3');
  await page.getByRole('button', { name: 'Lösung verbergen' }).click();
  await expect(equation(page)).toHaveText('1 = ? + ? + ?');

  await shake(page).focus();
  await page.keyboard.press('Space');
  expect(await page.locator('#box').evaluate((box) => box.getAnimations().length)).toBe(0);
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 3');
  await expect(shake(page)).toBeFocused();
  await reveal.click();
  const result = await equation(page).textContent();

  await page.reload();
  await expect(cover).toHaveAttribute('aria-pressed', 'true');
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 3');
  await expect(equation(page)).toHaveText('1 = ? + ? + ?');
  await reveal.click();
  await expect(equation(page)).toHaveText(result);

  await shake(page).click();
  await expect(page.locator('#complete')).toBeVisible();
  await expect(page.locator('#remaining')).toHaveText('Noch übrig: 0');
  await reveal.click();
  const lastResult = await equation(page).textContent();
  await shake(page).click();
  await expect(page.locator('#round')).toHaveText('Runde 2');
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 3');
  await expect(page.locator('#complete')).toBeHidden();
  await reveal.click();
  await expect(equation(page)).not.toHaveText(lastResult);
  await page.getByRole('button', { name: 'Neu starten' }).click();
  await expect(page.locator('#round')).toHaveText('Runde 1');
  expect(errors).toEqual([]);
});

test('rapid presses advance once and the result waits for the animation', async ({ page }) => {
  await page.goto(app);
  const duringShake = await shake(page).evaluate((button) => {
    for (let index = 0; index < 12; index += 1) button.click();
    return {
      locked: button.getAttribute('aria-disabled'),
      shown: document.querySelector('#shown').textContent,
    };
  });
  expect(duringShake).toEqual({ locked: 'true', shown: 'Gezeigt: 1 von 11' });
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 11');
  await expect(shake(page)).toHaveAttribute('aria-disabled', 'false');
});

test('seeded mode, restart, and corrupted storage recovery work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(app);
  await page.getByText('Für Erwachsene', { exact: true }).click();
  await page.getByLabel('Zufallsmodus', { exact: true }).selectOption('seeded');
  await page.getByLabel(/Startzahl \(/).fill('12345');
  await page.getByRole('button', { name: 'Zufallsmodus übernehmen' }).click();
  const initial = await page.locator('#box-description').textContent();
  await shake(page).click();
  await expect(page.locator('#box-description')).not.toHaveText(initial);
  await page.getByRole('button', { name: 'Neu starten' }).click();
  await expect(page.locator('#box-description')).toHaveText(initial);
  await page.evaluate(() => localStorage.setItem('schuettelbox.session', '{"version":0}'));
  await page.reload();
  await expect(shown(page)).toHaveText('Gezeigt: 1 von 11');
  await expect(page.getByLabel('Zufallsmodus', { exact: true })).toHaveValue('random');
});

test('every tuple renders distinct balls within each chamber', async ({ page }, testInfo) => {
  await page.goto(app);
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 780 });
  const tested = await page.evaluate(async () => {
    const { compositions } = await import('./js/compositions.js');
    const { renderBox } = await import('./js/renderer.js');
    const svg = document.querySelector('#box').cloneNode(true);
    const contents = svg.querySelector('#box-contents');
    const description = svg.querySelector('#box-description');
    let count = 0;
    const attr = (node, name) => Number(node.getAttribute(name));
    for (let n = 1; n <= 20; n += 1) {
      for (const k of [2, 3]) {
        for (const tuple of compositions(n, k)) {
          renderBox(svg, contents, description, tuple, false);
          const chambers = [...contents.querySelectorAll('.chamber')];
          if (chambers.length !== k) throw new Error('Wrong chamber count');
          for (const [index, chamber] of chambers.entries()) {
            const well = chamber.querySelector('.well');
            const left = attr(well, 'x');
            const top = attr(well, 'y');
            const right = left + attr(well, 'width');
            const bottom = top + attr(well, 'height');
            const balls = [...chamber.querySelectorAll('circle')];
            if (balls.length !== tuple[index]) throw new Error(`Wrong occupancy: ${tuple}`);
            for (const [i, ball] of balls.entries()) {
              const x = attr(ball, 'cx');
              const y = attr(ball, 'cy');
              const r = attr(ball, 'r') + attr(ball, 'stroke-width') / 2;
              if (x - r <= left || x + r >= right || y - r <= top || y + r >= bottom) {
                throw new Error(`Ball touches a wall: ${tuple}`);
              }
              for (const other of balls.slice(0, i)) {
                if (Math.hypot(x - attr(other, 'cx'), y - attr(other, 'cy')) <= r + attr(other, 'r') + attr(other, 'stroke-width') / 2) {
                  throw new Error(`Overlapping balls: ${tuple}`);
                }
              }
            }
          }
          count += 1;
        }
      }
    }
    return count;
  });
  expect(tested).toBe(2000);

  const plus = page.getByRole('button', { name: 'Eine Kugel mehr' });
  for (let index = 0; index < 10; index += 1) await plus.click();

  for (const [tuple, covered, screenshot] of [
    [[20, 0], false, 'two-chambers-twenty-balls.png'],
    [[0, 20, 0], true, 'three-chambers-covered.png'],
  ]) {
    if (tuple.length === 3) await page.getByText('3 Kammern', { exact: true }).click();
    if (covered) await page.getByRole('button', { name: 'Letzte Kammer abdecken' }).click();
    await page.evaluate(async ({ tuple, covered }) => {
      const { renderBox } = await import('./js/renderer.js');
      renderBox(...['box', 'box-contents', 'box-description'].map((id) => document.getElementById(id)),
        tuple, covered);
    }, { tuple, covered });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
    await page.screenshot({ path: testInfo.outputPath(screenshot), fullPage: true });
  }
});

test('reloads and remains playable offline with manifest and icons cached', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(app);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const result = await page.evaluate(async () => {
    const response = await fetch('./manifest.webmanifest');
    const manifest = await response.json();
    const icons = await Promise.all(manifest.icons.map(async (icon) => {
      const file = await fetch(icon.src);
      return file.ok && file.headers.get('content-type') === 'image/png';
    }));
    return { start: new URL(manifest.start_url, response.url).pathname, icons };
  });
  expect(result).toEqual({ start: app, icons: [true, true, true] });
  await shake(page).click();
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 11');

  await context.setOffline(true);
  await page.reload();
  await expect(shown(page)).toHaveText('Gezeigt: 2 von 11');
  await page.getByRole('button', { name: 'Letzte Kammer abdecken' }).click();
  await expect(page.locator('#box-description')).toContainText('ist abgedeckt');
  await page.getByRole('button', { name: 'Lösung zeigen' }).click();
  await expect(equation(page)).toHaveText(/^10 = \d+ \+ \d+$/);
  await shake(page).click();
  await expect(shown(page)).toHaveText('Gezeigt: 3 von 11');
  expect(errors).toEqual([]);
});

test('service worker activation removes only outdated caches in its own scope', async ({ page }) => {
  await page.goto('/schuettelbox/LICENSE');
  await page.evaluate(async () => {
    const scope = new URL('./', location.href).href;
    await caches.open(`schuettelbox:${scope}:v0-test`);
    await caches.open(`schuettelbox:${location.origin}/different-app/:v0-test`);
    await caches.open('unrelated-cache');
  });
  await page.goto(app);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const names = await page.evaluate(() => caches.keys());
  expect(names).toHaveLength(3);
  expect(names).toContain('unrelated-cache');
  expect(names.some((name) => name.includes('/different-app/'))).toBe(true);
  expect(names.some((name) => name.endsWith('/schuettelbox/:v0-test'))).toBe(false);
});
