import { clearOfKeys, gains, keyRoom, KEY_SIDE } from './overKeys';

describe('the room of keys laid over the board (D-195)', () => {
  test('a phone held upright: a key and its reach in each lower corner; outside the board the keys took a row', () => {
    const one = keyRoom(390, 674, { keys: [1, 1], side: KEY_SIDE.phone, sideways: false });
    // 8 px from the edge, the key (64), 4 px of its hit area; up from the bottom the same, and the key's 4 px lip
    expect(one.zones).toEqual({ left: { w: 76, h: 80 }, right: { w: 76, h: 80 } });
    expect(one.split).toEqual({ w: 390, h: 674 - 84 });
    // two keys under a thumb stand in a column: the zone is no wider, only taller
    const two = keyRoom(390, 674, { keys: [2, 2], side: KEY_SIDE.phone, sideways: false });
    expect(two.zones.left).toEqual({ w: 76, h: 8 + 2 * 68 + 8 + 4 });
    expect(two.split).toEqual(one.split);
  });

  test('a screen held sideways: outside the board the keys took a column at each side', () => {
    const r = keyRoom(844, 330, { keys: [2, 2], side: KEY_SIDE.tablet, sideways: true });
    expect(r.split).toEqual({ w: 844 - 88 - 88, h: 330 });
    expect(r.zones.right).toEqual({ w: 84, h: 8 + 2 * 76 + 8 + 4 });
  });

  test('a notch and the home bar push the keys in, and the zones with them; never under 8 px', () => {
    const r = keyRoom(844, 330, { keys: [1, 1], side: KEY_SIDE.phone, sideways: true, insets: { left: 47, right: 0, bottom: 21 } });
    expect(r.zones.left).toEqual({ w: 47 + 64 + 4, h: 21 + 68 + 4 });
    expect(r.zones.right).toEqual({ w: 8 + 64 + 4, h: 21 + 68 + 4 });
    expect(r.split.w).toBe(844 - (64 + 8 + 47) - (64 + 8 + 8));
  });

  test('a board is worth laying out round the keys only when what is played stays its size and covers more', () => {
    expect(gains([65, 65.6], [65 * 674, 65.6 * 590])).toBe(true);
    // things 5% smaller: no, however much more of them shows
    expect(gains([62, 65.6], [62 * 900, 65.6 * 590])).toBe(false);
    // nothing more on screen (a screen held sideways): no
    expect(gains([36.7, 36.7], [36.7 * 330, 36.7 * 330])).toBe(false);
  });

  test('what is clear of the keys: above them, or between them', () => {
    const { zones } = keyRoom(390, 674, { keys: [1, 1], side: 64, sideways: false });
    expect(clearOfKeys(zones, 390, 674, 0, 0, 390, 594)).toBe(true);
    expect(clearOfKeys(zones, 390, 674, 0, 0, 390, 595)).toBe(false);
    expect(clearOfKeys(zones, 390, 674, 76, 0, 238, 674)).toBe(true);
    expect(clearOfKeys(zones, 390, 674, 75, 0, 238, 674)).toBe(false);
    expect(clearOfKeys(zones, 390, 674, 77, 0, 238, 674)).toBe(false);
  });
});
