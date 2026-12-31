export {
  fetchMailServer,
  fetchSettings,
  MAIL_SERVER_KEY,
  removeMailServer,
  saveMailServer,
  saveSettings,
  sendTestEmail,
  SETTINGS_KEY,
} from './api/settingsApi';
export type {
  MailEncryption,
  MailServer,
  MailServerBody,
  Settings,
  SettingsBody,
} from './api/settingsApi';
