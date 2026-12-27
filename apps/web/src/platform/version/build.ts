/**
 * The name of the build this page came from: the time it was made. It stands in the page's head (build/offlineCopy.ts), not
 * in the code, where it made every file new at each publish.
 */
export const BUILD: string = (typeof document !== 'undefined' && document.querySelector<HTMLMetaElement>('meta[name="poiana-build"]')?.content) || 'dev';
