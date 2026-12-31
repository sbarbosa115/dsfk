import {useQuery, useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import {
  fetchMailServer,
  MAIL_SERVER_KEY,
  type MailEncryption,
  type MailServer,
  removeMailServer,
  saveMailServer,
  sendTestEmail,
} from '@/entities/settings';
import {ApiError} from '@/shared/api';
import {t} from '@/shared/i18n';
import {errorMessage} from '@/shared/lib/errors';
import {useForm, useSubmit} from '@/shared/lib/forms';
import {
  ActionButton,
  Alert,
  ConfirmModal,
  ErrorState,
  Field,
  Loading,
  SubmitButton,
} from '@/shared/ui';

/** Each kind of connection with its usual port. */
const PORTS: Record<MailEncryption, string> = {
  SSL: '465',
  STARTTLS: '587',
  NONE: '25',
};

function toForm(server: MailServer) {
  return {
    host: server.host ?? '',
    encryption: server.encryption ?? 'SSL',
    port: String(server.port ?? PORTS.SSL),
    username: server.username ?? '',
    password: '',
    fromAddress: server.fromAddress ?? '',
    fromName: server.fromName ?? t('app.name'),
  };
}

function testError(error: unknown): string {
  return error instanceof ApiError && error.code === 'mail_test_failed'
    ? t('settings.mail.testFailed', {detail: String(error.data['detail'])})
    : errorMessage(error);
}

/** The SMTP server that sends the app's emails. Super admins only. */
export function MailServerSection() {
  const server = useQuery({
    queryKey: MAIL_SERVER_KEY,
    queryFn: fetchMailServer,
  });

  return (
    <section className="card settings-section" aria-labelledby="mail-title">
      <h2 id="mail-title">{t('settings.mail.title')}</h2>
      <p className="muted">{t('settings.mail.intro')}</p>
      {server.error ? (
        <ErrorState
          error={server.error}
          onRetry={() => void server.refetch()}
        />
      ) : server.data ? (
        <MailServerForm server={server.data} />
      ) : (
        <Loading />
      )}
    </section>
  );
}

function MailServerForm({server}: {server: MailServer}) {
  const queryClient = useQueryClient();
  const form = useForm(toForm(server));
  const submit = useSubmit();
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const removal = useSubmit();
  const {values} = form;
  const unsaved = JSON.stringify(values) !== JSON.stringify(toForm(server));

  const show = (next: MailServer, message: string) => {
    queryClient.setQueryData(MAIL_SERVER_KEY, next);
    form.setValues(toForm(next));
    setNotice(message);
  };

  const clear = () => {
    setNotice(null);
    setProblem(null);
  };

  const onSave = async () => {
    clear();
    const result = await submit.run(() =>
      saveMailServer({
        ...values,
        host: values.host.trim(),
        username: values.username.trim(),
        fromAddress: values.fromAddress.trim(),
        port: Number(values.port),
      }),
    );
    if (result.ok) {
      show(result.value, t('common.saved'));
    }
  };

  const onTest = async () => {
    clear();
    setTesting(true);
    try {
      const {sentTo} = await sendTestEmail();
      setNotice(t('settings.mail.testSent', {email: sentTo}));
    } catch (error) {
      setProblem(testError(error));
    } finally {
      setTesting(false);
    }
  };

  const onRemove = async () => {
    clear();
    const result = await removal.run(removeMailServer);
    if (result.ok) {
      setRemoving(false);
      submit.reset();
      show(result.value, t('settings.mail.removed'));
    }
  };

  const onEncryption = (encryption: MailEncryption) => {
    // The port follows, unless it is one of their own.
    if (Object.values(PORTS).includes(values.port)) {
      form.set('port', PORTS[encryption]);
    }
    form.set('encryption', encryption);
  };

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void onSave();
        }}
      >
        {!server.configured && (
          <Alert kind="info">{t('settings.mail.notConfigured')}</Alert>
        )}
        <Alert kind="success">{notice}</Alert>
        <Alert kind="error">{submit.formError ?? problem}</Alert>
        <Field
          label={t('settings.mail.host')}
          hint={t('settings.mail.hostHint')}
          error={submit.errors['host']}
        >
          <input autoComplete="off" spellCheck={false} {...form.bind('host')} />
        </Field>
        <Field
          label={t('settings.mail.encryption')}
          error={submit.errors['encryption']}
        >
          <select
            value={values.encryption}
            onChange={(event) =>
              onEncryption(event.target.value as MailEncryption)
            }
          >
            {(Object.keys(PORTS) as MailEncryption[]).map((encryption) => (
              <option key={encryption} value={encryption}>
                {t(`settings.mail.encryptions.${encryption}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('settings.mail.port')} error={submit.errors['port']}>
          <input
            type="number"
            min={1}
            max={65535}
            className="settings-number"
            {...form.bind('port')}
          />
        </Field>
        <Field
          label={t('settings.mail.username')}
          hint={t('settings.mail.usernameHint')}
          error={submit.errors['username']}
        >
          <input
            autoComplete="off"
            spellCheck={false}
            {...form.bind('username')}
          />
        </Field>
        <Field
          label={t('settings.mail.password')}
          hint={server.hasPassword ? t('settings.mail.passwordKept') : null}
          error={submit.errors['password']}
        >
          <input
            type="password"
            autoComplete="new-password"
            {...form.bind('password')}
          />
        </Field>
        <Field
          label={t('settings.mail.fromAddress')}
          hint={t('settings.mail.fromAddressHint')}
          error={submit.errors['fromAddress']}
        >
          <input type="email" {...form.bind('fromAddress')} />
        </Field>
        <Field
          label={t('settings.mail.fromName')}
          error={submit.errors['fromName']}
        >
          <input {...form.bind('fromName')} />
        </Field>
        {unsaved && <p className="muted">{t('settings.mail.testUnsaved')}</p>}
        <div className="form-actions">
          {server.configured && (
            <ActionButton
              action="danger"
              size="md"
              onClick={() => setRemoving(true)}
            >
              {t('settings.mail.remove')}
            </ActionButton>
          )}
          <ActionButton
            action="contact"
            size="md"
            busy={testing}
            disabled={unsaved}
            onClick={() => void onTest()}
          >
            {t('settings.mail.test')}
          </ActionButton>
          <SubmitButton busy={submit.busy} />
        </div>
      </form>
      {removing && (
        <ConfirmModal
          title={t('settings.mail.removeTitle')}
          confirmLabel={t('settings.mail.remove')}
          busy={removal.busy}
          error={removal.formError}
          onConfirm={() => void onRemove()}
          onClose={() => setRemoving(false)}
        >
          {t('settings.mail.removeHelp')}
        </ConfirmModal>
      )}
    </>
  );
}
