import { React } from 'mailspring-exports';
import { copyCode } from '../clipboard';

const { useEffect, useRef, useState } = React;

export type CopyState = 'idle' | 'copied' | 'failed';

/** Copy action with a short visual confirmation (or failure) state. */
export function useCopy(code: string | null): [CopyState, (e: any) => void] {
  const [state, setState] = useState<CopyState>('idle');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (state === 'idle') return undefined;
    const id = setTimeout(() => setState('idle'), state === 'copied' ? 1800 : 3000);
    return () => clearTimeout(id);
  }, [state]);

  const onClick = (e: any) => {
    e.stopPropagation();
    e.preventDefault();
    if (!code) return;
    copyCode(code).then((ok) => {
      if (mounted.current) setState(ok ? 'copied' : 'failed');
    });
  };

  return [state, onClick];
}
