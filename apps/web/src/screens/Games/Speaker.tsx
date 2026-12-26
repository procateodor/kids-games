import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import { SayAgain } from '@/platform/audio/SayAgain';
import { useSpeech } from '@/platform/audio/useSpeech';

/** A friend on the hub as a key that says their line aloud, for a line said only when asked for; only the friend where nothing can speak. */
export function Speaker({ line, label, locale, children }: { line: string; label: string; locale: Locale; children: ReactNode }) {
  return <SayAgain voice={useSpeech(locale)} line={line} label={label} className="block">{children}</SayAgain>;
}
