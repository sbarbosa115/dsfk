import {useQuery} from '@tanstack/react-query';
import {useSession} from '@/entities/session';
import {fetchSettings, SETTINGS_KEY} from '@/entities/settings';
import {MailServerSection} from '@/features/mail-server-edit';
import {SettingsForm} from '@/features/settings-edit';
import {t} from '@/shared/i18n';
import {ErrorState, Loading, PageHeader} from '@/shared/ui';

export function SettingsPage() {
  const {user} = useSession();
  const settings = useQuery({queryKey: SETTINGS_KEY, queryFn: fetchSettings});

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />
      {settings.error ? (
        <ErrorState
          error={settings.error}
          onRetry={() => void settings.refetch()}
        />
      ) : settings.data ? (
        <div className="settings-sections">
          <SettingsForm initial={settings.data} />
          {user?.superAdmin && <MailServerSection />}
        </div>
      ) : (
        <Loading />
      )}
    </>
  );
}
