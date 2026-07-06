import { test, expect } from '@playwright/test';

test('admin login gate unlocks dashboard', async ({ page }) => {
  await page.goto('/admin');
  await page.getByRole('button', { name: /tableau de bord/i }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByText('Operations at a glance')).toBeVisible();
});
