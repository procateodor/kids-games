import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { CharacterRenderer, type MartinelPose, type TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { useEvery } from './motion';
import hero from './Hero.module.css';
import css from './Cast.module.css';

/*
 * Țup and Martinel on the landing (D-098): their eyes follow the mouse and their heads lean towards it, a tap makes
 * them cheer with a burst of hearts, Țup hops now and then and Martinel waves. Decorative (aria-hidden): every
 * reaction is a bonus, nothing depends on it. Under reduced motion or on touch screens the eyes rest.
 */
type Gaze = { x: number; y: number };
const REST: Gaze = { x: 0, y: 0 };
const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));
const reduced = () => document.documentElement.dataset.reducedMotion === 'true';
const HEARTS = ['--apple-500', '--blush', '--sun-400', '--dir-left', '--violet-300'];

function useGaze(ref: React.RefObject<HTMLElement | null>, mirrored: boolean): Gaze {
  const [gaze, setGaze] = useState<Gaze>(REST);
  useEffect(() => {
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced() || !ref.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = ref.current!.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
        const dy = (e.clientY - (r.top + r.height * 0.3)) / (window.innerHeight / 2);
        const next = { x: clamp(dx * 5, 4) * (mirrored ? -1 : 1), y: clamp(dy * 4, 3) };
        setGaze((g) => (Math.abs(g.x - next.x) < 0.25 && Math.abs(g.y - next.y) < 0.25 ? g : next));
      });
    };
    const leave = () => setGaze(REST);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, [ref, mirrored]);
  return gaze;
}

function Hearts({ seed }: { seed: number }) {
  return (
    <span className={css.hearts}>
      {HEARTS.map((c, i) => (
        <svg key={`${seed}-${i}`} viewBox="0 0 24 22" className={css.heart}
          style={{ '--_a': `${-60 + i * 30 + ((seed * 7) % 13)}deg`, '--_d': `${i * 40}ms` } as CSSProperties}>
          <path d="M12 21 C 4 15 1 11 1 7 A 5.5 5.5 0 0 1 12 4 A 5.5 5.5 0 0 1 23 7 C 23 11 20 15 12 21 Z" fill={`var(${c})`} />
        </svg>
      ))}
    </span>
  );
}

/** The friends take turns: one line each, a bubble above the speaker's head while their mouth moves. */
const LINES = [['tup', 'welcome.sayTup1'], ['bear', 'welcome.sayBear1'], ['tup', 'welcome.sayTup2'], ['bear', 'welcome.sayBear2'],
  ['tup', 'welcome.sayTup3'], ['bear', 'welcome.sayBear3']] as const;

function Bubble({ text, side }: { text: string; side: 'tup' | 'bear' }) {
  return <span key={text} className={css.say} data-side={side}>{text}</span>;
}

export function Cast() {
  const { t } = useTranslation('shell');
  const [line, setLine] = useState(0);
  const tupRef = useRef<HTMLSpanElement>(null);
  const bearRef = useRef<HTMLSpanElement>(null);
  const tupGaze = useGaze(tupRef, false);
  const bearGaze = useGaze(bearRef, true);
  const [tup, setTup] = useState<TupPose>('idle');
  const [bear, setBear] = useState<MartinelPose>('idle');
  const [wave, setWave] = useState(false);
  const [burst, setBurst] = useState<{ who: 'tup' | 'bear'; seed: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Now and then: Țup hops, then Martinel claps; a little later Martinel waves.
  useEvery(6200, () => {
    setTup('cheer'); later(() => setTup('idle'), 760);
    later(() => { setBear('clap'); later(() => setBear('idle'), 900); }, 1500);
  });
  useEvery(9400, () => { setWave(true); later(() => setWave(false), 1700); });
  useEvery(4200, () => {
    const next = (line + 1) % LINES.length;
    setLine(next);
    if (LINES[next]![0] === 'tup') { setTup((p) => (p === 'idle' ? 'talk' : p)); later(() => setTup((p) => (p === 'talk' ? 'idle' : p)), 1500); }
    else { setBear((p) => (p === 'idle' ? 'talk' : p)); later(() => setBear((p) => (p === 'talk' ? 'idle' : p)), 1500); }
  });
  const [who, key] = LINES[line]!;

  const poke = (who: 'tup' | 'bear') => {
    if (reduced()) return;
    setBurst({ who, seed: Date.now() });
    later(() => setBurst(null), 1100);
    if (who === 'tup') { setTup('cheer'); later(() => setTup('idle'), 900); }
    else { setBear('cheer'); later(() => setBear('idle'), 1300); }
  };

  return (
    <>
      <span ref={tupRef} className={`${hero.tup} ${css.friend}`} style={{ '--_tilt': `${tupGaze.x * 1.6}deg` } as CSSProperties}
        onPointerDown={() => poke('tup')}>
        <span className={css.castShadow} />
        {who === 'tup' && <Bubble text={t(key)} side="tup" />}
        <CharacterRenderer character="tup" size={330} idle pose={tup} gaze={tupGaze} />
        {burst?.who === 'tup' && <Hearts seed={burst.seed} />}
      </span>
      <span ref={bearRef} className={`${hero.martinel} ${css.friend}`} data-wave={wave || undefined}
        style={{ '--_tilt': `${bearGaze.x * 1.2}deg` } as CSSProperties} onPointerDown={() => poke('bear')}>
        <span className={css.castShadow} />
        {who === 'bear' && <Bubble text={t(key)} side="bear" />}
        <CharacterRenderer character="martinel" size={365} idle pose={bear} gaze={bearGaze} facing="left" />
        {burst?.who === 'bear' && <Hearts seed={burst.seed} />}
      </span>
    </>
  );
}
