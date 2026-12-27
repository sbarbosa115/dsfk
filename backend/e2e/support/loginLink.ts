import type {APIRequestContext} from '@playwright/test';

const MAILPIT = process.env.E2E_MAILPIT_URL ?? 'http://localhost:18025';

interface Found {
  messages: {ID: string}[];
}

/**
 * The path of the sign-in link just emailed to this address ("/login/link?…"), read from the stack's mail catcher
 * and removed from it, so the next call finds the next email. The worker sends it, hence the wait.
 */
export async function emailedLink(
  request: APIRequestContext,
  email: string,
): Promise<string> {
  const search = `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}" subject:"Tu enlace para ingresar"`)}`;
  for (let i = 0; i < 60; i++) {
    const {messages} = (await (await request.get(search)).json()) as Found;
    const id = messages[0]?.ID;
    if (id) {
      const {HTML} = (await (
        await request.get(`${MAILPIT}/api/v1/message/${id}`)
      ).json()) as {HTML: string};
      await request.delete(`${MAILPIT}/api/v1/messages`, {data: {IDs: [id]}});
      const link = /href="https?:\/\/[^/"]+(\/login\/link\?[^"]+)"/.exec(HTML);
      if (!link) {
        throw new Error(`The email to ${email} has no sign-in link.`);
      }
      return link[1]!.replaceAll('&amp;', '&');
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    `No sign-in email for ${email} after 30 s: is the worker running (docker compose logs worker)?`,
  );
}
