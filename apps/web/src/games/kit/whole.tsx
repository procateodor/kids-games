import type { ReactNode } from 'react';

const TIED = /(\p{L}+-\p{L}+)/u;
/**
 * A line of words in which a word with a little one tied to it („să-l”, „împinge-l”, „dintr-o”) stays whole at the end of a
 * line: browsers begin a new one after any hyphen, and no style turns that off. The words are as they were, for who listens to them too.
 */
export const whole = (text: ReactNode): ReactNode =>
  typeof text === 'string' && TIED.test(text)
    ? text.split(TIED).map((part, i) => (i % 2 && part.split('-').some((w) => w.length < 4) ? <span key={i} className="whitespace-nowrap">{part}</span> : part))
    : text;
