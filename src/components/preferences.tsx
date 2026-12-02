import { React } from 'mailspring-exports';
import { CONFIG_ROOT, DEFAULTS, SettingKey, setSetting, setting, t } from '../settings';

const { useEffect, useState } = React;

// Mailspring's settings components (SettingsGroup, SettingsRow, Switch, TextSelect) give the
// tab the same look as the built-in preferences. Older Mailspring versions may not have all
// of them, so each one falls back to plain markup.
function kitComponent(name: string): any {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const kit = require('mailspring-component-kit');
    return kit[name] || null;
  } catch (err) {
    return null;
  }
}

const FallbackGroup = ({ heading, footnote, children }: any) => (
  <section className="sign-in-codes-prefs-group">
    {heading && <h6>{heading}</h6>}
    {children}
    {footnote && <p className="sign-in-codes-prefs-footnote">{footnote}</p>}
  </section>
);

const FallbackRow = ({ label, hint, children }: any) => (
  <div className="sign-in-codes-prefs-row">
    <div className="sign-in-codes-prefs-label">
      {label}
      {hint && <div className="sign-in-codes-prefs-hint">{hint}</div>}
    </div>
    {children}
  </div>
);

const FallbackSwitch = ({ checked, onChange, label }: any) => (
  <input type="checkbox" checked={!!checked} onChange={onChange} aria-label={label} />
);

const FallbackSelect = (props: any) => <select {...props} />;

interface Option {
  value: number;
  label: string;
}

function minutesOptions(): Option[] {
  return [5, 10, 15, 30, 60].map((m) => ({ value: m, label: t('minutes', String(m)) }));
}

function clearOptions(): Option[] {
  return [
    { value: 0, label: t('never') },
    { value: 30, label: t('seconds', '30') },
    { value: 60, label: t('seconds', '60') },
    { value: 90, label: t('seconds', '90') },
    { value: 120, label: t('minutes', '2') },
    { value: 300, label: t('minutes', '5') },
  ];
}

// Keeps a value set by hand in config.json visible in the list.
function withCurrent(options: Option[], current: number, format: (n: number) => string): Option[] {
  if (options.some((o) => o.value === current)) return options;
  return [...options, { value: current, label: format(current) }].sort((a, b) => a.value - b.value);
}

export default function SignInCodesPreferences() {
  const [, setTick] = useState(0);

  // The preferences container re-renders on config changes, but listening here too keeps the
  // tab correct if it is ever rendered elsewhere.
  useEffect(() => {
    const sub = AppEnv.config.onDidChange(CONFIG_ROOT, () => setTick((x) => x + 1));
    return () => sub && sub.dispose && sub.dispose();
  }, []);

  const Group = kitComponent('SettingsGroup') || FallbackGroup;
  const Row = kitComponent('SettingsRow') || FallbackRow;
  const Switch = kitComponent('Switch') || FallbackSwitch;
  const Select = kitComponent('TextSelect') || FallbackSelect;

  const toggle = (key: SettingKey) => () => setSetting(key, !setting(key) as any);
  const pick = (key: SettingKey) => (e: any) => {
    const n = parseInt(e.target.value, 10);
    setSetting(key, (Number.isFinite(n) ? n : DEFAULTS[key]) as any);
    if (e.target.blur) e.target.blur();
  };

  const maxAge = setting('maxAgeMinutes');
  const clearAfter = setting('clearClipboardAfterSeconds');
  const ages = withCurrent(minutesOptions(), maxAge, (n) => t('minutes', String(n)));
  const clears = withCurrent(clearOptions(), clearAfter, (n) => t('seconds', String(n)));

  return (
    <div className="container-sign-in-codes">
      <Group heading={t('prefsThreadList')}>
        <Row label={t('prefsMaxAge')} hint={t('prefsMaxAgeHint')}>
          <Select aria-label={t('prefsMaxAge')} value={String(maxAge)} onChange={pick('maxAgeMinutes')}>
            {ages.map((o) => (
              <option key={o.value} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </Select>
        </Row>
      </Group>

      <Group heading={t('prefsNotifications')}>
        <Row label={t('prefsNotificationAction')}>
          <Switch
            checked={setting('notificationAction')}
            onChange={toggle('notificationAction')}
            label={t('prefsNotificationAction')}
          />
        </Row>
        <Row label={t('prefsCopyAndArchive')} hint={t('prefsCopyAndArchiveHint')}>
          <Switch
            checked={setting('copyAndArchive')}
            onChange={toggle('copyAndArchive')}
            label={t('prefsCopyAndArchive')}
          />
        </Row>
      </Group>

      <Group heading={t('prefsClipboard')} footnote={t('prefsPrivacy')}>
        <Row label={t('prefsClear')} hint={t('prefsClearHint')}>
          <Select
            aria-label={t('prefsClear')}
            value={String(clearAfter)}
            onChange={pick('clearClipboardAfterSeconds')}
          >
            {clears.map((o) => (
              <option key={o.value} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </Select>
        </Row>
      </Group>
    </div>
  );
}

SignInCodesPreferences.displayName = 'SignInCodesPreferences';
