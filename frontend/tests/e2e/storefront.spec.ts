import { test, expect } from '@playwright/test';

test('shopper can use the header category navigation', async ({ page }) => {
  await page.goto('/');
  const categoryNav = page.getByRole('navigation', { name: 'Store categories' });
  await categoryNav.getByRole('link', { name: 'Hauts' }).click();
  await expect(page).toHaveURL(/\/shop\/tops$/);
});

test('shopper can add a product and reach checkout', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: /ajout rapide/i }).first().click();
  await page.getByRole('link', { name: /cart/i }).click();
  await page.getByRole('link', { name: /finaliser la commande/i }).click();
  await expect(page).toHaveURL(/\/checkout$/);
});
