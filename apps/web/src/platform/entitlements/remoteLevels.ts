/**
 * Plus levels (doc 18 §6): fetched from the API with the session's cookie and kept in a cache of their own,
 * `poiana-plus-v1`, which the service worker never touches (the offline pack fills it). The games that played them
 * were removed; the new games will read levels from here again.
 */
export const PLUS_CACHE = 'poiana-plus-v1';
export const levelUrl = (gameId: string, levelId: string) => `/api/v1/content/levels/${encodeURIComponent(gameId)}/${encodeURIComponent(levelId)}`;

export async function fetchPlus(url: string): Promise<Response> {
  return fetch(url, { credentials: 'same-origin', headers: { 'X-Client-Version': __APP_RELEASE__ } });
}
