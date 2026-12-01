import { React } from 'mailspring-exports';
import { detectCached } from '../cache';
import { setting, t } from '../settings';
import { useCopy } from './use-copy';

const { useEffect, useState } = React;

const MAX_TIMEOUT = 2 ** 31 - 1;

function latestMessage(thread: any): any {
  const messages = (thread && thread.__messages) || [];
  let latest = null;
  for (const m of messages) {
    if (!m || m.draft) continue;
    if (!latest || (m.date && latest.date && new Date(m.date) > new Date(latest.date))) latest = m;
  }
  return latest;
}

/**
 * Pill shown before the subject in the thread list (role "Thread:MailLabel").
 * That role is also rendered in the message view title, where `messages` is set:
 * the pill is skipped there because the message header has its own button.
 */
export default function SignInCodeChip({ thread, messages }: { thread: any; messages?: any[] }) {
  const [, setTick] = useState(0);

  const inThreadList = !messages;
  const message = inThreadList ? latestMessage(thread) : null;
  const received = (message && message.date) || (thread && thread.lastMessageReceivedTimestamp);
  const expiresAt = received ? new Date(received).getTime() + setting('maxAgeMinutes') * 60000 : 0;
  const fresh = inThreadList && !!thread && expiresAt > Date.now();
  const snippet = (message && message.snippet) || (thread && thread.snippet) || '';

  const match = fresh
    ? detectCached(`chip:${message ? message.id : thread.id}:${thread.subject || ''}:${snippet}`, () => ({
        subject: thread.subject,
        text: snippet,
      }))
    : null;
  const matchedCode = match ? match.code : null;
  const [copyState, onClick] = useCopy(matchedCode);

  // Re-render when the pill expires, so it disappears without waiting for another update.
  useEffect(() => {
    if (!matchedCode) return undefined;
    const delay = expiresAt - Date.now();
    if (delay <= 0) return undefined;
    const id = setTimeout(() => setTick((x) => x + 1), Math.min(delay + 500, MAX_TIMEOUT));
    return () => clearTimeout(id);
  }, [matchedCode, expiresAt]);

  if (!matchedCode) return null;

  const stop = (e: any) => e.stopPropagation();
  const label =
    copyState === 'copied' ? `✓ ${t('copied')}` : copyState === 'failed' ? t('failed') : matchedCode;

  return (
    <span
      className={`sign-in-code-chip is-${copyState}`}
      title={t('chipTitle')}
      role="button"
      onClick={onClick}
      onMouseDown={stop}
      onMouseUp={stop}
      onDoubleClick={stop}
    >
      {/* Keeps the pill width stable while the label changes. */}
      <span className="sign-in-code-sizer" aria-hidden="true">
        {matchedCode}
      </span>
      <span className="sign-in-code-text">{label}</span>
    </span>
  );
}

SignInCodeChip.displayName = 'SignInCodeChip';
