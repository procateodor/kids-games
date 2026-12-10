import 'i18next';
import type roCommon from './locales/ro/common.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: { common: typeof roCommon };
  }
}
