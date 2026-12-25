/**
 * The games' addresses (D-128; in one place since D-143). Plain strings and small functions that bring no code along,
 * so any layer may use them. Pages end in a slash, as GitHub Pages serves them.
 */
import type { Difficulty } from './kit/types';

/** The hub: every game as a card. */
export const GAMES_PATH = '/jocuri/';
/** The week's league and today's quests, each a page of its own beside the games (D-128). */
export const LEAGUE_PATH = '/jocuri/clasament/';
export const QUESTS_PATH = '/jocuri/misiuni/';
/** The child's own page: their character, their card, what they gathered. */
export const PROFILE_PATH = '/jocuri/profil/';

/** A game's own page: its path of levels, its endless mode and its progress. */
export const gamePath = (slug: string) => `/jocuri/${slug}/`;
/** The route of a level, and of an endless run. */
export const playLevelPath = (slug: string, levelId: string) => `/joaca/${slug}/nivel/${levelId}`;
export const playEndlessPath = (slug: string, difficulty: Difficulty) => `/joaca/${slug}/fara-sfarsit/${difficulty}`;
