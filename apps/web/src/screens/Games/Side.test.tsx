import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { emptyData } from '@/platform/gamification';
import { AchievementGrid } from './Side';
import { GAMES_STRINGS } from './strings';

describe('the achievements', () => {
  it('say their step in the page’s language (the English page read „Blocat”)', () => {
    const first = render(<AchievementGrid data={emptyData()} locale="en" s={GAMES_STRINGS.en} />);
    expect(screen.getAllByText('Locked').length).toBeGreaterThan(0);
    expect(screen.queryByText('Blocat')).toBeNull();
    first.unmount();
    render(<AchievementGrid data={emptyData()} locale="ro" s={GAMES_STRINGS.ro} />);
    expect(screen.getAllByText('Blocat').length).toBeGreaterThan(0);
  });
});
