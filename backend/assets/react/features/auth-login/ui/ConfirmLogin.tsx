import {type FormEvent, useState} from 'react';
import {Link, useLocation} from 'react-router';
import {useSession} from '@/entities/session';
import {t} from '@/shared/i18n';
import {errorMessage} from '@/shared/lib/errors';
import {Alert, SubmitButton} from '@/shared/ui';

/**
 * Where the emailed link leads. It signs in on a click, not on opening: mail scanners open every link they see,
 * and a link works only once.
 */
export function ConfirmLogin() {
  const {login} = useSession();
  const {search} = useLocation();
  // Named on screen, so nobody enters another person's account through a link they were sent.
  const email = new URLSearchParams(search).get('user') ?? '';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // The page leaves by itself once there is a session (SignedInRedirect).
      await login(search);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  if (error) {
    return (
      <>
        <Alert kind="error">{error}</Alert>
        <Link className="btn btn-ghost btn-block" to="/login" replace>
          {t('login.another')}
        </Link>
      </>
    );
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="muted">{t('login.confirm', {email})}</p>
      <SubmitButton busy={busy} className="btn-block">
        {t('login.enter')}
      </SubmitButton>
    </form>
  );
}
