import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LeagueEnd, leagueEnd } from './LeagueEnd';

/** December 2026: the 21st is a Monday, the 27th a Sunday. */
const at = (day: number, hour = 10) => new Date(2026, 11, day, hour, 30).getTime();

describe('when the league ends', () => {
  it('is calm until Thursday, soon on Friday and Saturday, last on Sunday, and says so in words', () => {
    expect([21, 22, 23, 24, 25, 26, 27].map((d) => leagueEnd(at(d), 'ro').tone)).toEqual(['calm', 'calm', 'calm', 'calm', 'soon', 'soon', 'last']);
    expect([24, 25, 26, 27].map((d) => leagueEnd(at(d), 'ro').text)).toEqual(['Se termină duminică seara', 'Se termină peste 2 zile', 'Se termină mâine seară', 'Se termină în seara asta']);
    expect([24, 25, 26, 27].map((d) => leagueEnd(at(d), 'en').text)).toEqual(['Ends on Sunday evening', 'Ends in 2 days', 'Ends tomorrow evening', 'Ends this evening']);
  });
  it('counts the hours only on Sunday and never in the evening', () => {
    expect(leagueEnd(at(26, 19), 'ro').hours).toBe('');
    expect(leagueEnd(at(27, 0), 'ro').hours).toBe('încă 24 de ore');
    expect(leagueEnd(at(27, 19), 'ro').hours).toBe('încă 5 ore');
    expect(leagueEnd(at(27, 20), 'ro').hours).toBe('');
    expect(leagueEnd(at(27, 10), 'en').hours).toBe('14 hours left');
  });
  it('fills the days gone and today', () => {
    const { container } = render(<LeagueEnd week now={at(25)} locale="ro" />);
    expect(screen.getByText('Se termină peste 2 zile')).toBeInTheDocument();
    expect(container.querySelectorAll('.bg-orange-500')).toHaveLength(5);
    expect(container.querySelectorAll('.bg-track')).toHaveLength(2);
  });
});
