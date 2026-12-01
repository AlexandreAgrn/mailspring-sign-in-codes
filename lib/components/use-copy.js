"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useCopy = useCopy;
const mailspring_exports_1 = require("mailspring-exports");
const clipboard_1 = require("../clipboard");
const { useEffect, useRef, useState } = mailspring_exports_1.React;
/** Copy action with a short visual confirmation (or failure) state. */
function useCopy(code) {
    const [state, setState] = useState('idle');
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    useEffect(() => {
        if (state === 'idle')
            return undefined;
        const id = setTimeout(() => setState('idle'), state === 'copied' ? 1800 : 3000);
        return () => clearTimeout(id);
    }, [state]);
    const onClick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!code)
            return;
        (0, clipboard_1.copyCode)(code).then((ok) => {
            if (mounted.current)
                setState(ok ? 'copied' : 'failed');
        });
    };
    return [state, onClick];
}
