import { useState, type ReactNode } from 'react';
import { Gift, RotateCcw } from 'lucide-react';
import { Button, Card, CardDescription, CardTitle, Tabs, TabsContent, TabsList, TabsTrigger } from '@poiana/ui';
import {
  CHARACTER_IDS, EXPRESSIONS, POSES, Character, CharacterWithBubble, SpeechBubble, characterInfo,
  type CharacterId, type Expression, type Pose,
} from '@ui/characters';
import { Cell, Demo, Section } from '../kit';
import type { RunbookSection } from './index';

const FRIENDS: CharacterId[] = ['tup', 'martinel', 'ilinca'];
const BUDDIES: CharacterId[] = ['oac', 'mimi', 'nori', 'sori'];
const SIZES = [32, 48, 64, 96, 160, 240] as const;

function Cast() {
  return (
    <Section id="characters-cast" title="Cast"
      description="Original characters drawn in code from a few geometric shapes, in three flat tones each: the body, a darker shade for whatever sits behind it (arms, feet, the backs of ears) and one light patch (a belly, a muzzle). Solid dot eyes, a short mouth, no outlines, no gradients, no gloss. A flat tinted shadow under each. Each has a small idle movement of its own that keeps going smoothly: Țup's ears bend as they sway (and one flicks now and then), Martinel flicks an ear, Ilinca's antennae bend and a ripple runs down her body, Oac croaks, Mimi's heart beats, Nori floats and Sori's rays shine (two of the rays are its arms). They keep their colours in every theme and in dark mode.">
      <Demo label="The friends" note="idle: breathing, blinking, bending ears and antennae, a ripple, an ear flick" className="grid gap-4 sm:grid-cols-3">
        {FRIENDS.map((who) => <Lineup key={who} who={who} />)}
      </Demo>
      <Demo label="Dot buddies" note="idle: a croak, a heartbeat, a float, a shine" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BUDDIES.map((who) => <Lineup key={who} who={who} />)}
      </Demo>
    </Section>
  );
}

function Lineup({ who }: { who: CharacterId }) {
  const { name, blurb } = characterInfo(who);
  return (
    <div className="slab-border grid justify-items-center gap-2 rounded-2xl bg-card p-4 text-center">
      <Character who={who} size={140} label={name} />
      <span className="text-h3 font-black text-heading">{name}</span>
      <span className="text-caption text-muted-foreground">{blurb}</span>
      <code className="text-caption text-subtle">who="{who}"</code>
    </div>
  );
}

/** One tab per character; only the open tab is mounted, so only its characters animate. */
function CharacterTabs({ children }: { children: (who: CharacterId) => ReactNode }) {
  return (
    <Tabs defaultValue={CHARACTER_IDS[0]}>
      <TabsList className="flex-wrap">
        {CHARACTER_IDS.map((who) => <TabsTrigger key={who} value={who}>{characterInfo(who).name}</TabsTrigger>)}
      </TabsList>
      {CHARACTER_IDS.map((who) => (
        <TabsContent key={who} value={who} className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-5 rounded-2xl slab-border bg-card p-5">
          {children(who)}
        </TabsContent>
      ))}
    </Tabs>
  );
}

/** Each friend hops when its key is pressed (the `react` counter). */
function Reactions() {
  const [hops, setHops] = useState<Partial<Record<CharacterId, number>>>({});
  return (
    <>
      {[...FRIENDS, ...BUDDIES].map((who) => (
        <Cell key={who} label={characterInfo(who).name}>
          <div className="grid justify-items-center gap-2">
            <Character who={who} size={110} react={hops[who] ?? 0} />
            <Button size="sm" variant="neutral" onClick={() => setHops((h) => ({ ...h, [who]: (h[who] ?? 0) + 1 }))}>Hop</Button>
          </div>
        </Cell>
      ))}
    </>
  );
}

function Poses() {
  return (
    <Section id="characters-poses" title="Poses"
      description="Each pose moves the rig's parts (body, head, arms, ears) with Motion springs, then plays a gentle loop on top; jumps squash before take-off, stretch in the air and squash on landing, with ears and arms a beat behind. Off screen, with motion={false} or under reduced motion the character holds the pose still. Every size is crisp vector, so poses stay as sharp in motion as standing still.">
      <Demo label="Every pose, one character at a time" note="tabs keep a single character animating, so the page stays smooth" className="block">
        <CharacterTabs>
          {(who) => POSES.map((p) => <Cell key={p} label={p}><Character who={who} pose={p} size={120} /></Cell>)}
        </CharacterTabs>
      </Demo>
      <Demo label="Reaction" note="react={n}: raise it (a tap, a right answer) and the character crouches, hops with a stretch, lands with a squash and beams">
        <Reactions />
      </Demo>
      <Demo label="Static" note="motion={false}: the same poses as still frames (effects included), as reduced motion shows them">
        {POSES.map((p) => <Cell key={p} label={p}><Character who="tup" pose={p} size={88} motion={false} /></Cell>)}
      </Demo>
      <Demo label="Facing left" note="flip mirrors the body; effects stay readable">
        <Cell label="point"><Character who="martinel" pose="point" size={120} /></Cell>
        <Cell label="point + flip"><Character who="martinel" pose="point" size={120} flip /></Cell>
        <Cell label="think + flip"><Character who="sori" pose="think" size={120} flip /></Cell>
        <Cell label="sleep + flip"><Character who="nori" pose="sleep" size={120} flip /></Cell>
      </Demo>
    </Section>
  );
}

function Expressions() {
  return (
    <Section id="characters-expressions" title="Expressions"
      description="The face on its own: eyes, brows and mouth. A pose brings its own face (cheer is excited, sad is sad); the expression prop overrides it, except while asleep. Open eyes blink.">
      <Demo label="Every expression, one character at a time" note="idle pose" className="block">
        <CharacterTabs>
          {(who) => EXPRESSIONS.map((e) => <Cell key={e} label={e}><Character who={who} expression={e} size={120} /></Cell>)}
        </CharacterTabs>
      </Demo>
      <Demo label="Pose and face together">
        <Cell label="wave + wink"><Character who="tup" pose="wave" expression="wink" size={120} /></Cell>
        <Cell label="talk + excited"><Character who="mimi" pose="talk" expression="excited" size={120} /></Cell>
        <Cell label="point + surprised"><Character who="oac" pose="point" expression="surprised" size={120} /></Cell>
        <Cell label="idle + sleepy"><Character who="ilinca" expression="sleepy" size={120} /></Cell>
      </Demo>
    </Section>
  );
}

function Sizes() {
  return (
    <Section id="characters-sizes" title="Sizes"
      description="One drawing at any size. The silhouettes stay readable down to 32 px (a list row, a toast); every size is drawn as crisp vector shapes (no pixel effects), so they stay sharp in motion too.">
      <Demo label="32 to 240 px" className="items-end">
        {SIZES.map((s) => <Cell key={s} label={`${s}px`}><Character who="tup" size={s} /></Cell>)}
      </Demo>
      <Demo label="The cast at 32 px" note="as in a toast or a list" className="items-end">
        {CHARACTER_IDS.map((who) => <Cell key={who} label={characterInfo(who).name}><Character who={who} size={32} /></Cell>)}
      </Demo>
      <Demo label="Moving and still" note="pure vector at every size: as sharp in motion as standing still" className="items-end">
        <Cell label="moving"><Character who="martinel" pose="wave" size={160} /></Cell>
        <Cell label="still"><Character who="martinel" pose="wave" size={160} motion={false} /></Cell>
        <Cell label="moving"><Character who="oac" pose="cheer" size={160} /></Cell>
        <Cell label="still"><Character who="oac" pose="cheer" size={160} motion={false} /></Cell>
      </Demo>
    </Section>
  );
}

function Bubbles() {
  return (
    <Section id="characters-bubbles" title="Speech bubbles"
      description="What a character says: a card with a hairline and a tail that points at the speaker. It pops in with a spring. While a character is still writing, three dots bounce (a status for screen readers).">
      <Demo label="Tails" stage="muted" className="gap-8 p-8">
        <Cell label="left"><SpeechBubble tail="left">Bună! Eu sunt Țup.</SpeechBubble></Cell>
        <Cell label="right"><SpeechBubble tail="right">Hai să ne jucăm!</SpeechBubble></Cell>
        <Cell label="top"><SpeechBubble tail="top">Uite aici!</SpeechBubble></Cell>
        <Cell label="bottom"><SpeechBubble tail="bottom">Ce frumos!</SpeechBubble></Cell>
        <Cell label="bottom, start"><SpeechBubble tail="bottom" tailAlign="start">Încă o dată?</SpeechBubble></Cell>
        <Cell label="none"><SpeechBubble tail="none">Fără coadă.</SpeechBubble></Cell>
      </Demo>
      <Demo label="Sizes" stage="muted" className="items-end gap-8 p-8">
        <Cell label="sm"><SpeechBubble size="sm" tail="bottom">Bravo!</SpeechBubble></Cell>
        <Cell label="md"><SpeechBubble size="md" tail="bottom">Bravo, ai reușit!</SpeechBubble></Cell>
        <Cell label="lg"><SpeechBubble size="lg" tail="bottom">Bravo, ai reușit!</SpeechBubble></Cell>
      </Demo>
      <Demo label="Tones and typing" stage="muted" className="gap-8 p-8">
        <Cell label="typing"><SpeechBubble tail="left" typing /></Cell>
        <Cell label="typing, lg"><SpeechBubble tail="left" size="lg" typing /></Cell>
        <Cell label="info"><SpeechBubble tail="left" tone="info">Atinge steluța.</SpeechBubble></Cell>
        <Cell label="success"><SpeechBubble tail="left" tone="success">Corect!</SpeechBubble></Cell>
        <Cell label="super"><SpeechBubble tail="left" tone="super">Rundă bonus!</SpeechBubble></Cell>
      </Demo>
      <Demo label="Character with bubble" className="grid gap-8 md:grid-cols-2">
        <CharacterWithBubble who="tup" side="right">Bună! Azi numărăm morcovi. Ești gata?</CharacterWithBubble>
        <CharacterWithBubble who="ilinca" side="left" pose="point">Floarea asta începe cu „F”.</CharacterWithBubble>
        <CharacterWithBubble who="martinel" side="right" typing />
        <CharacterWithBubble who="mimi" side="top" pose="cheer" bubbleSize="lg" tone="success">Super!</CharacterWithBubble>
      </Demo>
    </Section>
  );
}

function InContext() {
  return (
    <Section id="characters-context" title="In context"
      description="How the cast lives in the app: a gentle empty state, a quest reward, a celebration. No timers, no losing: a buddy keeps a child company and cheers what they did.">
      <Demo label="Empty state" className="grid gap-6 md:grid-cols-3">
        <Card className="grid justify-items-center gap-2 p-6 text-center">
          <Character who="nori" pose="sleep" size={128} label="Nori doarme" />
          <CardTitle>Albumul e gol, deocamdată</CardTitle>
          <CardDescription>Joacă un joc și primești primul abțibild.</CardDescription>
          <Button className="mt-2">Hai la joacă</Button>
        </Card>
        <Card className="grid justify-items-center gap-2 p-6 text-center">
          <Character who="oac" pose="think" size={128} label="Oac se gândește" />
          <CardTitle>Nicio misiune azi</CardTitle>
          <CardDescription>Revin-o mâine pentru o misiune nouă.</CardDescription>
        </Card>
        <Card className="grid justify-items-center gap-2 p-6 text-center">
          <Character who="sori" pose="sad" size={128} label="Sori e puțin trist" />
          <CardTitle>Nu am găsit nimic</CardTitle>
          <CardDescription>Încearcă alt cuvânt.</CardDescription>
          <Button variant="neutral" className="mt-2" leading={<RotateCcw aria-hidden />}>Încearcă iar</Button>
        </Card>
      </Demo>
      <Demo label="Quest reward" className="grid max-w-xl">
        <Card variant="warning" padding="lg" className="flex flex-wrap items-center gap-5">
          <Character who="mimi" pose="cheer" size={120} label="Mimi se bucură" />
          <div className="grid gap-2">
            <span className="text-h2 font-black">Misiune gata!</span>
            <span className="text-body">Ai potrivit 10 culori. Mimi îți dă un scut.</span>
            <Button variant="gold" className="w-fit" leading={<Gift aria-hidden />}>Ia recompensa</Button>
          </div>
        </Card>
      </Demo>
      <Demo label="Celebration" className="grid">
        <div className="grid justify-items-center gap-4 rounded-3xl bg-success-soft p-5 text-center sm:p-8">
          <div className="flex items-end gap-2">
            <span className="hidden sm:block"><Character who="sori" pose="cheer" size={96} /></span>
            <Character who="tup" pose="celebrate" size={180} label="Țup sărbătorește" />
            <span className="hidden sm:block"><Character who="oac" pose="cheer" size={96} /></span>
          </div>
          <span className="text-display font-black text-success-text">Bravo!</span>
          <span className="text-body text-success-text">Ai terminat toate nivelurile din grădină.</span>
          <Button size="lg">Continuă</Button>
        </div>
      </Demo>
    </Section>
  );
}

function Picker<T extends string>({ label, options, value, onChange, name }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void; name?: (v: T) => string }) {
  return (
    <div className="grid gap-2">
      <span className="text-caption font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <Button key={o} size="sm" variant={value === o ? 'secondary' : 'neutral'} aria-pressed={value === o} onClick={() => onChange(o)} className="normal-case tracking-normal">
            {name ? name(o) : o}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Playground() {
  const [who, setWho] = useState<CharacterId>('tup');
  const [pose, setPose] = useState<Pose>('wave');
  const [expression, setExpression] = useState<Expression | 'auto'>('auto');
  const [animated, setAnimated] = useState(true);
  const [flip, setFlip] = useState(false);
  const attrs = [
    `who="${who}"`, `pose="${pose}"`, expression !== 'auto' && `expression="${expression}"`,
    !animated && 'motion={false}', flip && 'flip',
  ].filter(Boolean).join(' ');
  return (
    <Section id="characters-playground" title="Playground"
      description="Pick a character, a pose and a face. Switching poses springs the parts from where they are to where the new pose holds them.">
      <div className="grid gap-6 rounded-2xl bg-muted p-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-5">
          <Picker label="Character" options={CHARACTER_IDS} value={who} onChange={setWho} name={(id) => characterInfo(id).name} />
          <Picker label="Pose" options={POSES} value={pose} onChange={setPose} />
          <Picker label="Expression" options={['auto', ...EXPRESSIONS] as const} value={expression} onChange={setExpression} />
          <div className="grid gap-2">
            <span className="text-caption font-extrabold uppercase tracking-[0.08em] text-muted-foreground">Options</span>
            <div className="flex flex-wrap gap-2">
              {([['motion', animated, setAnimated], ['flip', flip, setFlip]] as const).map(([name, on, set]) => (
                <Button key={name} size="sm" variant={on ? 'secondary' : 'neutral'} aria-pressed={on} onClick={() => set((v) => !v)} className="normal-case tracking-normal">
                  {name}: {on ? 'on' : 'off'}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div className="slab-border grid content-center justify-items-center gap-3 rounded-3xl bg-card p-6">
          <Character who={who} pose={pose} expression={expression === 'auto' ? undefined : expression} size={240} motion={animated} flip={flip} label={characterInfo(who).name} />
          <code className="max-w-full text-center text-caption break-words text-subtle">{`<Character ${attrs} />`}</code>
        </div>
      </div>
    </Section>
  );
}

export const CHARACTERS_SECTIONS: RunbookSection[] = [
  { id: 'characters-cast', title: 'Cast', group: 'Characters', Component: Cast },
  { id: 'characters-poses', title: 'Poses', group: 'Characters', Component: Poses },
  { id: 'characters-expressions', title: 'Expressions', group: 'Characters', Component: Expressions },
  { id: 'characters-sizes', title: 'Sizes', group: 'Characters', Component: Sizes },
  { id: 'characters-bubbles', title: 'Speech bubbles', group: 'Characters', Component: Bubbles },
  { id: 'characters-context', title: 'In context', group: 'Characters', Component: InContext },
  { id: 'characters-playground', title: 'Playground', group: 'Characters', Component: Playground },
];
