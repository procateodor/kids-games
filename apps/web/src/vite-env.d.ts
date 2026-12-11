/// <reference types="vite/client" />
declare const __APP_BUILD__: string;
declare const __APP_RELEASE__: string;
interface ImportMetaEnv { readonly VITE_PLATFORM: 'on' | 'off'; readonly VITE_SENTRY_DSN_WEB?: string }
