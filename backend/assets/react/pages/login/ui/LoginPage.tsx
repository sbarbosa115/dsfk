import {type ReactNode} from 'react';
import {useSession} from '@/entities/session';
import {ConfirmLogin, LoginForm, SignedInRedirect} from '@/features/auth-login';
import {t} from '@/shared/i18n';

/** /login: asks for the email. */
export function LoginPage() {
  return (
    <AuthCard>
      <LoginForm />
    </AuthCard>
  );
}

/** /login/link: where the emailed link leads. */
export function LoginLinkPage() {
  return (
    <AuthCard>
      <ConfirmLogin />
    </AuthCard>
  );
}

function AuthCard({children}: {children: ReactNode}) {
  const {user} = useSession();
  if (user) {
    return <SignedInRedirect />;
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-name">{t('app.name')}</span>
          <p className="muted small">{t('app.tagline')}</p>
        </div>
        <h1>{t('login.title')}</h1>
        {children}
      </div>
    </div>
  );
}
