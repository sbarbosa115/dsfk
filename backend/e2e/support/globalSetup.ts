import {request} from '@playwright/test';
import {emailedLink} from './loginLink';

/** Before any spec: the stack answers, sends emails and holds the demo seed (backend/e2e/prepare.sh loads it). */
export default async function globalSetup(): Promise<void> {
  const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:18081';
  const headers = {'X-Requested-With': 'XMLHttpRequest'};
  const api = await request.newContext({baseURL});
  await api.post('/api/login', {headers, data: {email: 'admin@demo.test'}});
  // Without the seed there is no such account, so no email arrives.
  const link = await emailedLink(api, 'admin@demo.test');
  const signIn = await api.post(`/api${link}`, {headers});
  if (!signIn.ok()) {
    throw new Error(
      `Signing in as admin@demo.test at ${baseURL} answered ${signIn.status()}. Run backend/e2e/smoke.sh, which prepares the stack.`,
    );
  }
  await api.dispose();
}
