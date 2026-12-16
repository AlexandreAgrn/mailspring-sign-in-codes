<h1 align="center">Sign-in Codes for Mailspring</h1>

<p align="center">
  One-time sign-in codes from your email, one click away in <a href="https://getmailspring.com">Mailspring</a>, the open-source email client (<a href="https://github.com/Foundry376/Mailspring">source on GitHub</a>).
</p>

<p align="center">
  <a href="https://github.com/AlexandreAgrn/mailspring-sign-in-codes/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/AlexandreAgrn/mailspring-sign-in-codes?color=5558c8&label=release"></a>
  <img alt="Ready for Mailspring 2" src="https://img.shields.io/badge/Mailspring-2.0%20ready-f0937a">
  <a href="LICENSE.md"><img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-2e7a55"></a>
</p>

![Sign-in Codes in Mailspring: code pill in the thread list, Copy button in the message header and on the notification](docs/preview.png)

<sub>Illustration with fictional senders.</sub>

## ✨ What it does

- **Thread list:** a pill with the code appears before the subject for 15 minutes after the email arrives. One click copies it, and the pill turns green with "Copied".
- **Message header:** a "Code 123456" button with "Copy" in the header of the opened message. It is dimmed once the code has probably expired.
- **Notifications:** new-mail notifications get a "Copy code 123456" button, in first position. The button is added to Mailspring's own notification, so there is still one notification per email. Calendar alerts and open-tracking notifications are left as they are.
- **Copy and archive (optional, off by default):** a second button, on the notification and in the message header, copies the code, marks the email as read and archives it.
- **Clipboard:** the copied code is removed from the clipboard after 90 seconds if it is still there.

The pill and the header button use the accent color of the active theme, so they follow light and dark themes.

## 📦 Install

1. Download `sign-in-codes-vX.Y.Z.zip` from the [latest release](https://github.com/AlexandreAgrn/mailspring-sign-in-codes/releases/latest) and unzip it, or clone this repository **without** running `npm install`.
2. In Mailspring: **Developer > Install a Plugin...**, then choose the `sign-in-codes` folder.
3. **Quit Mailspring completely (Cmd+Q) and relaunch it.**

Mailspring copies the folder into its `packages` folder and enables the plugin.

To update, repeat steps 2 and 3: installing a new version replaces the previous one.

To remove the plugin, quit Mailspring, then delete the `sign-in-codes` folder from Mailspring's `packages` folder:

| System | Folder |
| --- | --- |
| macOS | `~/Library/Application Support/Mailspring/packages` |
| Windows | `%APPDATA%\Mailspring\packages` |
| Linux | `~/.config/Mailspring/packages` |

Built and tested on Mailspring 2.0.2 on macOS. Version 0.2.0 was tested on Mailspring 1.26, and later versions keep its 1.x code paths.

## Platform notes

- **macOS:** notification buttons are only visible when Mailspring notifications use the **Alerts** style (System Settings > Notifications > Mailspring). With **Banners**, the button is behind "Options" when hovering the notification.
- **Windows:** the button is added to Mailspring's toast. Windows 11 may also show its own "Copy" button for codes it detects. Not tested yet: feedback welcome.
- **Linux:** Mailspring does not show notification buttons on Linux. The pill and the header button still work.

## ⚙️ Settings

Open **Preferences > Sign-in Codes**:

![Preferences > Sign-in Codes: thread list delay, Copy button on notifications, optional Copy and archive button, clipboard delay](docs/settings.png)

<sub>Illustration of the preferences page.</sub>

| Setting | Default | Meaning |
| --- | --- | --- |
| Show the code before the subject for | 15 min | How long the pill stays in the thread list after the email arrives. |
| Copy button on notifications | On | Adds the "Copy code" button to new-mail notifications. |
| Copy and archive button | Off | Adds a button that copies the code, marks the email as read and archives it. |
| Empty the clipboard after | 90 s | Only if the clipboard still holds the copied code. "Never" turns it off. |

The values are stored in Mailspring's `config.json`, under `"sign-in-codes"` (`maxAgeMinutes`, `notificationAction`, `copyAndArchive`, `clearClipboardAfterSeconds`). A value set by hand there shows up in the preferences.

## 🔒 Privacy

Detection runs locally, on the subject and the text of the email. Codes are kept in memory only: nothing is written to disk, and nothing is stored in plugin metadata (which Mailspring syncs to its servers). The plugin makes no network requests.

Clipboard history tools (Maccy, Raycast, Windows clipboard history with Win+V) may still keep a copy of the code.

## How detection works

`src/detector.ts` is a dependency-free module:

1. URLs and email addresses are blanked out.
2. The text must contain a keyword: verification, OTP, one-time, sign in, PIN, code... in English, French, German, Spanish, Italian, Chinese and Hebrew. Phrases such as "code promo", "postal code" or "code civil", and the regulator lines of bank footers ("authorised by the", "regulated by the"), do not count.
3. Candidates are 4 to 8 digits, or two groups of 3 to 4 digits ("123 456", "123-456"). Letter-and-digit codes ("AB12C") are only accepted right next to a word like "code" ("code is AB12C", "AB12C is your verification code").
4. Candidates are rejected when they look like a date, a time, an amount, a phone number, a year, a postal code (including with a country prefix, such as "LT-08130"), a number in a postal or registered address, or a reference ("order #", "n°", "invoice", "card", "tracking"...).
5. The best candidate wins: tight phrasing first, then the closest and strongest keyword. A code found in the subject wins over one in the body.

## Known limitations

- Magic sign-in links are not handled (planned for a later version).
- An email with none of the keywords above gets no code, and letter-and-digit codes need the word "code" right next to them: the plugin prefers missing a code to offering the wrong number.
- Notification buttons depend on the system: see Platform notes.

## 🎨 Companion theme: Brume

<p align="center">
  <a href="https://github.com/AlexandreAgrn/mailspring-theme-brume"><img src="https://raw.githubusercontent.com/AlexandreAgrn/mailspring-theme-brume/main/screenshots/brume.png" alt="Brume for Mailspring: navigation rail, thread list and a conversation" width="80%"></a>
</p>

[Brume](https://github.com/AlexandreAgrn/mailspring-theme-brume) is a light, pastel theme for Mailspring, in two variants, ready for Mailspring 2. Sign-in Codes is fully compatible: the pill takes Brume's accent color.

## 🛠️ Development

```sh
npm install
npm test        # compiles to lib/ and runs the tests
```

Mailspring no longer compiles TypeScript at runtime, so the compiled `lib/` folder is committed. Run `npm run build` before committing a change.

Tests cover message shapes adapted from the [2FHey](https://github.com/SoFriendly/2fhey) parser tests (CC0 1.0), email-shaped cases with French, English and German traps, and real emails with personal data removed.

## 💬 Feedback

A code that was missed, or a number offered that was not a code? [Open an issue](https://github.com/AlexandreAgrn/mailspring-sign-in-codes/issues) with the sender type and the relevant sentence, with personal data removed: each case becomes a test before it is fixed.

## License

GPL-3.0, like Mailspring.
