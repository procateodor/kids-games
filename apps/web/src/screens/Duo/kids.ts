import { create } from 'zustand';
import { avatarOf } from '@/avatar/store';
import type { NickName } from '@/avatar/names';
import type { Look } from '@/avatar/types';
import { useSettings } from '@/platform/settings/settingsStore';
import { family } from '@/platform/storage/family';
import { who as here } from '@/platform/storage/who';
import type { CharacterId } from '@poiana/ui';
import type { Kid, KidWho, Who } from './store';

/** A child of the device as they stood when they were last read: what they are called and drawn by. */
export interface Child extends Kid { face: CharacterId; look: Look | null; name: NickName | null }

/**
 * The children of the device as „În doi” seats them (storage/family.ts, avatar/store.ts): read, and never written. It is
 * a copy, so that nobody changes in the middle of a match, whatever another tab does to the family meanwhile.
 */
export const useKids = create<{ kids: readonly Child[] }>(() => ({ kids: [] }));
export const kidOf = (who: Who): Child | undefined => useKids.getState().kids.find((k) => k.who === who);

/** A class sits down as the friends: the children of the family whose device it is are nobody's to choose there. */
const listed = () => (useSettings.getState().classroomMode ? [] : family().kids);

/** Whether the wardrobe is needed at all: a child of the device has made a character. */
export const anyMade = (): boolean => listed().some((k) => avatarOf(k.id).look);

/**
 * Reads them, the one who plays on this page first. A child is their own character, or, until they make one (and if the
 * wardrobe could not come: `drawn`), the friend their parent chose for them.
 */
export function readKids(drawn: boolean): readonly Child[] {
  const kids = listed().map(({ id, face }): Child => {
    const { look, name } = avatarOf(id);
    return { id, face, look, name, who: look && drawn ? `kid:${id}` satisfies KidWho : face };
  }).sort((a, b) => Number(b.id === here) - Number(a.id === here));
  useKids.setState({ kids });
  return kids;
}
