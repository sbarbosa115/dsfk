import {useQuery} from '@tanstack/react-query';
import {useSession} from '@/entities/session';
import {fetchSettings, SETTINGS_KEY} from '@/entities/settings';
import {MailServerSection} from '@/features/mail-server-edit';
import {SettingsForm} from '@/features/settings-edit';
import {t} from '@/shared/i18n';
import {useTabParam} from '@/shared/lib/forms';
import {ErrorState, Loading, PageHeader, TabPanel, Tabs} from '@/shared/ui';

type Tab = 'general' | 'mail';
const TABS: readonly Tab[] = ['general', 'mail'];

export function SettingsPage() {
  const {user} = useSession();

  return (
    <>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />
      {/* An ordinary admin only has the general values: no tabs for a single view. */}
      {user?.superAdmin ? <SettingsTabs /> : <GeneralSettings />}
    </>
  );
}

function SettingsTabs() {
  const [tab, setTab] = useTabParam(TABS);

  return (
    <>
      <Tabs
        id="settings"
        variant="page"
        label={t('settings.title')}
        value={tab}
        onChange={setTab}
        options={[
          {
            value: 'general',
            label: t('settings.tabs.general'),
            icon: 'settings',
          },
          {value: 'mail', label: t('settings.tabs.mail'), icon: 'inbox'},
        ]}
      />
      <TabPanel id="settings" value={tab}>
        {/* Hidden, not removed: what was typed and not saved is still there on coming back. */}
        <div hidden={tab !== 'general'}>
          <GeneralSettings />
        </div>
        <div hidden={tab !== 'mail'}>
          <MailServerSection />
        </div>
      </TabPanel>
    </>
  );
}

function GeneralSettings() {
  const settings = useQuery({queryKey: SETTINGS_KEY, queryFn: fetchSettings});

  if (settings.error) {
    return (
      <ErrorState
        error={settings.error}
        onRetry={() => void settings.refetch()}
      />
    );
  }

  return settings.data ? <SettingsForm initial={settings.data} /> : <Loading />;
}
