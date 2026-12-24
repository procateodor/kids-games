import type { SkillId, Text } from './types';

const T = (ro: string, en: string): Text => ({ ro, en });

/** What each skill does, in the one line its card shows. A file of its own: the first cards come well after a run has begun. */
export const SKILL_LINES: Record<SkillId, Text> = {
  twin: T('Încă un jet lângă primul.', 'One more stream beside the first.'),
  side: T('Un jet la stânga și unul la dreapta.', 'A stream to the left and one to the right.'),
  back: T('Un jet și în spatele tău.', 'A stream behind you too.'),
  diag: T('Două jeturi pieziș, în față.', 'Two slanted streams ahead.'),
  bounce: T('Stropii sar din pereți: încă o săritură.', 'Drops bounce off walls: one more bounce.'),
  pierce: T('Stropii trec prin încă un Noroieț.', 'Drops pass through one more Mudling.'),
  big: T('Stropi mai mari: spală cu 25% mai mult.', 'Bigger drops: they wash 25% more.'),
  pump: T('Stropești cu 15% mai des.', 'You spray 15% more often.'),
  reach: T('Stropii zboară cu 25% mai departe.', 'Drops fly 25% farther.'),
  bubble: T('Oprește o pată de noroi. Crește la loc în fiecare cameră.', 'It takes one splat of mud. It grows back in every room.'),
  rainbow: T('Un inel se rotește în jurul tău și spală ce atinge.', 'A ring turns round you and washes what it touches.'),
  puddle: T('Lași băltoace în urmă: Noroieții merg încet prin ele.', 'You leave puddles behind: Mudlings wade slowly through them.'),
  magnet: T('Aduni stropii de 3 ori mai de departe.', 'You gather drops from 3 times as far.'),
  heart: T('Primești înapoi o strălucire.', 'You get one shine back.'),
  shine: T('O strălucire în plus, până la capătul potecii.', 'One more shine, to the end of the trail.'),
  sprinkler: T('Stropești și din mers, la jumătate de putere.', 'You spray while walking too, at half strength.'),
  cold: T('Noroieții stropiți merg mai încet.', 'Sprayed Mudlings move more slowly.'),
  foam: T('Un Noroieț spălat face spumă care îi spală pe cei din jur.', 'A washed Mudling bursts into foam that washes those nearby.'),
  chain: T('Stropul sare la încă un Noroieț din apropiere.', 'A drop hops on to one more Mudling nearby.'),
  step: T('Mergi cu 10% mai repede.', 'You walk 10% faster.'),
  calm: T('Noroieții își pregătesc mișcările cu 20% mai încet.', 'Mudlings take 20% longer to wind up.'),
  tank: T('Din când în când, un strop uriaș care spală triplu.', 'Now and then, a giant drop that washes three times as much.'),
  geyser: T('Din când în când țâșnește apă sub un Noroieț.', 'Now and then water bursts up under a Mudling.'),
  cloud: T('Un norișor plouă pe câte un Noroieț.', 'A little cloud rains on a Mudling at a time.'),
  lucky: T('Aduni cu 30% mai mulți stropi.', 'You gather 30% more drops.'),
  towel: T('După o pată de noroi, ești ferit mai mult timp.', 'After a splat of mud you are safe for longer.'),
  burst: T('Fiecare stropit se repetă o dată.', 'Every spray is repeated once.'),
  focus: T('Stai o secundă pe loc: speli cu 25% mai mult.', 'Stand still for a second: you wash 25% more.'),
};
