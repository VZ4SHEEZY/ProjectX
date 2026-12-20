import { test } from '@playwright/test';
import path from 'node:path';

const outDir = path.join('docs/screenshots/drip-organic');

test.describe('staging drip organic lab', () => {
  test('capture lab and experience discover mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/experience-preview/drip-lab');
    await page.getByTestId('experience-preview-drip-lab').waitFor({ timeout: 90_000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(outDir, 'drip-lab-mobile.png'), fullPage: true });

    await page.goto('/experience-preview/discover');
    await page.getByTestId('experience-preview-discover').waitFor({ timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outDir, 'discover-organic-mobile.png'), fullPage: false });
  });
});