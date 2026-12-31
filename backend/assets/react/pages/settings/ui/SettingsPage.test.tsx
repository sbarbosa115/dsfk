import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {SessionProvider} from '@/entities/session';
import {mockApi, renderWithProviders} from '@/shared/test/render';
import {SettingsPage} from './SettingsPage';

function renderPage(superAdmin: boolean, url = '/settings') {
  const fetchMock = mockApi({
    'GET /api/me': {
      id: 1,
      email: 'admin@x.co',
      fullName: 'Sofía',
      admin: true,
      superAdmin,
      memberships: [],
      impersonator: null,
      canImpersonate: superAdmin,
    },
    'GET /api/settings': {
      defaultCurrency: 'COP',
      teamLeadExpenseLimit: 50000000,
      pettyCashLowBalancePercent: 20,
      budgetWarningPercents: [80, 100],
    },
    'GET /api/settings/mail': {
      configured: false,
      host: null,
      port: null,
      encryption: null,
      username: null,
      hasPassword: false,
      fromAddress: null,
      fromName: null,
    },
  });
  renderWithProviders(<SettingsPage />, {
    path: '/settings',
    url,
    wrapper: SessionProvider,
  });

  return fetchMock;
}

const tab = (name: string) => screen.findByRole('tab', {name});

afterEach(() => vi.unstubAllGlobals());

describe('SettingsPage', () => {
  it('shows one tab at a time and keeps what was typed when switching', async () => {
    renderPage(true);
    // The tabs come with the session.
    await tab('General');
    const currency = await screen.findByLabelText(/^Moneda por defecto/);
    const host = await screen.findByLabelText(/^Servidor SMTP/);
    expect(currency).toBeVisible();
    expect(host).not.toBeVisible();

    await userEvent.click(await tab('Correo'));
    expect(currency).not.toBeVisible();
    expect(host).toBeVisible();
    await userEvent.type(host, 'mail.example.com');

    await userEvent.click(await tab('General'));
    expect(currency).toBeVisible();
    await userEvent.click(await tab('Correo'));
    expect(screen.getByLabelText(/^Servidor SMTP/)).toHaveValue(
      'mail.example.com',
    );
  });

  it('opens the tab in the address', async () => {
    renderPage(true, '/settings?tab=mail');

    expect(await tab('Correo')).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByLabelText(/^Servidor SMTP/)).toBeVisible();
  });

  it('gives an ordinary admin the general values without tabs, whatever the address says', async () => {
    const fetchMock = renderPage(false, '/settings?tab=mail');

    expect(await screen.findByLabelText(/^Moneda por defecto/)).toBeVisible();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain(
      '/api/settings/mail',
    );
  });
});
