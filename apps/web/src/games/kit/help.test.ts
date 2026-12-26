import { expect, it } from 'vitest';
import { chances } from './help';

// (how much help a level has is its record's: platform/gamification/__tests__/hearts.test.ts)
it('the help is so many more chances', () => expect(chances(2)).toEqual(['chance', 'chance']));
