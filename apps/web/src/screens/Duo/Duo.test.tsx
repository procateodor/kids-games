import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NOUNS, WORDS, nameParts, nameText } from '@/avatar/names';
import { emptyAvatar, useAvatar } from '@/avatar/store';
import { openCloset } from '@/avatar/useCloset';
import { turnWatch } from '@/games/kit/duel';
import { Hud } from '@/games/kit/Hud';
import { IntroButtons, IntroFrame, KeysHint, PauseMenu } from '@/games/kit/Overlays';
import { SHELL_STRINGS } from '@/games/kit/strings';
import type { Difficulty, GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { useGamificationStore } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { Duo } from './Duo';
import { HOLD_MS } from './HoldKey';
import { FIRST_FACES, useDuo } from './store';
import { DUO_STRINGS, called, isShe, of } from './strings';
import { TURN_MS, ruleOf } from './turns';

const game = GAMES[0]!;
const noop = () => {};
/** What each run was started with. */
let runs: Array<Pick<GameProps, 'seed' | 'difficulty' | 'boosts' | 'mode' | 'bestScore'>> = [];

/** A game on the kit's own parts, as they all are; its run is stepped by the test. */
function Stub(props: GameProps) {
  const [phase, setPhase] = useState<'intro' | 'playing' | 'paused' | 'over'>('intro');
  const t = SHELL_STRINGS.ro;
  const over = () => { setPhase('over'); props.onFinish({ mode: 'endless', levelId: '', won: false, stars: 0, score: state.score, durationMs: 1, xp: 25, foodEaten: state.score / 100, maxLength: 4 }); };
  useEffect(() => { finish = over; });
  return (
    <div data-game="sarpele">
      <Hud t={t} title="Fără sfârșit · Clasic" progress={null} chips={[]} muted still canPause={phase === 'playing'} onPause={() => setPhase('paused')} onExit={props.onExit} onToggleSound={noop} />
      <p>{phase}</p>
      {phase === 'intro' && (
        <IntroFrame labelledBy="t" foot={<IntroButtons t={t} onStart={() => { runs.push(props); state = { status: 'playing', score: 0, timeMs: 0 }; setPhase('playing'); }} onExit={props.onExit} />}>
          <h2 id="t">Șarpele</h2><KeysHint coarse touch="Trage cu degetul" keys="" caps={[]} />
        </IntroFrame>
      )}
      {phase === 'paused' && <PauseMenu t={t} onResume={() => setPhase('playing')} onRestart={noop} onExit={props.onExit} />}
    </div>
  );
}
let state = { status: 'playing', score: 0, timeMs: 0 };
let finish = noop;
const difficulty = (id: Difficulty, ro: string, en: string) => ({ id, name: { ro, en }, about: { ro: '', en: '' } });
const module: GameModule = { Game: Stub, levels: [], units: [], layout: [], endless: { about: { ro: '', en: '' }, difficulties: [difficulty('calm', 'Liniștit', 'Calm'), difficulty('classic', 'Clasic', 'Classic'), difficulty('turbo', 'Turbo', 'Turbo')] } };

function Where() { return <output>{useLocation().pathname}</output>; }
const at = () => document.querySelector('output')!.textContent;
const open = () => render(
  <MemoryRouter initialEntries={['/joaca/sarpele/in-doi']}>
    <Where />
    <Routes>
      <Route path="/joaca/sarpele/in-doi" element={<Duo game={game} module={module} rule={ruleOf('sarpele')!} />} />
      <Route path="*" element={null} />
    </Routes>
  </MemoryRouter>,
);
const stage = () => document.querySelector('[data-duo]')!.getAttribute('data-duo');
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
/** Until the key of the hand-over is there. */
const ready = () => { wait(5000); wait(600); return screen.getByRole('button', { name: /^Începe tura/ }); };
/** A turn played to `score` in one step at its end. */
const play = (score: number) => {
  state.score = score;
  state.timeMs = TURN_MS;
  act(() => { turnWatch.step?.(state); });
  expect(state.status).toBe('won');
  act(() => finish());
};
const ownStore = () => JSON.stringify(useGamificationStore.getState().data);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.4); // the left one begins
  runs = [];
  act(() => { useDuo.setState({ ...FIRST_FACES, mine: true, first: undefined, second: undefined }); useAvatar.setState(emptyAvatar); useSettings.getState().set('muted', true); });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('who plays', () => {
  it('each picks a friend, a pace and help; taking the other’s friend hands one’s own over', () => {
    open();
    const left = within(screen.getByRole('region', { name: 'Jucătorul din stânga' }));
    const right = within(screen.getByRole('region', { name: 'Jucătorul din dreapta' }));
    expect(left.getByRole('radio', { name: 'Țup' })).toBeChecked();
    fireEvent.click(left.getByRole('radio', { name: 'Martinel' }));
    expect(left.getByRole('radio', { name: 'Martinel' })).toBeChecked();
    expect(right.getByRole('radio', { name: 'Țup' })).toBeChecked();
    expect(left.getByRole('radio', { name: 'Liniștit' })).toBeChecked();
    fireEvent.click(right.getByRole('radio', { name: 'Turbo' }));
    fireEvent.click(left.getByRole('switch', { name: /^Cu ajutor/ }));

    fireEvent.click(screen.getByRole('button', { name: /^Împreună/ }));
    fireEvent.click(ready());
    play(100);
    wait(1300);
    fireEvent.click(ready());
    expect(runs.map((r) => [r.mode, r.difficulty, r.boosts?.includes('chance') ?? false, r.bestScore])).toEqual([['endless', 'calm', true, undefined], ['endless', 'turbo', false, undefined]]);
  });

  it('the arrows move a choice, as in any group of radio keys', () => {
    open();
    const left = within(screen.getByRole('region', { name: 'Jucătorul din stânga' }));
    fireEvent.keyDown(left.getByRole('radio', { name: 'Liniștit' }), { key: 'ArrowRight' });
    expect(left.getByRole('radio', { name: 'Clasic' })).toBeChecked();
    expect(left.getByRole('radio', { name: 'Clasic' })).toHaveFocus();
    fireEvent.keyDown(left.getByRole('radio', { name: 'Clasic' }), { key: 'ArrowLeft' });
    fireEvent.keyDown(left.getByRole('radio', { name: 'Liniștit' }), { key: 'ArrowLeft' });
    expect(left.getByRole('radio', { name: 'Turbo' })).toBeChecked();
  });

  it('asks about the sound before the first match only, and counts a start without an answer as one asking', () => {
    const { set } = useSettings.getState();
    act(() => { set('muted', true); set('soundAsked', 0); });
    open();
    expect(screen.getByRole('group', { name: 'Vrei sunet?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(useSettings.getState().soundAsked).toBe(1);
    ready();
    expect(screen.queryByRole('group', { name: 'Vrei sunet?' })).toBeNull(); // (the game's own start panel waits hidden)
    fireEvent.click(ready());
    play(100);
    wait(1300);
    ready();
    expect(screen.queryByRole('group', { name: 'Vrei sunet?' })).toBeNull(); // (the game's own start panel waits hidden)
    expect(useSettings.getState().soundAsked).toBe(1);
  });

  it('does not ask a child who has answered, or was asked often enough', () => {
    act(() => { const { set } = useSettings.getState(); set('muted', true); set('soundAsked', 3); });
    open();
    expect(screen.queryByRole('group', { name: 'Vrei sunet?' })).toBeNull();
    expect(screen.getByRole('button', { name: /^Împreună/ })).toBeInTheDocument();
  });

  it('a yes turns the sound on and leaves the line where it stands', () => {
    act(() => { const { set } = useSettings.getState(); set('muted', true); set('soundAsked', 0); });
    open();
    fireEvent.click(within(screen.getByRole('group', { name: 'Vrei sunet?' })).getAllByRole('button')[0]!);
    expect(useSettings.getState().muted).toBe(false);
    expect(document.querySelector('[data-sound-ask="yes"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: /^Împreună/ })).toHaveFocus();
  });

  it('the way out leads back to the game', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Înapoi la joc' }));
    expect(at()).toBe('/jocuri/sarpele/');
  });
});

describe('a match', () => {
  it('goes from one to the other three times each, on the same course in a round, and ends at the picnic', () => {
    open();
    const before = ownStore();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(screen.getByRole('heading', { name: 'Cine începe?' })).toBeInTheDocument();
    const scores = [2500, 100, 1700, 100, 1200, 100]; // 5 + 3 + 2 lilies for the left one, 1 + 1 + 1 for the right one
    const names: string[] = [];
    for (const score of scores) {
      expect(stage()).toBe('pond');
      const key = ready();
      names.push(key.getAttribute('aria-label')!);
      expect(key).toHaveFocus();
      expect(screen.getByRole('dialog')).toHaveTextContent('Trage cu degetul');
      fireEvent.click(key);
      expect(stage()).toBe('play');
      expect(screen.queryByRole('dialog')).toBeNull();
      play(score);
      expect(stage()).toBe('done');
      expect(screen.getAllByRole('status').at(-1)).toHaveTextContent(score === 2500 ? 'Toți cinci!' : 'Gata!');
      wait(1300);
    }
    expect(names).toEqual(['Țup', 'Martinel', 'Țup', 'Martinel', 'Țup', 'Martinel'].map((n) => `Începe tura lui ${n}`));
    expect(runs[0]!.seed).toBe(runs[1]!.seed);
    expect(runs[2]!.seed).toBe(runs[3]!.seed);
    expect(new Set(runs.map((r) => r.seed)).size).toBe(3);

    wait(6000);
    expect(stage()).toBe('end');
    expect(screen.getByRole('heading', { name: 'Țup a ajuns primul!' })).toHaveFocus();
    const [tup, martinel] = screen.getAllByRole('listitem');
    expect(tup).toHaveTextContent('Țup');
    expect(within(tup!).getByRole('img', { name: '11 nuferi' })).toBeInTheDocument();
    expect(within(martinel!).getByRole('img', { name: '7 nuferi' })).toBeInTheDocument();
    expect(martinel).toHaveTextContent(/Bravo|!/);
    expect(document.body.textContent).not.toMatch(/pierd|învins|ultimul loc|mai slab/);
    expect(screen.getByText(/Data viitoare Țup îi dă avans lui Martinel: 4 nuferi/)).toBeInTheDocument();

    // nothing of it is the child's own: no point, no heart, no record, no quest
    expect(ownStore()).toBe(before);
  });

  it('keeps the game just played in its place until the pond has covered it, and only then brings the next one', () => {
    open();
    expect(turnWatch.on).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(ready());
    const board = () => document.querySelector('[data-game] > p')!.textContent;
    play(1700);
    wait(1310);
    expect(stage()).toBe('pond');
    expect(board()).toBe('over');
    wait(400);
    expect(board()).toBe('intro');
  });

  it('is played again at one press, the other one first, with the head start that was told', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    for (const score of [2500, 100, 2500, 100, 2500, 100]) { fireEvent.click(ready()); play(score); wait(1300); }
    wait(6000);
    fireEvent.click(screen.getByRole('button', { name: 'Încă o dată' }));
    expect(stage()).toBe('pond');
    expect(screen.queryByRole('heading', { name: 'Cine începe?' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Începe Martinel!' })).toBeInTheDocument();
    expect(screen.getByText('Martinel pornește cu 5 nuferi în față')).toBeInTheDocument();
    expect(ready()).toHaveAccessibleName('Începe tura lui Martinel');
  });

  it('for each other: a friend brings the lilies the bridge still lacks', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Împreună/ }));
    for (let i = 0; i < 6; i++) { fireEvent.click(ready()); play(1600); wait(1300); } // three lilies on Calm
    expect(screen.getByRole('heading', { name: 'Ați făcut podul!' })).toBeInTheDocument();
    wait(6000);
    expect(screen.getByRole('heading', { name: 'Ați făcut podul!' })).toBeInTheDocument();
    expect(screen.getByText('Data viitoare podul e mai lung: 20 de nuferi.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Încă o dată' }));
    for (let i = 0; i < 6; i++) { fireEvent.click(ready()); play(1200); wait(1300); }
    wait(9000);
    expect(screen.getByRole('heading', { name: 'Podul e gata!' })).toBeInTheDocument();
    expect(screen.getByText(/Oac a adus ultimii 8 nuferi\./)).toBeInTheDocument();
  });

  it('tells who has how many to whoever does not see the pond', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(ready());
    play(1700);
    wait(1300);
    wait(5000);
    expect(screen.getAllByRole('status').at(-1)).toHaveTextContent('Acum e rândul lui Martinel! Țup: 3 nuferi. Martinel: 0 nuferi.');
  });

  it('a run that is left counts for nothing, and the match may be left at any time', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Înapoi la joc' }));
    expect(screen.getByRole('heading', { name: 'Vă opriți aici?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mai jucăm' }));
    fireEvent.click(ready());
    fireEvent.click(screen.getAllByRole('button', { name: 'Pauză' })[0]!);
    // from the pause it is asked too, over the paused game, and nothing is lost by staying
    const out = () => { const key = screen.getByRole('button', { name: 'Ieși din joc' }); key.focus(); fireEvent.click(key); };
    out();
    expect(at()).toBe('/joaca/sarpele/in-doi');
    expect(screen.getByRole('dialog', { name: 'Vă opriți aici?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mai jucăm' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Vă opriți aici?' })).toBeNull();
    expect(stage()).toBe('play');
    wait(10);
    expect(screen.getByRole('button', { name: 'Ieși din joc' })).toHaveFocus();
    out();
    fireEvent.click(screen.getByRole('button', { name: DUO_STRINGS.ro.leave.go }));
    expect(at()).toBe('/jocuri/sarpele/');
  });
});

describe('the wind before the last round of a race', () => {
  it('blows for both with the same words, and says nothing of who is behind', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    for (const score of [2500, 100, 2500, 100]) { expect(document.querySelector('[data-wind]')).toBeNull(); fireEvent.click(ready()); play(score); wait(1300); }
    const said = new Set<string>();
    for (let i = 0; i < 60 && !screen.queryByRole('button', { name: /^Începe tura/ }); i++) { said.add(screen.getByRole('heading').textContent!); wait(100); }
    said.add(screen.getByRole('heading').textContent!);
    expect([...said]).toEqual(['Bravo, Martinel!', 'Vă duce vântul!', 'Acum e rândul lui Țup!']);
    expect(screen.getAllByRole('status').at(-1)).toHaveTextContent('Vă duce vântul! Acum e rândul lui Țup! Țup: 11 nuferi. Martinel: 7 nuferi.');
  });

  it('does not blow over a bridge', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Împreună/ }));
    for (let i = 0; i < 4; i++) { fireEvent.click(ready()); play(100); wait(1300); }
    ready();
    expect(screen.getAllByRole('status').at(-1)).not.toHaveTextContent('Vântul');
  });
});

describe('the child’s own character', () => {
  const look = { pieces: { kind: 'cat', marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'none', glasses: 'none', clothes: 'shirt', back: 'none', hand: 'none', pal: 'none', scene: 'meadow' }, tints: { body: 'orange', hair: 'brown', hat: 'red', clothes: 'blue', back: 'red' }, stance: 'idle' as const };

  it('is the first player’s from the start, by its name, all through the match; the second one picks among the friends', async () => {
    await act(async () => { await openCloset(); });
    act(() => useAvatar.setState({ look, name: { noun: 'cat', word: 'brave' } }));
    open();
    const left = within(screen.getByRole('region', { name: 'Jucătorul din stânga' }));
    expect(left.getByRole('radio', { name: 'Pisica Curajoasă' })).toBeChecked();
    expect(within(screen.getByRole('region', { name: 'Jucătorul din dreapta' })).queryByRole('radio', { name: /Pisica/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(ready()).toHaveAccessibleName('Începe tura Pisicii');
    expect(document.querySelector('[data-hold] [data-piece="clothes"]')).not.toBeNull();
    for (const score of [2500, 100, 2500, 100, 2500, 100]) { fireEvent.click(ready()); play(score); wait(1300); }
    wait(6000);
    expect(screen.getByRole('heading', { name: 'Pisica a ajuns prima!' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Schimbați' }));
    fireEvent.click(within(screen.getByRole('region', { name: 'Jucătorul din stânga' })).getByRole('radio', { name: 'Oac' }));
    expect(within(screen.getByRole('region', { name: 'Jucătorul din stânga' })).getByRole('radio', { name: 'Oac' })).toBeChecked();
  });

  it('a child who has made none sees the friends alone', () => {
    open();
    expect(within(screen.getByRole('region', { name: 'Jucătorul din stânga' })).getAllByRole('radio')).toHaveLength(7 + 3);
  });

  it('has a name that every Romanian sentence takes in the form it asks for', () => {
    const said = NOUNS.map((noun) => nameParts({ noun, word: 'merry' }, 'ro').noun).map((n) => [n, of(n), called(n), isShe(n) ? 'prima' : 'primul'].join(' '));
    expect(said).toMatchInlineSnapshot(`
      [
        "Vulpița Vulpiței Vulpiță prima",
        "Ursulețul Ursulețului Ursuleț primul",
        "Iepurașul Iepurașului Iepuraș primul",
        "Pisica Pisicii Pisică prima",
        "Cățelul Cățelului Cățel primul",
        "Bufnița Bufniței Bufniță prima",
        "Dragonul Dragonului Dragon primul",
        "Unicornul Unicornului Unicorn primul",
        "Broscuța Broscuței Broscuță prima",
        "Robotul Robotului Robot primul",
        "Ariciul Ariciului Arici primul",
        "Veverița Veveriței Veveriță prima",
        "Leul Leului Leule primul",
        "Buburuza Buburuzei Buburuză prima",
        "Delfinul Delfinului Delfin primul",
        "Țestoasa Țestoasei Țestoasă prima",
        "Lupul Lupului Lup primul",
        "Albina Albinei Albină prima",
        "Pinguinul Pinguinului Pinguin primul",
        "Căprioara Căprioarei Căprioară prima",
        "Licuriciul Licuriciului Licurici primul",
        "Lebăda Lebedei Lebădă prima",
        "Vidra Vidrei Vidră prima",
        "Cometa Cometei Cometă prima",
        "Mielușelul Mielușelului Mielușel primul",
        "Maimuțica Maimuțicii Maimuțică prima",
        "Elefantul Elefantului Elefant primul",
        "Axolotlul Axolotlului Axolotl primul",
        "Dinozaurul Dinozaurului Dinozaur primul",
        "Monstrulețul Monstrulețului Monstruleț primul",
      ]
    `);
  });
});

describe('two characters of one kind', () => {
  it('have whole names whose second word goes along with the first', () => {
    expect(of('Ursulețul Vesel')).toBe('Ursulețului Vesel');
    expect(called('Ursulețul Vesel')).toBe('Ursuleț Vesel');
    expect(called('Vulpița Veselă')).toBe('Vulpiță Veselă');
    expect([isShe('Vulpița Veselă'), isShe('Ursulețul Vesel')]).toEqual([true, false]);
    expect(WORDS.map((word) => of(nameText({ noun: 'fox', word }, 'ro')).replace('Vulpiței ', '')).join(' ')).toMatchInlineSnapshot(`"Vesele Curajoase Istețe Jucăușe Iuți Blânde Fermecate Prietenoase Puternice Sclipitoare Hazlii Zglobii Visătoare Viteze Aurii Curioase Harnice Înstelate Darnice Norocoase Luminoase Grijulii Răbdătoare Minunate"`);
  });
});

describe('the one who waits', () => {
  const said = () => document.querySelector('[data-cheer]')!.nextElementSibling?.textContent;
  it('is heard while the other child’s finger is on the screen, when a tap makes no click; and once, when it does', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(ready());
    const key = screen.getByRole('button', { name: 'Martinel aplaudă' });
    const second = { pointerType: 'touch', pointerId: 2, isPrimary: false };
    fireEvent.pointerDown(key, second); fireEvent.pointerUp(key, second);
    expect(said()).toBe('Hai!');
    wait(500);
    fireEvent.pointerDown(key, second); wait(600); fireEvent.pointerUp(key, second); fireEvent.click(key, { detail: 1 });
    expect(said()).toBe('Bravo!');
    wait(500);
    fireEvent.click(key); // (a keyboard, a controller, a screen reader)
    expect(said()).toBe('Ura!');
  });
});

describe('several children of the device', () => {
  const look = (kind: string) => ({ pieces: { kind, marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'none', glasses: 'none', clothes: 'shirt', back: 'none', hand: 'none', pal: 'none', scene: 'meadow' }, tints: { body: 'orange', hair: 'brown', hat: 'red', clothes: 'blue', back: 'red' }, stance: 'idle' as const });
  const wears = (id: string, kind: string, noun?: string, word = 'merry') => localStorage.setItem(`poiana.avatar.v1@${id}`, JSON.stringify({ version: 1, state: { look: look(kind), name: noun ? { noun, word } : null } }));
  const kids = (...list: [id: string, face: string][]) => localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', gone: [], kids: list.map(([id, face]) => ({ id, face })) }));
  const row = (side: 'stânga' | 'dreapta') => within(screen.getByRole('region', { name: `Jucătorul din ${side}` }));
  const names = (side: 'stânga' | 'dreapta') => within(row(side).getByRole('radiogroup', { name: DUO_STRINGS.ro.friend })).getAllByRole('radio').map((r) => r.getAttribute('aria-label'));
  /** Mara, a cat, plays on this page; Luca is an elephant; Ana has made no character and is the friend chosen for her. */
  const three = async () => {
    await act(async () => { await openCloset(); });
    act(() => useAvatar.setState({ look: look('cat'), name: { noun: 'cat', word: 'brave' } }));
    wears('luca', 'elephant');
    kids(['', 'tup'], ['luca', 'oac'], ['ana', 'mimi']);
  };
  const all = () => JSON.stringify(Object.keys(localStorage).filter((k) => !/duo|settings/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]));

  it('the second child is there as themselves, first in their row, and nothing of a match is written for any of them', async () => {
    await three();
    open();
    expect(names('stânga').slice(0, 3)).toEqual(['Pisica Curajoasă', 'Elefantul Vesel', 'Mimi']);
    expect(names('dreapta').slice(0, 3)).toEqual(['Elefantul Vesel', 'Mimi', 'Pisica Curajoasă']);
    expect(row('stânga').getByRole('radio', { name: 'Pisica Curajoasă' })).toBeChecked();
    expect(row('dreapta').getByRole('radio', { name: 'Elefantul Vesel' })).toBeChecked();
    const before = [all(), ownStore()];
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(ready()).toHaveAccessibleName('Începe tura Pisicii');
    for (const score of [100, 2500, 100, 2500, 100, 2500]) { fireEvent.click(ready()); play(score); wait(1300); }
    wait(6000);
    expect(screen.getByRole('heading', { name: 'Elefantul a ajuns primul!' })).toBeInTheDocument();
    expect([all(), ownStore()]).toEqual(before);
  });

  it('the others are found under a child who has made no character, who is the friend chosen for them', async () => {
    await act(async () => { await openCloset(); });
    wears('luca', 'elephant');
    kids(['', 'nori'], ['luca', 'oac']);
    open();
    expect(row('stânga').getByRole('radio', { name: 'Nori' })).toBeChecked();
    expect(row('dreapta').getByRole('radio', { name: 'Elefantul Vesel' })).toBeChecked();
  });

  it('two foxes are told apart: by their whole names, and by the friends chosen for them when those are alike too', async () => {
    await three();
    wears('luca', 'cat');
    act(() => useAvatar.setState({ name: { noun: 'cat', word: 'brave' } }));
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(ready()).toHaveAccessibleName('Începe tura Pisicii Curajoase');
    fireEvent.click(ready()); play(2500); wait(1300);
    expect(ready()).toHaveAccessibleName('Începe tura Pisicii Vesele');
    fireEvent.click(screen.getByRole('button', { name: 'Înapoi la joc' }));
    fireEvent.click(screen.getByRole('button', { name: DUO_STRINGS.ro.leave.go }));
    cleanup();
    act(() => useAvatar.setState({ name: null }));
    open();
    expect(names('dreapta').slice(0, 3)).toEqual(['Pisica Veselă (Oac)', 'Mimi', 'Pisica Veselă (Țup)']);
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    expect(ready()).toHaveAccessibleName('Începe tura lui Țup');
  });

  it('one taken off in another tab leaves the row at once, but not a match that is being played', async () => {
    await three();
    open();
    const gone = () => {
      localStorage.removeItem('poiana.avatar.v1@luca');
      localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', gone: ['luca'], kids: [{ id: '', face: 'tup' }, { id: 'ana', face: 'mimi' }] }));
      act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'poiana.who.v1' })); });
    };
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(ready()); play(2500);
    gone();
    wait(1300);
    expect(ready()).toHaveAccessibleName('Începe tura Elefantului');
    expect(document.querySelector('[data-hold] [data-piece="clothes"]')).not.toBeNull();
    for (const score of [100, 2500, 100, 2500, 100]) { fireEvent.click(ready()); play(score); wait(1300); }
    wait(6000);
    fireEvent.click(screen.getByRole('button', { name: 'Schimbați' }));
    expect(names('dreapta').slice(0, 2)).toEqual(['Mimi', 'Pisica Curajoasă']);
    expect(row('dreapta').getByRole('radio', { name: 'Mimi' })).toBeChecked();
    wears('dan', 'fox', 'fox');
    kids(['', 'tup'], ['ana', 'mimi'], ['dan', 'sori']);
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'poiana.who.v1' })); });
    expect(names('dreapta').slice(0, 3)).toEqual(['Mimi', 'Vulpița Veselă', 'Pisica Curajoasă']);
  });
});

describe('the key of a turn', () => {
  const touch = { pointerType: 'touch', pointerId: 1, isPrimary: true };
  const begin = () => { open(); fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ })); return ready(); };

  it('a stray tap of a finger starts nothing, a second one does', () => {
    const key = begin();
    wait(600);
    const tap = () => { fireEvent.pointerDown(key, touch); fireEvent.pointerUp(key, touch); fireEvent.click(key, { detail: 1 }); };
    tap();
    expect(stage()).toBe('pond');
    wait(3000);
    tap(); // much later: a stray tap again
    expect(stage()).toBe('pond');
    wait(700);
    tap();
    expect(stage()).toBe('play');
  });

  it('a finger that holds it starts as it lets go, and one that lets go too soon does not', () => {
    const key = begin();
    wait(600);
    fireEvent.pointerDown(key, touch);
    wait(HOLD_MS - 200);
    fireEvent.pointerUp(key, touch);
    expect(stage()).toBe('pond');
    fireEvent.pointerDown(key, touch);
    wait(HOLD_MS);
    expect(stage()).toBe('pond');
    fireEvent.pointerUp(key, touch);
    expect(stage()).toBe('play');
  });

  it('is not started by a finger that has not stopped tapping since the game before, until it has paused', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    for (let i = 0; i < 100 && !screen.queryByRole('button', { name: /^Începe tura/ }); i++) wait(50);
    const key = screen.getByRole('button', { name: /^Începe tura/ });
    const tap = () => { fireEvent.pointerDown(key, touch); wait(60); fireEvent.pointerUp(key, touch); fireEvent.click(key, { detail: 1 }); };
    for (let i = 0; i < 5; i++) { tap(); wait(600); }
    expect(stage()).toBe('pond');
    wait(300);
    tap();
    wait(300);
    tap();
    expect(stage()).toBe('play');
  });

  it.each([460, 500, 640, 760])('knows a hand that tapped the pond before the key was there, one tap every %i ms', (pace) => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    const key = () => screen.queryByRole('button', { name: /^Începe tura/ });
    // (the last tap before it falls just before it comes, so the next one is past the moment in which nothing counts)
    for (let i = 0; i < 400 && !key(); i++) { fireEvent.pointerDown(document.body, touch); wait(20); }
    wait(pace - 20);
    let since = 0;
    for (; since < 3000; since += pace) {
      fireEvent.pointerDown(key()!, touch); wait(40); fireEvent.pointerUp(key()!, touch); fireEvent.click(key()!, { detail: 1 });
      expect(stage()).toBe('pond');
      wait(pace - 40);
    }
  });

  it('answers a finger that will not stop tapping after four seconds, and a hold at once', () => {
    const come = () => { for (let i = 0; i < 200 && !screen.queryByRole('button', { name: /^Începe tura/ }); i++) wait(50); return screen.getByRole('button', { name: /^Începe tura/ }); };
    const tap = (key: HTMLElement) => { fireEvent.pointerDown(key, touch); wait(60); fireEvent.pointerUp(key, touch); fireEvent.click(key, { detail: 1 }); };
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    let key = come();
    let taps = 0;
    for (; stage() === 'pond' && taps < 40; taps++) { tap(key); wait(180); }
    expect(taps * 240).toBeGreaterThan(4000);
    expect(taps * 240).toBeLessThan(5000);
    play(100);
    wait(1300);
    key = come();
    tap(key);
    wait(200);
    fireEvent.pointerDown(key, touch);
    wait(HOLD_MS + 300);
    fireEvent.pointerUp(key, touch);
    expect(stage()).toBe('play');
  });

  it('cannot be pressed in the first moment, whatever presses it', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    for (let i = 0; i < 100 && !screen.queryByRole('button', { name: /^Începe tura/ }); i++) wait(50);
    fireEvent.click(screen.getByRole('button', { name: /^Începe tura/ }));
    expect(stage()).toBe('pond');
  });
});

describe('while one plays', () => {
  it('the bar shows whose turn it is and its lilies, which open and never close, and the other may cheer', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: /^Întrecere/ }));
    fireEvent.click(ready());
    const step = (score: number, timeMs: number) => { Object.assign(state, { score, timeMs }); act(() => { turnWatch.step!(state); }); };
    expect(screen.getByRole('img', { name: '1 din 5 nuferi' })).toBeInTheDocument();
    step(1700, 20_000);
    expect(screen.getByRole('img', { name: '3 din 5 nuferi' })).toBeInTheDocument();
    expect(parseFloat(document.querySelector<SVGElement>('[data-turn-ring]')!.style.strokeDashoffset)).toBeCloseTo(20 * Math.PI, 0); // half of it
    step(900, 21_000); // a bad berry
    expect(screen.getByRole('img', { name: '3 din 5 nuferi' })).toBeInTheDocument();
    const cheer = screen.getByRole('button', { name: 'Martinel aplaudă' });
    fireEvent.click(cheer);
    fireEvent.click(cheer); // (at once: one clap)
    expect(screen.getByText('Hai!')).toBeInTheDocument();
    wait(500);
    fireEvent.click(cheer);
    expect(screen.getByText('Bravo!')).toBeInTheDocument();
    // a second finger, which makes no click; then the keyboard: one clap each
    const said = () => document.querySelector('[data-cheer]')!.nextElementSibling!.textContent;
    wait(500);
    fireEvent.pointerDown(cheer); fireEvent.pointerUp(cheer);
    const finger = said();
    expect(finger).not.toBe('Bravo!');
    wait(500);
    fireEvent.click(cheer);
    const key = said();
    expect(key).not.toBe(finger);
    // (and the finger that does make one is heard once, however long it stays down)
    wait(500);
    fireEvent.pointerDown(cheer);
    const held = said();
    wait(450);
    fireEvent.pointerUp(cheer); fireEvent.click(cheer);
    expect(held).not.toBe(key);
    expect(said()).toBe(held);
    expect(stage()).toBe('play');
  });
});

it('a friend who is a girl arrives „prima”, the others „primul”', () => {
  const { first } = DUO_STRINGS.ro.end;
  expect(['Mimi', 'Ilinca', 'Țup', 'Sori'].map(first)).toEqual(['Mimi a ajuns prima!', 'Ilinca a ajuns prima!', 'Țup a ajuns primul!', 'Sori a ajuns primul!']);
});
