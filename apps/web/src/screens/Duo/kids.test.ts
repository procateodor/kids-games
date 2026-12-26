import { afterEach, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import * as family from '@/platform/storage/family';
import { anyMade, kidOf, readKids } from './kids';
import { facesOf, rowOf, useDuo } from './store';
import { CHARACTER_IDS } from '@poiana/ui';

afterEach(() => { useSettings.getState().set('classroomMode', false); });

it('in class the family’s children are not offered: only the friends, on both sides', () => {
  const kid = family.addKid('oac') as { id: string };
  localStorage.setItem(`poiana.avatar.v1@${kid.id}`, JSON.stringify({ state: { look: { pieces: { kind: 'elephant' } }, name: { noun: 'elephant', word: 'merry' } }, version: 1 }));
  expect([readKids(true).map((k) => k.who), anyMade()]).toEqual([['tup', `kid:${kid.id}`], true]);
  useSettings.getState().set('classroomMode', true);
  const kids = readKids(true);
  expect([kids, anyMade(), kidOf(`kid:${kid.id}`)]).toEqual([[], false, undefined]);
  expect([rowOf(kids, 'left'), rowOf(kids, 'right')]).toEqual([CHARACTER_IDS, CHARACTER_IDS]);
  expect(facesOf({ ...useDuo.getState(), first: kid.id, second: kid.id }, kids)).toEqual({ left: 'tup', right: 'martinel' });
});
