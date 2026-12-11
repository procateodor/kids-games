import type { UserActor } from '../../auth/actor';

/** Doc 16 §5: pure decisions. An adult reads and changes only their own account; ids from the client are never trusted. */
export const canReadSelf = (actor: UserActor, userId: string) => actor.userId === userId;
