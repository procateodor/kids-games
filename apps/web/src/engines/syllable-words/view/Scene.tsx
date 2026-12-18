import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { SlotRow } from '@/engine-kit/input/SlotRow';
import { Tray, type TrayTile } from '@/engine-kit/input/Tray';
import { useSlotPicker } from '@/engine-kit/input/useSlotPicker';
import { useTap } from '@/engine-kit/input/useTap';
import { useInterrupt } from '@/engine-kit/input/useInterrupt';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { Icon } from '@/ui/icons/Icon';
import { useAudio } from '@/platform/audio/useAudio';
import { useLocale } from '@/platform/i18n/useLocale';
import type { SilConfig, SilWord } from '../schema';
import slab from '@/engine-kit/art/slab.module.css';
import { chainAt, hyphenate, letters, pieces, usesTray, WORDS, wordVoice, type PictureId, type SilAction, type SilEvent, type SilState } from '../logic';
import { silDirector, type SilCtx } from './director';
import {
  BODY_Y, chainRects, choiceRects, CLAP, clapRects, gapRects, headBox, lastX, letterRects, optionRects, pictureRects, READ, segmentRects, tailX,
  TILE, trayHomes, type Kind, type Rect,
} from './layout';
import { Bed, BookIcon, ClapIcon, Flutters, Garden, Leaf, LeafPlace, Mini, Platform, Segment, Tail, Wings } from './art';
import { Picture } from './pictures';
import css from './Scene.module.css';
import { st } from './styles';

type Props = SceneProps<SilConfig, SilState, SilAction, SilEvent>;
const box = (r: Rect, extra?: CSSProperties): CSSProperties => ({ ...extra, left: r.x, top: r.y, width: r.w, height: r.h });
const nameOf = (w: SilWord, locale: 'ro' | 'en') => WORDS[w.id as PictureId]?.[locale] ?? w.id;

/** „Cuvintele Ilincăi”: Ilinca the caterpillar on a leaf in the garden; her segments are the syllables (games plan §2.B). */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const task = config.task;
  const { t } = useTranslation('games');
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();
  const won = state.status === 'won';
  const kind: Kind = task.mode === 'build' ? (task.words.length > 1 ? 'build2' : 'build') : task.mode;
  const onRequest = (usesTray(task) && task.checking === 'on-request') || task.mode === 'split';
  const young = task.mode === 'count' || task.mode === 'first' || task.mode === 'odd';
  /** `chain`: the word being made (its picture is the card by Ilinca's mouth). */
  const current = task.mode === 'chain' ? chainAt(state, task) : 0;
  const active = interactive && !won;

  // ------------------------------------------------------------------ what Ilinca's segments show
  const segText: Array<string | null> = useMemo(() => {
    if (task.mode === 'count') return state.chosen !== null ? [...task.word.syllables] : [];
    if (task.mode === 'first') {
      if (state.chosen !== null) return [...task.options[state.chosen]!.syllables];
      // „how does it end?”: an empty dashed place, then the syllable on the last segment
      return task.at === 'end' ? [null, task.syllable] : [task.syllable];
    }
    if (task.mode === 'odd') return state.chosen !== null ? [...task.options[state.chosen]!.syllables] : [];
    if (usesTray(task)) return state.placed.map((p) => (p === null ? null : task.tray[p]!));
    return pieces(task.word, state.cuts);
  }, [task, state.chosen, state.placed, state.cuts]);
  const ls = task.mode === 'split' ? letters(task.word) : [];
  const letterBoxes = useMemo(() => (task.mode === 'split' ? letterRects(ls.length, state.cuts) : []), [task.mode, ls.length, state.cuts]);
  const segRects: Rect[] = useMemo(() => {
    if (task.mode !== 'split') return segmentRects(segText.length, kind);
    let from = 0;
    return segText.map((p) => {
      const a = letterBoxes[from]!;
      const b = letterBoxes[from + [...(p ?? '')].length - 1]!;
      from += [...(p ?? '')].length;
      return { x: a.x - 8, y: a.y, w: b.x + b.w - a.x + 16, h: a.h };
    });
  }, [task.mode, segText, kind, letterBoxes]);
  const firstLeft = segRects.length ? segRects[0]!.x : null;
  const tail = tailX(firstLeft, kind);
  const head = headBox(kind);
  // the picture cards, each with its index (the `picture:<i>` anchor and the word Ilinca nibbles)
  const pics: Array<{ w: SilWord; i: number }> = task.mode === 'build' ? task.words.map((w, i) => ({ w, i }))
    : task.mode === 'chain' ? [{ w: task.words[current]!, i: current }]
    : task.mode === 'first' || task.mode === 'odd' ? (state.chosen !== null ? [{ w: task.options[state.chosen]!, i: state.chosen }] : [])
    : [{ w: task.word, i: 0 }];
  const picRects = pictureRects(kind);
  const made = task.mode === 'chain' ? state.found.filter((i) => i !== current) : [];

  // ------------------------------------------------------------------ the director
  const root = useRef<HTMLDivElement>(null);
  const el = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(id)}"]`) ?? null, []);
  const [oneShot, setOneShot] = useState<string | null>(null);
  const oneShotTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(oneShotTimer.current), []);
  const combo = useRef({ n: 0 });
  const ctxRef = useRef<Omit<SilCtx, 'audio'>>(null as never);
  ctxRef.current = {
    speed: env.speed, reduced: env.reduced, el, flip: stage.flip, onRequest, combo: combo.current,
    centre: (i) => { const r = segRects[i] ?? segRects.at(-1); return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: lastX(kind), y: BODY_Y }; },
    body: () => (young ? { x: 640, y: 300 } : { x: ((firstLeft ?? tail) + lastX(kind) + 75) / 2, y: 300 }),
    wordText: (id) => hyphenate(WORDS[id as PictureId]?.syllables ?? [id]),
    pose: (p, ms = 800) => {
      clearTimeout(oneShotTimer.current);
      setOneShot(p);
      if (p) oneShotTimer.current = setTimeout(() => setOneShot(null), ms * env.speed);
    },
  };
  useEffect(() => {
    registerDirector((e, signal) => silDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  // ------------------------------------------------------------------ the clap (count, first, odd): view only, any time
  const [clapping, setClapping] = useState(false);
  const clapAc = useRef<AbortController | null>(null);
  // what the clap button claps: the word, the syllable, or (odd) every picture's word in turn, its card lifted
  const clapPlan = useMemo((): Array<{ syllables: string[]; card?: number }> => {
    if (task.mode === 'count') return [{ syllables: [...task.word.syllables] }];
    if (task.mode === 'first') return [{ syllables: [task.syllable] }];
    if (task.mode === 'odd') return task.options.map((o, card) => ({ syllables: [...o.syllables], card }));
    return [];
  }, [task]);
  const bubbles = Math.max(0, ...clapPlan.map((c) => c.syllables.length));
  // Stopping the clap also silences its syllable: the director's `say` lets the voice outlive the abort otherwise.
  const stopClap = useCallback(() => {
    const ac = clapAc.current;
    if (!ac || ac.signal.aborted) return;
    ac.abort();
    audioApi.stopVoice();
  }, [audioApi]);
  const clap = useCallback(async () => {
    stopClap();
    const ac = new AbortController();
    clapAc.current = ac;
    setClapping(true);
    for (const c of clapPlan) {
      if (ac.signal.aborted) break;
      await silDirector({ ...ctxRef.current, audio: bindAudio(audioApi, ac.signal) }, { type: 'sil/clap', syllables: c.syllables, slow: false, card: c.card }, ac.signal);
    }
    if (clapAc.current === ac) setClapping(false);
  }, [audioApi, clapPlan, stopClap]);
  // The child's next press or key (the automatic clap at the start included) ends it before it reaches the scene, so
  // it never overlaps the director; the clap button restarts it instead.
  useInterrupt(clapping, stopClap, '[data-testid="clap-button"]');
  // …and so does any event the queue starts playing (a hint, a dispatch from elsewhere).
  useEffect(() => { if (busy) stopClap(); }, [busy, stopClap]);
  useEffect(() => () => clapAc.current?.abort(), []);
  // Ilinca claps the word once by herself when the level starts, so a child who cannot read hears and sees it first.
  const clapped = useRef(false);
  useEffect(() => {
    if (!clapPlan.length || !interactive || busy || clapped.current) return;
    clapped.current = true;
    void clap();
  }, [clapPlan.length, interactive, busy, clap]);

  // ------------------------------------------------------------------ build, chain: segments and tray (engine-kit/input)
  const filled = useMemo(() => state.placed.map((p) => (p === null ? null : `t${p}`)), [state.placed]);
  const picker = useSlotPicker({
    filled, disabled: !active,
    onPlace: (tileId, slot) => dispatch({ type: 'place', tile: Number(tileId.slice(1)), at: slot }),
    onClear: (slot) => dispatch({ type: 'clear', at: slot }),
  });
  const flipRef = (id: string) => (node: HTMLElement | null) => stage.flip.register(id, node);
  const tray = usesTray(task) ? task.tray : [];
  const homes = useMemo(() => trayHomes(tray.length), [tray.length]);
  const tiles: TrayTile[] = tray.map((s, i) => ({ id: `t${i}`, index: i, home: homes[i]!, label: t('sil.tile', { what: s }) }))
    .filter((x) => !state.placed.includes(x.index));
  const leafOf = (id: string) => tray[Number(id.slice(1))]!;

  // ------------------------------------------------------------------ Ilinca's resting pose
  let restPose = 'idle';
  if (won) restPose = 'cheer';
  else if (state.mark !== null) restPose = 'think';
  const pose = oneShot ?? (audioApi.speaking && restPose !== 'cheer' ? 'talk' : restPose);
  const mascot = useAnchor('mascot');

  const full = usesTray(task) && state.placed.every((p) => p !== null);
  const readRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!onRequest || !(full || (task.mode === 'split' && state.cuts.length)) || won || env.reduced) return;
    const id = setTimeout(() => readRef.current?.animate([{ scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 420, easing: 'ease-in-out' }), 300);
    return () => clearTimeout(id);
  }, [onRequest, full, task.mode, state.cuts.length, won, env.reduced]);

  const say = (id: string) => { if (interactive) void audioApi.speak(wordVoice(id)); };
  const markRect = state.mark === null ? null : task.mode === 'split' ? gapRects(letterBoxes, state.cuts)[state.mark] : segRects[state.mark];
  const bodyMid = ((firstLeft ?? tail) + lastX(kind) + 75) / 2;

  return (
    <div ref={root} className={css.scene} style={st.scene} data-kind={kind} data-role={config.role} data-won={won || undefined}>
      <span className={css.veil} aria-hidden="true" />
      <Garden />
      {config.role === 'bonus' && <Flutters />}
      <Platform x0={tail - 150} x1={lastX(kind) + 230} />
      {task.mode !== 'split' && <Bed />}
      {config.ending === 'butterfly' && (
        <div data-el="wings" aria-hidden="true" style={box({ x: bodyMid - 300, y: BODY_Y - 370, w: 600, h: 450 }, { ...st.part, opacity: won ? 1 : 0, transformOrigin: '50% 70%' })}><Wings /></div>
      )}

      {/* Ilinca: tail, segments (the syllables), head */}
      <span aria-hidden="true" style={box({ x: tail - 60, y: BODY_Y - 52, w: 120, h: 130 }, st.moves)}><Tail /></span>
      {segRects.map((r, i) => (
        <span key={task.mode === 'split' ? `p${i}` : i} data-el={`seg:${i}`} aria-hidden="true"
          style={task.mode === 'split' ? box(r, st.piece) : box({ ...r, h: r.h + 20 }, st.moves)}>
          {task.mode !== 'split' && <Segment />}
          {young && segText[i] && (
            <span style={st.onBack} data-el={`at:${i}`}><Leaf text={segText[i]!} sunk /></span>
          )}
          {young && segText[i] === null && <span style={st.onBack}><LeafPlace /></span>}
          {task.mode === 'split' && ls.map((ch, j) => {
            const lb = letterBoxes[j]!;
            if (lb.x < r.x || lb.x >= r.x + r.w) return null;
            return <span key={j} ref={flipRef(`ltr:${j}`)} style={box({ ...lb, x: lb.x - r.x, y: 0 }, st.letter)}>{ch}</span>;
          })}
        </span>
      ))}
      <div ref={mascot} className={css.head} data-el="head" data-testid="ilinca" data-pose={pose} style={box(head, st.part)}>
        <CharacterRenderer character="ilinca" size={head.h} idle={!busy || pose !== 'idle'} pose={pose} speed={env.speed} />
      </div>

      {/* pictures: tap to hear the word */}
      {pics.map(({ w, i }) => (
        <PictureCard key={w.id} index={i} rect={picRects[i] ?? picRects[0]!} word={w} bitten={won && i === (task.mode === 'build' ? state.found.at(-1) : pics.at(-1)!.i)} found={task.mode === 'build' && task.words.length > 1 && state.found.includes(i)}
          label={t('sil.picture', { what: nameOf(w, locale) })} foundLabel={t('sil.found', { what: hyphenate(w.syllables) })}
          disabled={!interactive} onTap={() => say(w.id)} flip={task.mode === 'first' || task.mode === 'odd' ? flipRef(`card:${w.id}`) : undefined} />
      ))}
      {/* chain: the words made so far, in a row above the picture (the describe text names them) */}
      {chainRects(made.length).map((r, k) => {
        const w = (task as Extract<SilConfig['task'], { mode: 'chain' }>).words[made[k]!]!;
        return (
          <span key={w.id} data-el={`badge:${made[k]}`} aria-hidden="true" className={`${slab.slab} ${css.card} ${css.thumb}`} style={box(r, st.thumb)}>
            <svg viewBox="0 0 100 100" style={st.svg} aria-hidden="true" focusable="false"><Picture id={(w.picture ?? w.id) as PictureId} /></svg>
            <span style={st.badgeSmall}><Icon name="check" size={24} /></span>
          </span>
        );
      })}

      {/* build, chain: the segments are the slots */}
      {usesTray(task) && (
        <SlotRow picker={picker} rects={segRects} label={t('sil.body')}
          slotLabel={(i, id) => t(state.mark === i ? 'sil.slotMarked' : 'sil.slot', { n: i + 1, what: id === null ? t('sil.empty') : leafOf(id) })}
          renderTile={(id, at) => (
            <span key={id} style={st.onBack} data-el={`at:${at}`}><span ref={flipRef(`leaf:${id}`)} style={st.fill}><Leaf text={leafOf(id)} sunk /></span></span>
          )}
          renderEmpty={(at) => <span key={`e${at}`} style={st.onBack} data-el={`ghost:${at}`}><LeafPlace /></span>}
          marks={state.placed.map((_, i) => (state.mark === i ? 'wrong' : null))} />
      )}
      {usesTray(task) && (
        <Tray picker={picker} tiles={tiles} size={TILE} label={t('sil.tray')}
          renderTile={(id) => <span ref={flipRef(`leaf:${id}`)} style={st.fill} data-syllable={leafOf(id)}><Leaf text={leafOf(id)} /></span>} />
      )}

      {/* split: the gaps between letters */}
      {task.mode === 'split' && (
        <div role="group" aria-label={t('sil.word', { what: ls.join('') })} style={st.group}>
          {gapRects(letterBoxes, state.cuts).map((r, g) => (
            <Gap key={g} index={g} rect={r} cut={state.cuts.includes(g)} marked={state.mark === g} disabled={!active}
              label={t(state.mark === g ? 'sil.gapMarked' : state.cuts.includes(g) ? 'sil.gapCut' : 'sil.gap', { a: ls[g], b: ls[g + 1] })}
              onTap={() => dispatch({ type: 'cut', gap: g })} />
          ))}
        </div>
      )}
      {markRect && (
        <span aria-hidden="true" data-testid="mark" style={{ ...st.mark, left: markRect.x + markRect.w - 34, top: markRect.y - 34 }}>?</span>
      )}

      {/* count: caterpillars to choose; first: pictures to choose */}
      {task.mode === 'count' && (
        <div role="group" aria-label={t('sil.choices')} style={st.group}>
          {choiceRects(task.choices).map((r, i) => (
            <Choice key={i} index={i} rect={r} label={t('sil.choice', { count: task.choices[i] })} disabled={!active} onTap={() => dispatch({ type: 'choose', index: i })} look={st.choice}>
              <Mini k={task.choices[i]!} w={r.w} h={r.h} />
            </Choice>
          ))}
        </div>
      )}
      {(task.mode === 'first' || task.mode === 'odd') && (
        <div role="group" aria-label={t('sil.options')} style={st.group}>
          {optionRects(task.options.length).map((r, i) => {
            if (state.chosen === i) return null;
            const o = task.options[i]!;
            // first: the syllable chosen by is marked (the first, or the last); odd: every syllable alike, to clap
            const mark = task.mode === 'first' ? (task.at === 'end' ? o.syllables.length - 1 : 0) : -1;
            return (
              <Choice key={i} index={i} rect={r} label={t('sil.option', { what: nameOf(o, locale) })} disabled={!active}
                look={st.option} flip={flipRef(`card:${o.id}`)} onTap={() => dispatch({ type: 'choose', index: i })}>
                <svg viewBox="0 0 100 100" style={st.svg} aria-hidden="true" focusable="false"><Picture id={o.id as PictureId} /></svg>
                <span style={st.word} aria-hidden="true">
                  {o.syllables.map((s, k) => <span key={k} style={k === mark ? st.first : undefined}>{s}</span>)}
                </span>
              </Choice>
            );
          })}
        </div>
      )}

      {bubbles > 0 && clapRects(bubbles).map((r, i) => (
        <span key={i} data-el={`bubble:${i}`} aria-hidden="true" className={`${slab.slab} ${css.bubble}`} style={box(r, st.bubble)} />
      ))}
      {clapPlan.length > 0 && (
        <StageButton rect={CLAP} target="primary" variant="sun" anchor="clap" ariaLabel={t('sil.clap')} pressed={clapping} className={css.clapBtn}
          disabled={!interactive || busy} onTap={() => void clap()} data-testid="clap-button" label={<ClapIcon />} style={{ zIndex: 40 }} />
      )}
      {onRequest && (
        <StageButton ref={readRef} rect={READ} target="primary" variant="success" anchor="read" ariaLabel={t('sil.readLabel')}
          disabled={!active} onTap={() => dispatch({ type: 'read' })} data-testid="read-button" style={{ zIndex: 40 }}
          label={<span style={st.btnLabel}><BookIcon />{t('sil.read')}</span>} />
      )}
      <span data-el="say" aria-hidden="true" style={st.say} />
      <span data-el="sparkle" aria-hidden="true" style={st.sparkle} />
    </div>
  );
}

function PictureCard({ index, rect, word, bitten, found, label, foundLabel, disabled, onTap, flip }: {
  index: number; rect: Rect; word: SilWord; bitten: boolean; found: boolean; label: string; foundLabel: string; disabled: boolean; onTap(): void;
  flip?: (n: HTMLElement | null) => void;
}) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`picture:${index}`);
  return (
    <button type="button" ref={(n) => { anchor(n); flip?.(n); }} className={`${css.tap} ${slab.slab} ${css.card}`} data-el={`picture:${index}`} data-testid={`picture-${index}`}
      data-found={found || undefined} aria-label={found ? `${label}. ${foundLabel}` : label} aria-disabled={disabled || undefined} style={box(rect, st.pic)} {...tap}>
      <svg viewBox="0 0 100 100" style={st.svg} aria-hidden="true" focusable="false"><Picture id={(word.picture ?? word.id) as PictureId} /></svg>
      <svg style={{ ...st.bite, opacity: bitten ? 1 : 0 }} data-el={`bite:${index}`} viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M62 -2C30 4 26 28 44 34C22 40 22 64 44 68C26 74 30 98 62 102Z" />
      </svg>
      <span data-el={`badge:${index}`} aria-hidden="true" style={{ ...st.badge, opacity: found ? 1 : 0 }}><Icon name="check" size={36} /></span>
    </button>
  );
}

function Choice({ index, rect, label, disabled, onTap, look, flip, children }: {
  index: number; rect: Rect; label: string; disabled: boolean; onTap(): void; look: CSSProperties; flip?: (n: HTMLElement | null) => void; children: ReactNode;
}) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`choice:${index}`);
  return (
    <button type="button" ref={(n) => { anchor(n); flip?.(n); }} className={`${css.tap} ${slab.slab} ${css.card}`} data-el={`choice:${index}`} data-testid={`choice-${index}`}
      data-target="primary" aria-label={label} aria-disabled={disabled || undefined} style={box(rect, { ...look, ...st.button })} {...tap}>
      {children}
    </button>
  );
}

function Gap({ index, rect, cut, marked, label, disabled, onTap }: {
  index: number; rect: Rect; cut: boolean; marked: boolean; label: string; disabled: boolean; onTap(): void;
}) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`gap:${index}`);
  return (
    <button type="button" ref={anchor} className={css.tap} data-el={`gap:${index}`} data-testid={`gap-${index}`} data-target="primary"
      data-cut={cut || undefined} data-mark={marked || undefined} aria-pressed={cut} aria-label={label} aria-disabled={disabled || undefined} style={box(rect, { ...st.gap, ...st.button })} {...tap}>
      <span style={st.gapLine(cut, marked)} />
      {cut && <ScissorsMark />}
    </button>
  );
}

function ScissorsMark() {
  return (
    <svg viewBox="0 0 40 60" width="40" height="60" aria-hidden="true" focusable="false" style={{ position: 'absolute', left: 12, top: -46 }}>
      <circle cx="10" cy="48" r="8" fill="none" stroke="var(--apple-500)" strokeWidth="4" />
      <circle cx="30" cy="48" r="8" fill="none" stroke="var(--apple-500)" strokeWidth="4" />
      <path d="M14 41L28 4M26 41L12 4" stroke="var(--stone-700)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
