export class LevelNotFoundError extends Error {
  constructor(readonly gameId: string, readonly levelId: string) { super(`level not found: ${gameId}/${levelId}`); }
}
export class LevelInvalidError extends Error {
  constructor(readonly levelId: string, readonly problems: string[]) { super(`level invalid: ${levelId}: ${problems.join('; ')}`); }
}
/** Raised by the remote source for a plus level without a plan, or not downloaded and offline (doc 05 §14). */
export class LevelLockedError extends Error {
  constructor(readonly levelId: string, readonly reason: 'no-plan' | 'offline') { super(`level locked: ${levelId} (${reason})`); }
}
export class EngineNotFoundError extends Error {}
