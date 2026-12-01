// Loose typings for the modules Mailspring provides to plugins at runtime.
declare module 'mailspring-exports' {
  export const React: typeof import('react');
  export const ComponentRegistry: any;
  export const NativeNotifications: any;
  export function getCurrentLocale(): string;
}

declare const AppEnv: any;
