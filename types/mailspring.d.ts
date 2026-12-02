// Loose typings for the modules Mailspring provides to plugins at runtime.
declare module 'mailspring-exports' {
  export const React: typeof import('react');
  export const ComponentRegistry: any;
  export const NativeNotifications: any;
  export const PreferencesUIStore: any;
  export const Actions: any;
  export const DatabaseStore: any;
  export const TaskFactory: any;
  export const Thread: any;
  export function getCurrentLocale(): string;
}

declare const AppEnv: any;

declare module 'mailspring-component-kit';
