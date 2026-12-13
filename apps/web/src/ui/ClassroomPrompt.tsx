import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { setClassroomMode, shouldOfferClassroom } from '@/platform/settings/classroom';
import { LazyModal } from './lazy';
import { Button } from './Button';
import { MascotHead } from './scenery/MascotHead';

const v = (n: string) => `var(${n})`;

/**
 * A painted class (D-102, app plan §2): the interactive board with Țup on its glade, and the pupils' desks in front of
 * it. Decorative; palette colours inline, like every painted picture.
 */
function ClassBoard() {
  return (
    <svg viewBox="0 0 320 156" width="100%" style={{ display: 'block', maxWidth: 360, margin: '0 auto 16px' }} aria-hidden="true" focusable="false">
      <ellipse cx="160" cy="146" rx="150" ry="8" fill={v('--ink-900')} opacity="0.08" />
      {/* the board on its stand */}
      <rect x="152" y="96" width="16" height="44" rx="4" fill={v('--ink-500')} />
      <rect x="44" y="4" width="232" height="100" rx="12" fill={v('--ink-700')} />
      <rect x="52" y="12" width="216" height="84" rx="6" fill={v('--sky-200')} />
      <path d="M52 70 C 100 54 150 58 200 66 C 230 70 252 62 268 60 V90 Q268 96 262 96 H58 Q52 96 52 90 Z" fill={v('--grass-400')} />
      <circle cx="238" cy="32" r="10" fill={v('--sun-400')} />
      <g transform="translate(136 38)"><MascotHead who="tup" size={48} /></g>
      <path d="M196 84 L214 62 C 216 58 222 62 219 65 Z" fill={v('--carrot-500')} />
      <path d="M217 62 l5 -8 M218 63 l8 -3" stroke={v('--leaf-500')} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M96 78 h22 m-6 -6 l6 6 -6 6" stroke={v('--white')} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.9" />
      {/* desks, from behind, with their pupils */}
      {[[38, '--violet-500', '--earth-700'], [124, '--carrot-500', '--ink-700'], [210, '--water-400', '--wood-800']].map(([x, shirt, hair]) => (
        <g key={x as number} transform={`translate(${x} 0)`}>
          <rect x="0" y="128" width="72" height="8" rx="3" fill={v('--wood-400')} />
          <rect x="6" y="136" width="6" height="14" rx="2" fill={v('--wood-600')} /><rect x="60" y="136" width="6" height="14" rx="2" fill={v('--wood-600')} />
          <path d="M18 128 C 18 112 54 112 54 128 Z" fill={v(shirt as string)} />
          <circle cx="36" cy="106" r="11" fill={v(hair as string)} />
        </g>
      ))}
    </svg>
  );
}

/** „Ești la o tablă interactivă?”: offered once on the library on a wide touch screen (doc 04 §10.1). */
export function ClassroomPrompt() {
  const { t } = useTranslation('shell');
  const [open, setOpen] = useState(shouldOfferClassroom);
  const answer = (on: boolean) => {
    useSettings.getState().set('classroomPromptSeen', true);
    if (on) setClassroomMode(true);
    setOpen(false);
  };
  return (
    <LazyModal open={open} onClose={() => answer(false)} title={t('classroomPrompt.title')}
      footer={<>
        <Button variant="quiet" size="lg" onClick={() => answer(false)}>{t('classroomPrompt.later')}</Button>
        <Button size="lg" icon="teacher" onClick={() => answer(true)} data-testid="classroom-accept">{t('classroomPrompt.accept')}</Button>
      </>}>
      <ClassBoard />
      <p>{t('classroomPrompt.body')}</p>
    </LazyModal>
  );
}
