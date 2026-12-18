import 'i18next';
import type { RoResources } from './index';
import type roAccount from './locales/ro/platform/account.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    /** The games' namespaces, plus `account`, which the adult area loads on demand. */
    resources: RoResources & { account: typeof roAccount };
  }
}
