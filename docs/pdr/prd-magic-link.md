# Sign in with an emailed link

## The problem

An Admin made up each person's password and passed it along, usually by chat. People reused it, forgot it, and had
to ask the Admin for another one, because the app had no way to recover it.

## The idea

There are no passwords. On `/login` a person types their email and gets a link; the link signs them in.

## Rules

- **The answer never says whether an account exists.** Unknown and disabled emails get the same "Si … tiene una
  cuenta activa, el enlace va en camino", and no email.
- **A link works once, for 15 minutes.** It also stops working if the account is disabled or its email changes.
- **Opening the link does not use it.** It leads to a page that names the account and has an "Ingresar" button: mail
  scanners open every link they see, and would use it up.
- **Asking is limited**: 5 links per email and network address, 25 per address, in 15 minutes.
- **After signing in** the person lands where they were going, when the link opens in the same browser; otherwise on
  their home page.
- **Admins create people with a name and an email.** Changing someone's email ends their open sessions.
- **When email is down**, `bin/console app:login-link <email>` prints a link on the server.

## How

- Symfony's `login_link` authenticator signs and checks the links (`security.yaml`); `RequestLoginLink` creates one
  and the Notification context emails it, through the queue like every other email.
- **No migration.** `user.password` is unused but stays, so rolling back this release still finds the old hashes. A
  later migration drops it.
- Sessions open during the deploy stay open.

## Before deploying

- **Every active user needs a real mailbox**: whoever has a made-up email can no longer sign in. Fix them in
  Usuarios first.
- **Email must work**: `MAILER_DSN`, `APP_URL` and the `messenger:consume` cron.

## Out of scope

Codes instead of links, a welcome email for new users, "keep me signed in" beyond today's session.
