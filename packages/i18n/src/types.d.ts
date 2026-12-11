import 'i18next';
import type { roResources } from './index';
import type roAccount from './locales/ro/platform/account.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    /** Bundled namespaces, plus `account`, which the adult area loads on demand. */
    resources: typeof roResources & { account: typeof roAccount };
  }
}
