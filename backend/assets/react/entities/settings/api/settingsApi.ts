import {api, type Schema} from '@/shared/api';

export type Settings = Schema<'SettingsOutput'>;
export type SettingsBody = Schema<'SettingsInput'>;

export const SETTINGS_KEY = ['settings'];

export function fetchSettings(): Promise<Settings> {
  return api<Settings>('/settings');
}

export function saveSettings(body: SettingsBody): Promise<Settings> {
  return api<Settings>('/settings', {method: 'PUT', body});
}

export type MailServer = Schema<'MailServerOutput'>;
export type MailServerBody = Schema<'MailServerInput'>;
export type MailEncryption = NonNullable<MailServer['encryption']>;

export const MAIL_SERVER_KEY = ['settings', 'mail'];

/** The mail server and its test are for super admins only (403 for anyone else). */
export function fetchMailServer(): Promise<MailServer> {
  return api<MailServer>('/settings/mail');
}

export function saveMailServer(body: MailServerBody): Promise<MailServer> {
  return api<MailServer>('/settings/mail', {method: 'PUT', body});
}

export function removeMailServer(): Promise<MailServer> {
  return api<MailServer>('/settings/mail', {method: 'DELETE'});
}

/** Emails the signed-in person now; a failure is `mail_test_failed` with the server's answer in `detail`. */
export function sendTestEmail(): Promise<Schema<'MailTestOutput'>> {
  return api<Schema<'MailTestOutput'>>('/settings/mail/test', {
    method: 'POST',
  });
}
