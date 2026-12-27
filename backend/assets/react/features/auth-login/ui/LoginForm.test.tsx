import {screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {SessionProvider} from '@/entities/session';
import {
  json,
  mockApi,
  renderWithProviders,
  sentBody,
} from '@/shared/test/render';
import {LoginForm} from './LoginForm';

afterEach(() => vi.unstubAllGlobals());

function renderLogin() {
  renderWithProviders(<LoginForm />, {
    path: '/login',
    wrapper: SessionProvider,
  });
}

describe('LoginForm', () => {
  it('sends a link to the email and says to check the inbox', async () => {
    const fetchMock = mockApi({
      'GET /api/me': json({}, 401),
      'POST /api/login': {},
    });
    renderLogin();

    const submit = await screen.findByRole('button', {name: 'Enviar enlace'});
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/correo/i), 'pm@example.com');
    await userEvent.click(submit);

    expect(
      await screen.findByText(/Si pm@example.com tiene una cuenta activa/),
    ).toBeInTheDocument();
    expect(sentBody(fetchMock, 'POST', '/api/login')).toEqual({
      email: 'pm@example.com',
    });

    await userEvent.click(
      screen.getByRole('button', {name: 'Pedir otro enlace'}),
    );
    expect(screen.getByLabelText(/correo/i)).toHaveValue('pm@example.com');
  });

  it('says so when too many links were asked for', async () => {
    mockApi({
      'GET /api/me': json({}, 401),
      'POST /api/login': json({error: 'too_many_attempts'}, 429),
    });
    renderLogin();

    await userEvent.type(
      await screen.findByLabelText(/correo/i),
      'pm@example.com',
    );
    await userEvent.click(screen.getByRole('button', {name: 'Enviar enlace'}));

    expect(await screen.findByText(/Demasiados intentos/)).toBeInTheDocument();
  });
});
