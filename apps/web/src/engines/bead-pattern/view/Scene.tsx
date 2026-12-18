import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio, wait } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { CharacterRenderer, type MartinelPose } from '@/engine-kit/characters/CharacterRenderer';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { SlotRow } from '@/engine-kit/input/SlotRow';
import { Tray, type TrayTile } from '@/engine-kit/input/Tray';
import { useSlotPicker, type SlotPicker } from '@/engine-kit/input/useSlotPicker';
import { useInterrupt } from '@/engine-kit/input/useInterrupt';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { useAudio } from '@/platform/audio/useAudio';
import { voiceText } from '@/platform/audio/voice';
import { useLocale } from '@/platform/i18n/useLocale';
import type { ModConfig } from '../schema';
import { editableAt, helpOf, parseToken, shownAt, tokenName, type ModAction, type ModEvent, type ModState } from '../logic';
import { messages } from '../logic/messages';
import { modDirector, type ModCtx } from './director';
import { CORD, cordY, frameOf, LISTEN, MARTINEL, mirrorAxis, slotRects, TIE, trayLayout, type CordKind, type Rect } from './layout';
import { TokenArt } from './beads';
import { Backdrop, Bow, Cord, DecoyCounter, Nests, Peg, Pin, Stall } from './scenery';
import css from './Scene.module.css';

type Props = SceneProps<ModConfig, ModState, ModAction, ModEvent>;
const px = (o: Record<string, string | number>) => o as CSSProperties;

/** „Mărgelele lui Martinel”: the cord between two blossoming branches, the stall with its tray, Martinel (games plan §2.C). */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const n = config.sequence.length;
  const first = parseToken(config.sequence[0]!);
  const kind: CordKind = first.kind === 'pic' ? 'pic' : 'bead';
  const rhythm = first.kind === 'act';
  const onRequest = config.checking === 'on-request';
  const { t } = useTranslation('games');
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();

  const rects = useMemo(() => slotRects(n, kind), [n, kind]);
  const tray = useMemo(() => trayLayout(config.tray.length, kind), [config.tray.length, kind]);
  const help = useMemo(() => helpOf(config), [config]);
  const words = messages[locale];
  const findTheBead = config.decoys.length > 0;

  // ------------------------------------------------------------------ the director
  const root = useRef<HTMLDivElement>(null);
  const el = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(id)}"]`) ?? null, []);
  const [oneShot, setOneShot] = useState<MartinelPose | null>(null);
  const oneShotTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(oneShotTimer.current), []);
  const combo = useRef({ n: 0 });
  const ctxRef = useRef<Omit<ModCtx, 'audio'>>(null as never);
  ctxRef.current = {
    speed: env.speed, reduced: env.reduced, el, flip: stage.flip, count: n, combo: combo.current,
    centre: (at) => ({ x: rects[at]!.x + rects[at]!.w / 2, y: rects[at]!.y + rects[at]!.h / 2 }),
    pose: (p, ms = 800) => {
      clearTimeout(oneShotTimer.current);
      setOneShot(p);
      if (p) oneShotTimer.current = setTimeout(() => setOneShot(null), ms * env.speed);
    },
  };
  useEffect(() => {
    registerDirector((e, signal) => modDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  // ------------------------------------------------------------------ slots and tray (engine-kit/input)
  const filled = useMemo(() => config.sequence.map((_, i) => {
    const tile = state.placed[i];
    if (tile !== null && tile !== undefined) return `t${tile}`;
    if (state.decoys.includes(i)) return `d${i}`;
    return editableAt(config, i) ? null : `g${i}`;
  }), [state, config]);
  // On a find-the-wrong-bead level every bead can be tapped; otherwise only the places to fill.
  const editable = useMemo(() => config.sequence.map((_, i) => findTheBead || editableAt(config, i)), [config, findTheBead]);
  const pickerRef = useRef<SlotPicker | null>(null);
  const firstEmpty = () => config.sequence.findIndex((_, i) => editableAt(config, i) && shownAt(state, config, i) === null);
  const picker = useSlotPicker({
    filled, editable, disabled: !interactive,
    onPlace: (tileId, slot) => {
      let at = slot;
      if (!editableAt(config, at)) { at = firstEmpty(); pickerRef.current?.choose(null); }
      if (at >= 0) dispatch({ type: 'place', tile: Number(tileId.slice(1)), at });
    },
    onClear: (slot) => {
      dispatch({ type: 'clear', at: slot });
      if (!editableAt(config, slot)) pickerRef.current?.choose(null);
    },
  });
  pickerRef.current = picker;

  const flipRef = (id: string) => (node: HTMLElement | null) => stage.flip.register(id, node);
  const tokenOf = (id: string) => (id[0] === 't' ? config.tray[Number(id.slice(1))]! : id[0] === 'd' ? config.decoys.find((d) => d.at === Number(id.slice(1)))!.shows : config.sequence[Number(id.slice(1))]!);
  const renderOnCord = (id: string, at: number) => (
    <span key={id} className={css.at} data-el={`at:${at}`} data-token={tokenOf(id)} data-kind={kind}>
      <span ref={id[0] === 't' ? flipRef(`bead:${id}`) : undefined} className={css.token}><TokenArt token={tokenOf(id)} /></span>
      {kind === 'pic' && <Peg />}
    </span>
  );
  const renderEmpty = (at: number) => (
    <span key={`e${at}`} className={css.ghost} data-el={`ghost:${at}`} data-kind={kind}>{kind === 'pic' && <Peg />}</span>
  );
  const slotLabel = (at: number, id: string | null) => {
    const what = id === null ? t('mod.empty') : tokenName(tokenOf(id), locale);
    return t(state.mark === at ? 'mod.slotMarked' : 'mod.slot', { n: at + 1, what });
  };
  const tiles: TrayTile[] = config.tray.map((tok, i) => ({ id: `t${i}`, index: i, home: tray.homes[i]!, label: t('mod.tile', { what: tokenName(tok, locale) }) }))
    .filter((x) => !state.placed.includes(x.index));

  // ------------------------------------------------------------------ the rhythm (act levels): „Ascultă”
  const [beat, setBeat] = useState<number | null>(null);
  const listening = useRef<AbortController | null>(null);
  // Stopping the rhythm also silences its line: `Promise.race` below lets the voice outlive the abort otherwise.
  const stopListening = useCallback(() => {
    const ac = listening.current;
    if (!ac || ac.signal.aborted) return;
    ac.abort();
    audioApi.stopVoice();
  }, [audioApi]);
  const listen = useCallback(async () => {
    stopListening();
    const ac = new AbortController();
    listening.current = ac;
    for (let i = 0; i < n && !ac.signal.aborted; i++) {
      const tok = shownAt(state, config, i);
      if (tok === null) break;
      setBeat(i);
      const line = tok === 'act-stomp' ? 'mod.say.stomp' : 'mod.say.clap';
      audioApi.playSfx(tok === 'act-stomp' ? 'stomp' : 'clap');
      if (!env.reduced) el(`at:${i}`)?.animate([{ translate: '0 0', scale: 1 }, { translate: '0 -14px', scale: 1.12 }, { translate: '0 0', scale: 1 }], { duration: 320 * env.speed, easing: 'ease-out' });
      await Promise.race([audioApi.speak(line), wait(1200 * env.speed, ac.signal)]);
      await wait(260 * env.speed, ac.signal);
    }
    if (!ac.signal.aborted) setBeat(null);
  }, [n, state, config, env.reduced, env.speed, el, audioApi, stopListening]);
  // The child's next press or key ends it (before it reaches the scene), so it never overlaps the director.
  useInterrupt(beat !== null, () => { stopListening(); setBeat(null); });
  // …and so does any event the queue starts playing (a hint, a dispatch from elsewhere).
  useEffect(() => { if (busy) { stopListening(); setBeat(null); } }, [busy, stopListening]);
  useEffect(() => () => listening.current?.abort(), []);
  // Classroom mode (games plan §2.C): the cord plays the rhythm once, so the class claps and stomps along first.
  const played = useRef(false);
  useEffect(() => {
    if (!rhythm || !interactive || played.current || document.documentElement.dataset.classroom !== 'true') return;
    played.current = true;
    void listen();
  }, [rhythm, interactive, listen]);

  // ------------------------------------------------------------------ Martinel's resting pose
  let restPose: MartinelPose = 'idle';
  if (state.status === 'won') restPose = 'cheer';
  else if (state.mark !== null) restPose = 'think';
  const pose: MartinelPose = oneShot ?? (audioApi.speaking && restPose !== 'cheer' ? 'talk' : restPose);
  const mascot = useAnchor('mascot');

  // ------------------------------------------------------------------ the help (also the `unit` anchor): the unit frame,
  // the mirror line (D-120) or the two frames of a `layers` cord (D-120), shapes above and colours below
  const unitAnchor = useAnchor(help !== null ? 'unit' : undefined);
  const unitRect: Rect | null = help?.kind === 'repeat' ? frameOf(rects, help.length, 14) : null;
  const axis = help?.kind === 'mirror' ? mirrorAxis(rects) : null;
  const layers = help?.kind === 'layers' ? (() => {
    const shape = frameOf(rects, help.shape, 14);
    const color = frameOf(rects, help.color, 28);
    const box: Rect = { x: Math.min(shape.x, color.x), y: Math.min(shape.y, color.y), w: 0, h: 0 };
    box.w = Math.max(shape.x + shape.w, color.x + color.w) - box.x;
    box.h = Math.max(shape.y + shape.h, color.y + color.h) - box.y;
    const rel = (r: Rect): Rect => ({ x: r.x - box.x, y: r.y - box.y, w: r.w, h: r.h });
    return { box, shape: rel(shape), color: rel(color) };
  })() : null;

  const empty = config.sequence.some((_, i) => shownAt(state, config, i) === null);
  const tieRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!onRequest || empty || state.status === 'won' || env.reduced) return;
    const id = setTimeout(() => tieRef.current?.animate([{ scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 420, easing: 'ease-in-out' }), 300);
    return () => clearTimeout(id);
  }, [onRequest, empty, state.status, env.reduced]);

  const pin = { left: MARTINEL.x + MARTINEL.w * 0.5 - 27, top: MARTINEL.y + MARTINEL.h * 0.585 - 31 };

  return (
    <div ref={root} className={css.scene} data-kind={kind} data-won={state.status === 'won' || undefined}>
      <span className={css.veil} data-fx="" aria-hidden="true" />
      <Backdrop />
      {unitRect && (
        <div ref={unitAnchor} className={css.unit} data-el="unit" data-shown={state.unit || undefined} data-testid="unit"
          style={px({ left: unitRect.x, top: unitRect.y, width: unitRect.w, height: unitRect.h })} aria-hidden="true">
          <span className={css.unitTab}>{t(config.unitHint === 'before' ? 'mod.model' : 'mod.repeats')}</span>
        </div>
      )}
      {axis && (
        <div ref={unitAnchor} className={css.mirror} data-el="unit" data-shown={state.unit || undefined} data-testid="unit"
          style={px({ left: axis.x - 30, top: axis.top, width: 60, height: axis.bottom - axis.top })} aria-hidden="true">
          <span className={css.mirrorLine} />
          <span className={css.unitTab}><MirrorIcon />{words.mirror}</span>
        </div>
      )}
      {layers && (
        <div ref={unitAnchor} className={css.layers} data-el="unit" data-shown={state.unit || undefined} data-testid="unit"
          style={px({ left: layers.box.x, top: layers.box.y, width: layers.box.w, height: layers.box.h })} aria-hidden="true">
          <span className={css.layerColor} style={px({ left: layers.color.x, top: layers.color.y, width: layers.color.w, height: layers.color.h })}>
            <span className={css.colorTab}>{words.colors}</span>
          </span>
          <span className={css.unit} data-shown="" style={px({ left: layers.shape.x, top: layers.shape.y, width: layers.shape.w, height: layers.shape.h })}>
            <span className={css.unitTab}>{words.shapes}</span>
          </span>
        </div>
      )}
      <Cord />
      <Stall pot={!rhythm} />
      <Nests homes={tray.homes} size={tray.size} kind={kind} away={config.tray.map((_, i) => state.placed.includes(i))} />
      {config.decoys.length > 1 && <DecoyCounter of={config.decoys.length} found={config.decoys.length - state.decoys.length} />}
      <div ref={mascot} className={css.martinel} data-pose={pose} data-testid="martinel"
        style={px({ left: MARTINEL.x, top: MARTINEL.y, width: MARTINEL.w, height: MARTINEL.h })}>
        <CharacterRenderer character="martinel" size={MARTINEL.h} idle={!busy || pose !== 'idle'} pose={pose} speed={env.speed}
          lean={pose === 'think' ? 6 : 0} />
      </div>
      <span className={css.pin} data-el="pin" data-shown={state.status === 'won' || undefined} style={px(pin)} aria-hidden="true"><Pin /></span>

      <SlotRow picker={picker} rects={rects} label={t(kind === 'pic' ? 'mod.story' : 'mod.cord')} slotLabel={slotLabel}
        renderTile={renderOnCord} renderEmpty={renderEmpty} marks={config.sequence.map((_, i) => (state.mark === i ? 'wrong' : null))} />
      {state.mark !== null && (
        <span className={css.badge} aria-hidden="true" data-testid="mark"
          style={px({ left: rects[state.mark]!.x + rects[state.mark]!.w - 30, top: rects[state.mark]!.y - 30 })}>?</span>
      )}
      {beat !== null && (
        <span className={css.say} aria-hidden="true" data-testid="say" style={px({ left: rects[beat]!.x + rects[beat]!.w / 2 - 110, top: rects[beat]!.y - 84 })}>
          {voiceText(shownAt(state, config, beat) === 'act-stomp' ? 'mod.say.stomp' : 'mod.say.clap', locale)}
        </span>
      )}

      <Tray picker={picker} tiles={tiles} size={{ w: tray.size, h: tray.size }} label={t(kind === 'pic' ? 'mod.trayPictures' : 'mod.tray')}
        renderTile={(id) => (
          <span ref={flipRef(`bead:${id}`)} className={css.trayToken} data-token={tokenOf(id)}><TokenArt token={tokenOf(id)} /></span>
        )} />

      {rhythm && (
        <StageButton rect={LISTEN} target="primary" variant="sun" anchor="listen" ariaLabel={t('mod.listen')} pressed={beat !== null} className={css.slabKey}
          disabled={!interactive} onTap={() => void listen()} data-testid="listen-button" label={<EarIcon />} style={{ zIndex: 40 }} />
      )}
      {onRequest && (
        <StageButton ref={tieRef} rect={TIE} target="primary" variant="success" anchor="tie" ariaLabel={t('mod.tieLabel')} className={css.slabKey}
          disabled={!interactive || state.status === 'won'} onTap={() => dispatch({ type: 'tie' })} data-testid="tie-button" style={{ zIndex: 40 }}
          label={<span className={css.tieLabel}><KnotIcon />{t('mod.tie')}</span>} />
      )}
      <span className={css.bow} data-el="bow" data-tied={state.status === 'won' || undefined} aria-hidden="true"
        style={px({ left: CORD.x1 - 96, top: cordY(CORD.x1 - 36) - 40 })}><Bow /></span>
      <span className={css.sparkle} data-el="sparkle" aria-hidden="true" />
    </div>
  );
}

function KnotIcon() {
  return (
    <svg viewBox="-30 -22 60 50" width="52" height="44" aria-hidden="true" focusable="false">
      <path d="M0 0C-16 -18 -28 -10 -25 0C-28 10 -16 18 0 0Z" fill="var(--apple-500)" stroke="var(--white)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 0C16 -18 28 -10 25 0C28 10 16 18 0 0Z" fill="var(--white)" stroke="var(--white)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M-2 2C-6 12 -9 20 -9 26M2 2C6 12 9 20 11 25" stroke="var(--white)" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle r="6" fill="var(--apple-500)" stroke="var(--white)" strokeWidth="3" />
    </svg>
  );
}

/** A small hand mirror for the mirror line's tab (D-120). */
function MirrorIcon() {
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" focusable="false" className={css.tabIcon}>
      <ellipse cx="16" cy="12" rx="9" ry="10" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <path d="M16 22V30" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <path d="M12 8C13 6 15 5 17 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function EarIcon() {
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
      <path d="M22 26C22 14 31 8 40 8C50 8 56 16 56 25C56 34 48 36 46 44C44 52 40 58 32 58C26 58 22 54 22 50" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      <path d="M32 26C32 20 36 18 40 18C44 18 46 22 46 25C46 30 40 31 40 36" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <path d="M8 22C4 28 4 36 8 42M14 26C12 30 12 34 14 38" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
