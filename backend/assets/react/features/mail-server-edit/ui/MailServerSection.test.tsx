import {screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  json,
  mockApi,
  renderWithProviders,
  sentBody,
} from '@/shared/test/render';
import {MailServerSection} from './MailServerSection';

const none = {
  configured: false,
  host: null,
  port: null,
  encryption: null,
  username: null,
  hasPassword: false,
  fromAddress: null,
  fromName: null,
};
const saved = {
  configured: true,
  host: 'mail.example.com',
  port: 587,
  encryption: 'STARTTLS',
  username: 'obra@example.com',
  hasPassword: true,
  fromAddress: 'obra@example.com',
  fromName: 'Obras',
};

const button = (name: string) => screen.getByRole('button', {name});

afterEach(() => vi.unstubAllGlobals());

describe('MailServerSection', () => {
  it('saves a server, with the port that goes with its encryption', async () => {
    const fetchMock = mockApi({
      'GET /api/settings/mail': none,
      'PUT /api/settings/mail': saved,
    });
    renderWithProviders(<MailServerSection />);

    await userEvent.type(
      await screen.findByLabelText(/^Servidor SMTP/),
      ' mail.example.com ',
    );
    await userEvent.selectOptions(
      screen.getByLabelText(/^Seguridad/),
      'STARTTLS',
    );
    expect(screen.getByLabelText(/^Puerto/)).toHaveValue(587);
    await userEvent.type(screen.getByLabelText(/^Usuario/), 'obra@example.com');
    await userEvent.type(screen.getByLabelText(/^Contraseña/), 'secreta');
    expect(button('Enviar correo de prueba')).toBeDisabled();
    await userEvent.click(button('Guardar'));

    expect(await screen.findByText('Cambios guardados.')).toBeInTheDocument();
    expect(sentBody(fetchMock, 'PUT', '/api/settings/mail')).toMatchObject({
      host: 'mail.example.com',
      port: 587,
      encryption: 'STARTTLS',
      password: 'secreta',
    });
    expect(screen.getByLabelText(/^Contraseña/)).toHaveValue('');
    expect(button('Enviar correo de prueba')).toBeEnabled();
  });

  it('shows what the mail server answered when the test fails', async () => {
    mockApi({
      'GET /api/settings/mail': saved,
      'POST /api/settings/mail/test': json(
        {error: 'mail_test_failed', detail: '535 Incorrect authentication'},
        422,
      ),
    });
    renderWithProviders(<MailServerSection />);

    await userEvent.click(
      await screen.findByRole('button', {name: 'Enviar correo de prueba'}),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '535 Incorrect authentication',
    );
  });

  it('asks before removing the server', async () => {
    mockApi({
      'GET /api/settings/mail': saved,
      'DELETE /api/settings/mail': none,
    });
    renderWithProviders(<MailServerSection />);

    await userEvent.click(
      await screen.findByRole('button', {name: 'Quitar este servidor'}),
    );
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Quitar este servidor',
      }),
    );

    expect(
      await screen.findByText('Se quitó el servidor de correo.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Servidor SMTP/)).toHaveValue('');
  });
});
