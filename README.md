# Sign-in Codes for Mailspring

A small Mailspring plugin for one-time sign-in codes received by email.

![Sign-in Codes in Mailspring: code pill in the thread list, copy button in the message header and on the notification](docs/preview.png)

<sub>Illustration with fictional senders.</sub>

- **Thread list:** a pill with the code appears before the subject for 15 minutes after the email arrives. One click copies it.
- **Message header:** a "Code 123456 · Copy" button in the header of the opened message. Shown dimmed once the code is probably expired.
- **Notifications:** new-mail notifications get a "Copy code 123456" button, in first position. The plugin adds the button to Mailspring's existing notification, so there is still one notification per email.

The copied code is removed from the clipboard after 90 seconds if it is still there.

Magic sign-in links are not handled (planned for a later version).

## Themes

The pill and the header button use the accent color of the active theme, so they follow light and dark themes.

Works great with the [Brume](https://github.com/AlexandreAgrn/mailspring-theme-brume) theme for Mailspring: fully compatible, the pill takes Brume's accent color.

## Privacy

Detection runs locally, on the subject and the text of the email. Codes are kept in memory only: nothing is written to disk, and nothing is stored in plugin metadata (which Mailspring syncs to its servers). The plugin makes no network requests.

Clipboard history tools (Maccy, Raycast, Windows clipboard history with Win+V) may still keep a copy of the code.

## Install

1. Download the latest release zip and unzip it, or clone this repository **without** running `npm install`.
2. In Mailspring: **Developer > Install a Plugin...**, then choose the folder.

Mailspring copies the folder into its `packages` directory and enables the plugin right away.

## Platform notes

- **macOS:** notification buttons are only visible when Mailspring notifications use the **Alerts** style (System Settings > Notifications > Mailspring). With **Banners**, the button is behind "Options" when hovering the notification.
- **Windows:** the button is added to Mailspring's toast. Windows 11 may also show its own "Copy" button for codes it detects.
- **Linux:** Mailspring does not show notification buttons on Linux. The pill and the header button still work.

## Settings

No settings screen yet. Values can be set in Mailspring's `config.json`, under `"sign-in-codes"`:

| Key | Default | Meaning |
| --- | --- | --- |
| `maxAgeMinutes` | `15` | How long the pill stays in the thread list after the email arrives. |
| `clearClipboardAfterSeconds` | `90` | Delay before emptying the clipboard if it still holds the code. `0` disables it. |
| `notificationAction` | `true` | Adds the "Copy code" button to notifications. |

## How detection works

`src/detector.ts` is a dependency-free module:

1. URLs and email addresses are blanked out.
2. The text must contain a keyword: verification, OTP, one-time, sign in, PIN, code... in English, French, German, Spanish, Italian, Chinese and Hebrew. Phrases such as "code promo", "postal code" or "code civil" do not count.
3. Candidates are 4 to 8 digits, or two groups of 3 to 4 digits ("123 456", "123-456"). Letter-and-digit codes ("AB12C") are only accepted right next to a word like "code" ("code is AB12C", "AB12C is your verification code").
4. Candidates are rejected when they look like a date, a time, an amount, a phone number, a postal code, a year, or a reference ("order #", "n°", "invoice", "card", "tracking"...).
5. The best candidate wins: tight phrasing first, then the closest and strongest keyword. A code found in the subject wins over one in the body.

## Development

```sh
npm install
npm test        # compiles to lib/ and runs the tests
```

Mailspring no longer compiles TypeScript at runtime, so the compiled `lib/` folder is committed. Run `npm run build` before committing a change.

Tests cover message shapes adapted from the [2FHey](https://github.com/SoFriendly/2fhey) parser tests (CC0 1.0), email-shaped cases with French, English and German traps, and three real emails with personal data removed.

## License

GPL-3.0, like Mailspring.
