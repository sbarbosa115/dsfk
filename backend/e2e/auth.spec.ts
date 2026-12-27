import {PM, expect, test} from './support/test';
import {emailedLink} from './support/loginLink';

// docs/tests/ui-regression.md § 1 (Authentication).

test('AUTH-01 · the emailed link signs in once, and goes where the person was going', async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto('/help');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Correo electrónico').fill(PM);
  await page.getByRole('button', {name: 'Enviar enlace'}).click();
  await expect(
    page.getByText(`Si ${PM} tiene una cuenta activa`),
  ).toBeVisible();

  const link = await emailedLink(page.request, PM);
  await page.goto(link);
  await page.getByRole('button', {name: 'Ingresar'}).click();
  await expect(page).toHaveURL(/\/help$/);
  await expect(
    page.getByRole('heading', {name: 'Documentación'}),
  ).toBeVisible();

  const other = await browser.newPage({baseURL});
  await other.goto(link);
  await other.getByRole('button', {name: 'Ingresar'}).click();
  await expect(other.getByText(/ya se usó o venció/)).toBeVisible();
  await other.getByRole('link', {name: 'Pedir otro enlace'}).click();
  await expect(other.getByLabel('Correo electrónico')).toBeVisible();
  await other.close();
});
