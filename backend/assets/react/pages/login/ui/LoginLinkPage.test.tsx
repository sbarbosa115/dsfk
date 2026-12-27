import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SessionProvider} from '@/entities/session';
import {json, mockApi, renderWithProviders} from '@/shared/test/render';
import {LoginLinkPage} from './LoginPage';

const LINK = '?user=pm%40example.com&expires=1&hash=abc';
const user = {
  id: 1,
  email: 'pm@example.com',
  fullName: 'PM',
  admin: false,
  superAdmin: false,
  memberships: [],
  impersonator: null,
  canImpersonate: false,
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

function renderLink() {
  renderWithProviders(<LoginLinkPage />, {
    path: '/login/link',
    url: `/login/link${LINK}`,
    routes: [
      {path: '/', element: <p>Inicio</p>},
      {path: '/projects/7', element: <p>Proyecto 7</p>},
    ],
    wrapper: SessionProvider,
  });
}

describe('LoginLinkPage', () => {
  it('signs in on the click, not on opening, and goes where the person was going', async () => {
    localStorage.setItem('login.returnTo', '/projects/7');
    const fetchMock = mockApi({
      'GET /api/me': json({}, 401),
      [`POST /api/login/link${LINK}`]: user,
    });
    renderLink();

    const enter = await screen.findByRole('button', {name: 'Ingresar'});
    expect(
      screen.getByText('Vas a entrar como pm@example.com.'),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([url]) => String(url).includes('/login')),
    ).toEqual([]);
    await userEvent.click(enter);

    expect(await screen.findByText('Proyecto 7')).toBeInTheDocument();
    expect(localStorage.getItem('login.returnTo'), 'only once').toBeNull();
  });

  it('offers another link when this one no longer works', async () => {
    mockApi({
      'GET /api/me': json({}, 401),
      [`POST /api/login/link${LINK}`]: json({error: 'invalid_login_link'}, 401),
    });
    renderLink();

    await userEvent.click(
      await screen.findByRole('button', {name: 'Ingresar'}),
    );

    expect(await screen.findByText(/ya se usó o venció/)).toBeInTheDocument();
    expect(
      screen.getByRole('link', {name: 'Pedir otro enlace'}),
    ).toHaveAttribute('href', '/login');
  });

  it.each(['https://evil.test', '//evil.test', '/\\evil.test'])(
    'goes home rather than to %s',
    async (path) => {
      localStorage.setItem('login.returnTo', path);
      mockApi({'GET /api/me': user});
      renderLink();

      expect(await screen.findByText('Inicio')).toBeInTheDocument();
    },
  );
});
