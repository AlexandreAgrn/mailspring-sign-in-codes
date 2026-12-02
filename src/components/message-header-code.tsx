import { React } from 'mailspring-exports';
import { detectCached } from '../cache';
import { htmlToText } from '../html-to-text';
import { archiveThread } from '../archive';
import { copyCode } from '../clipboard';
import { setting, t } from '../settings';
import { useCopy } from './use-copy';

const { useState } = React;

/** Copy button in the header of an opened message (role "MessageHeaderStatus"). */
export default function SignInCodeHeader({ message }: { message: any }) {
  const usable = !!message && !message.draft;
  const body: string = (usable && message.body) || '';
  const match = usable
    ? detectCached(`header:${message.id}:${body.length}:${message.snippet || ''}`, () => ({
        subject: message.subject,
        text: body ? (message.plaintext ? body : htmlToText(body)) : message.snippet,
      }))
    : null;
  const code = match ? match.code : null;
  const [copyState, onClick] = useCopy(code);
  const [archiveState, setArchiveState] = useState<'idle' | 'busy' | 'failed'>('idle');

  if (!code) return null;

  const date = message.date ? new Date(message.date).getTime() : 0;
  const expired = !!date && Date.now() - date > setting('maxAgeMinutes') * 60000;
  const action =
    copyState === 'copied' ? `✓ ${t('copied')}` : copyState === 'failed' ? t('failed') : t('copy');
  const withArchive = setting('copyAndArchive') && !!message.threadId;

  const onCopyAndArchive = (e: any) => {
    e.stopPropagation();
    e.preventDefault();
    if (archiveState === 'busy') return;
    setArchiveState('busy');
    copyCode(code)
      .then((ok) => (ok ? archiveThread(message.threadId) : false))
      .then((ok) => setArchiveState(ok ? 'idle' : 'failed'));
  };

  return (
    <div
      className={`sign-in-code-header is-${copyState}${expired ? ' expired' : ''}`}
      title={expired ? t('expired') : t('chipTitle')}
      role="button"
      onClick={onClick}
    >
      <span className="sign-in-code-label">{t('header')}</span>
      <span className="sign-in-code-value">{code}</span>
      <span className="sign-in-code-action">{action}</span>
      {withArchive && (
        <span
          className={`sign-in-code-action sign-in-code-archive is-${archiveState}`}
          role="button"
          onClick={onCopyAndArchive}
        >
          {archiveState === 'failed' ? t('failed') : t('copyAndArchive')}
        </span>
      )}
    </div>
  );
}

SignInCodeHeader.displayName = 'SignInCodeHeader';
