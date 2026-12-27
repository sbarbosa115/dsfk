import {type FormEvent, useState} from 'react';
import {useLocation} from 'react-router';
import {requestLoginLink} from '@/entities/session';
import {t} from '@/shared/i18n';
import {errorMessage} from '@/shared/lib/errors';
import {Alert, Field, SubmitButton} from '@/shared/ui';
import {rememberReturnTo} from '../model/returnTo';

/** Asks for the email and sends a sign-in link there. It never says whether the email has an account. */
export function LoginForm() {
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const from = (location.state as {from?: string} | null)?.from ?? '/';

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await requestLoginLink(email);
      rememberReturnTo(from);
      setSent(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <>
        <Alert kind="success">{t('login.sent', {email})}</Alert>
        <p className="muted">{t('login.sentHint')}</p>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => setSent(false)}
        >
          {t('login.again')}
        </button>
      </>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="muted">{t('login.subtitle')}</p>
      <Alert kind="error">{error}</Alert>
      <Field label={t('login.email')}>
        <input
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <SubmitButton busy={busy} disabled={!email} className="btn-block">
        {t('login.submit')}
      </SubmitButton>
      <p className="muted small">{t('login.noAccount')}</p>
    </form>
  );
}
