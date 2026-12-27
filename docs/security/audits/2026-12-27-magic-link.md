# Security audit — magic-link — 2026-12-27

- **Branch:** `feature/magic-link-login`, against `origin/main` at `bc35433` (before its first commit)
- **Scope:** `POST /api/login` (now `{email}`), new `POST /api/login/link`, removed `POST /api/me/password` and the
  password fields of `/api/users`; the sign-in email; `app:login-link`; `security.yaml`, the rate limiters and the
  used-links cache; the pages `/login` and `/login/link`.
- **Tools:** `composer audit`: clean · `npm audit --omit=dev`: clean

## Findings

| # | Severity | Category | Where | What an attacker could do | Status |
|---|---|---|---|---|---|
| 1 | Low | A07 | `POST /api/login` | Tell an active account apart by response time: only that request signs a link and queues an email. The body and status are identical | Open: raised with the user |
| 2 | Low | A04 | `POST /api/login` | Send a known user many sign-in emails from many addresses: the limit is per email *and* address, so that nobody can lock another person out | Open: raised with the user |

## Checked, nothing found

- **A01:** both routes are public on purpose. Editing a super admin's email is still super-admin only (tested): it
  would hand over the account. An admin changing another user's email is as powerful as the old password reset, and audited.
- **A02:** links are signed (HMAC with `APP_SECRET`) over the email, expiry, user id and `active`; a tampered link, one
  for another user, an expired one, and one from before the email changed or the account was disabled are refused (tested).
- **A03:** the email shown on `/login/link` is rendered by React as text. The return path only accepts paths of the app,
  not `//host` or `/\host` (tested).
- **A05 / CSRF:** signing in needs the `X-Requested-With` header like every other write, and is POST only (tested).
- **A07:** one use, 15 minutes (tested). Used links are kept in `var/share`, which survives `cache:clear`. Asking is
  limited whether or not the account exists (tested). The confirmation page names the account, against being sent
  someone else's link.
- **A09:** failed sign-ins log the email and address, never the link. The web server's access log does record links
  that were opened: they are used or expired within 15 minutes.

## Not applicable

- **A06:** no new dependencies. **A08, A10:** no uploads or outbound requests besides the queued email.
