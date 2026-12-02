"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SignInCodesPreferences;
const mailspring_exports_1 = require("mailspring-exports");
const settings_1 = require("../settings");
const { useEffect, useState } = mailspring_exports_1.React;
// Mailspring's settings components (SettingsGroup, SettingsRow, Switch, TextSelect) give the
// tab the same look as the built-in preferences. Older Mailspring versions may not have all
// of them, so each one falls back to plain markup.
function kitComponent(name) {
    try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const kit = require('mailspring-component-kit');
        return kit[name] || null;
    }
    catch (err) {
        return null;
    }
}
const FallbackGroup = ({ heading, footnote, children }) => (mailspring_exports_1.React.createElement("section", { className: "sign-in-codes-prefs-group" },
    heading && mailspring_exports_1.React.createElement("h6", null, heading),
    children,
    footnote && mailspring_exports_1.React.createElement("p", { className: "sign-in-codes-prefs-footnote" }, footnote)));
const FallbackRow = ({ label, hint, children }) => (mailspring_exports_1.React.createElement("div", { className: "sign-in-codes-prefs-row" },
    mailspring_exports_1.React.createElement("div", { className: "sign-in-codes-prefs-label" },
        label,
        hint && mailspring_exports_1.React.createElement("div", { className: "sign-in-codes-prefs-hint" }, hint)),
    children));
const FallbackSwitch = ({ checked, onChange, label }) => (mailspring_exports_1.React.createElement("input", { type: "checkbox", checked: !!checked, onChange: onChange, "aria-label": label }));
const FallbackSelect = (props) => mailspring_exports_1.React.createElement("select", { ...props });
function minutesOptions() {
    return [5, 10, 15, 30, 60].map((m) => ({ value: m, label: (0, settings_1.t)('minutes', String(m)) }));
}
function clearOptions() {
    return [
        { value: 0, label: (0, settings_1.t)('never') },
        { value: 30, label: (0, settings_1.t)('seconds', '30') },
        { value: 60, label: (0, settings_1.t)('seconds', '60') },
        { value: 90, label: (0, settings_1.t)('seconds', '90') },
        { value: 120, label: (0, settings_1.t)('minutes', '2') },
        { value: 300, label: (0, settings_1.t)('minutes', '5') },
    ];
}
// Keeps a value set by hand in config.json visible in the list.
function withCurrent(options, current, format) {
    if (options.some((o) => o.value === current))
        return options;
    return [...options, { value: current, label: format(current) }].sort((a, b) => a.value - b.value);
}
function SignInCodesPreferences() {
    const [, setTick] = useState(0);
    // The preferences container re-renders on config changes, but listening here too keeps the
    // tab correct if it is ever rendered elsewhere.
    useEffect(() => {
        const sub = AppEnv.config.onDidChange(settings_1.CONFIG_ROOT, () => setTick((x) => x + 1));
        return () => sub && sub.dispose && sub.dispose();
    }, []);
    const Group = kitComponent('SettingsGroup') || FallbackGroup;
    const Row = kitComponent('SettingsRow') || FallbackRow;
    const Switch = kitComponent('Switch') || FallbackSwitch;
    const Select = kitComponent('TextSelect') || FallbackSelect;
    const toggle = (key) => () => (0, settings_1.setSetting)(key, !(0, settings_1.setting)(key));
    const pick = (key) => (e) => {
        const n = parseInt(e.target.value, 10);
        (0, settings_1.setSetting)(key, (Number.isFinite(n) ? n : settings_1.DEFAULTS[key]));
        if (e.target.blur)
            e.target.blur();
    };
    const maxAge = (0, settings_1.setting)('maxAgeMinutes');
    const clearAfter = (0, settings_1.setting)('clearClipboardAfterSeconds');
    const ages = withCurrent(minutesOptions(), maxAge, (n) => (0, settings_1.t)('minutes', String(n)));
    const clears = withCurrent(clearOptions(), clearAfter, (n) => (0, settings_1.t)('seconds', String(n)));
    return (mailspring_exports_1.React.createElement("div", { className: "container-sign-in-codes" },
        mailspring_exports_1.React.createElement(Group, { heading: (0, settings_1.t)('prefsThreadList') },
            mailspring_exports_1.React.createElement(Row, { label: (0, settings_1.t)('prefsMaxAge'), hint: (0, settings_1.t)('prefsMaxAgeHint') },
                mailspring_exports_1.React.createElement(Select, { "aria-label": (0, settings_1.t)('prefsMaxAge'), value: String(maxAge), onChange: pick('maxAgeMinutes') }, ages.map((o) => (mailspring_exports_1.React.createElement("option", { key: o.value, value: String(o.value) }, o.label)))))),
        mailspring_exports_1.React.createElement(Group, { heading: (0, settings_1.t)('prefsNotifications') },
            mailspring_exports_1.React.createElement(Row, { label: (0, settings_1.t)('prefsNotificationAction') },
                mailspring_exports_1.React.createElement(Switch, { checked: (0, settings_1.setting)('notificationAction'), onChange: toggle('notificationAction'), label: (0, settings_1.t)('prefsNotificationAction') })),
            mailspring_exports_1.React.createElement(Row, { label: (0, settings_1.t)('prefsCopyAndArchive'), hint: (0, settings_1.t)('prefsCopyAndArchiveHint') },
                mailspring_exports_1.React.createElement(Switch, { checked: (0, settings_1.setting)('copyAndArchive'), onChange: toggle('copyAndArchive'), label: (0, settings_1.t)('prefsCopyAndArchive') }))),
        mailspring_exports_1.React.createElement(Group, { heading: (0, settings_1.t)('prefsClipboard'), footnote: (0, settings_1.t)('prefsPrivacy') },
            mailspring_exports_1.React.createElement(Row, { label: (0, settings_1.t)('prefsClear'), hint: (0, settings_1.t)('prefsClearHint') },
                mailspring_exports_1.React.createElement(Select, { "aria-label": (0, settings_1.t)('prefsClear'), value: String(clearAfter), onChange: pick('clearClipboardAfterSeconds') }, clears.map((o) => (mailspring_exports_1.React.createElement("option", { key: o.value, value: String(o.value) }, o.label))))))));
}
SignInCodesPreferences.displayName = 'SignInCodesPreferences';
