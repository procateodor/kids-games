import { useState } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, ArrowRight, Bird, BookOpen, Bold, Calculator, Cat, Dog, Italic, LayoutGrid, List, Lock, Mail, Music, Palette, Rocket, Sprout, Star,
  Underline, User, Volume2,
} from 'lucide-react';
import { Button, Card } from '@poiana/ui';
import {
  Checkbox, ChoiceCard, ChoiceGroup, Combobox, ErrorSummary, ActionInput, Field, Fieldset, Input, InputButton, InputWithAction, Label, NumberStepper, PasswordInput, PinInput, RadioGroup,
  RadioGroupItem, SearchInput, SegmentedControl, SegmentedControlItem, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger,
  SelectValue, Slider, Switch, Textarea, ToggleGroup, ToggleGroupItem, type ChoiceFeedback, type ComboboxOption, type ErrorSummaryItem,
} from '@ui/components/forms';
import { Cell, Demo, Section } from '../kit';
import type { RunbookSection } from './index';

/* ------------------------------------------------------------------ small drawings (no assets) */

/** A three-stripe flag drawn from palette colours (decorative: the language name sits next to it). */
function Flag({ stripes, horizontal = false }: { stripes: [string, string, string]; horizontal?: boolean }) {
  return (
    <svg viewBox="0 0 30 20" aria-hidden className="h-4 w-6 shrink-0 overflow-hidden rounded-[3px]">
      {stripes.map((c, i) => (horizontal ? <rect key={i} x={0} y={(i * 20) / 3} width={30} height={20 / 3 + 0.2} className={c} /> : <rect key={i} x={i * 10} y={0} width={10.2} height={20} className={c} />))}
      <rect x={0.5} y={0.5} width={29} height={19} rx={2.5} className="fill-none stroke-black/15" />
    </svg>
  );
}
const FLAGS = {
  ro: <Flag stripes={['fill-blue-700', 'fill-yellow-500', 'fill-red-600']} />,
  fr: <Flag stripes={['fill-blue-700', 'fill-white', 'fill-red-600']} />,
  it: <Flag stripes={['fill-green-600', 'fill-white', 'fill-red-600']} />,
  de: <Flag stripes={['fill-black', 'fill-red-600', 'fill-yellow-500']} horizontal />,
  hu: <Flag stripes={['fill-red-600', 'fill-white', 'fill-green-600']} horizontal />,
  bg: <Flag stripes={['fill-white', 'fill-green-600', 'fill-red-600']} horizontal />,
};

const SHAPES = {
  circle: <svg viewBox="0 0 80 80"><circle cx={40} cy={36} r={28} className="fill-blue-600" /><circle cx={40} cy={32} r={28} className="fill-blue-500" /></svg>,
  square: <svg viewBox="0 0 80 80"><rect x={12} y={12} width={56} height={56} rx={10} className="fill-gold-600" /><rect x={12} y={8} width={56} height={56} rx={10} className="fill-gold-500" /></svg>,
  triangle: <svg viewBox="0 0 80 80"><path d="M40 12 70 68H10Z" strokeLinejoin="round" strokeWidth={8} className="fill-green-600 stroke-green-600" /><path d="M40 8 70 64H10Z" strokeLinejoin="round" strokeWidth={8} className="fill-green-500 stroke-green-500" /></svg>,
  star: <svg viewBox="0 0 80 80"><path d="m40 10 9 19 21 3-15 14 4 21-19-10-19 10 4-21-15-14 21-3Z" strokeLinejoin="round" strokeWidth={5} className="fill-purple-500 stroke-purple-500" /></svg>,
};

const CITIES: ComboboxOption[] = [
  { value: 'bucuresti', label: 'București', group: 'Muntenia' },
  { value: 'ploiesti', label: 'Ploiești', group: 'Muntenia' },
  { value: 'cluj', label: 'Cluj-Napoca', group: 'Transilvania' },
  { value: 'brasov', label: 'Brașov', group: 'Transilvania' },
  { value: 'sibiu', label: 'Sibiu', group: 'Transilvania' },
  { value: 'iasi', label: 'Iași', group: 'Moldova' },
  { value: 'suceava', label: 'Suceava', group: 'Moldova' },
  { value: 'timisoara', label: 'Timișoara', group: 'Banat' },
  { value: 'constanta', label: 'Constanța', group: 'Dobrogea', keywords: ['mare', 'litoral'] },
  { value: 'craiova', label: 'Craiova', group: 'Oltenia' },
  { value: 'oradea', label: 'Oradea', group: 'Crișana', disabled: true },
];

const LANGUAGES: ComboboxOption[] = [
  { value: 'ro', label: 'Română', icon: FLAGS.ro, keywords: ['romanian'] },
  { value: 'hu', label: 'Maghiară', icon: FLAGS.hu, keywords: ['magyar', 'hungarian'] },
  { value: 'de', label: 'Germană', icon: FLAGS.de, keywords: ['deutsch', 'german'] },
  { value: 'fr', label: 'Franceză', icon: FLAGS.fr, keywords: ['français', 'french'] },
  { value: 'it', label: 'Italiană', icon: FLAGS.it, keywords: ['italiano', 'italian'] },
  { value: 'bg', label: 'Bulgară', icon: FLAGS.bg, keywords: ['bulgarian'], disabled: true },
];

const RO_PIN = (i: number, n: number) => `Cifra ${i} din ${n}`;

/** The same e-mail with its key inside the field. */
function EmailInside() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  return (
    <Field label="Adresa de e-mail" error={touched && email.trim() !== '' && !ok ? 'Scrieți o adresă de e-mail întreagă.' : undefined} reserveMessage>
      <ActionInput type="email" placeholder="nume@exemplu.ro" leading={<Mail aria-hidden />} value={email} autoComplete="off"
        onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} actionLabel="Anunțați-mă" actionIcon={<ArrowRight aria-hidden />} actionType="button" actionDisabled={!ok} />
    </Field>
  );
}

/** An e-mail with its key: off until the address is whole, an error only once the field is left with a wrong one. */
function EmailAction() {
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  return (
    <Field label="Adresa de e-mail" error={touched && email.trim() !== '' && !ok ? 'Scrieți o adresă de e-mail întreagă.' : undefined} reserveMessage>
      <InputWithAction type="email" placeholder="nume@exemplu.ro" leading={<Mail aria-hidden />} value={email} autoComplete="off"
        onChange={(e) => setEmail(e.target.value)} onBlur={() => setTouched(true)} actionLabel="Anunțați-mă" actionIcon={<ArrowRight aria-hidden />}
        actionType="button" actionDisabled={!ok} />
    </Field>
  );
}

/* ------------------------------------------------------------------ 1. text fields */

function TextFields() {
  const [nick, setNick] = useState('Ana');
  return (
    <Section id="forms-text-fields" title="Text fields"
      description="Fields are slabs too: a 2 px hairline with a 4 px foot on a soft fill. Focus turns the border blue with a halo; a problem turns it red with an icon and a sentence; a good answer turns it green with a tick. Labels are bold, helper text is quiet.">
      <Demo label="Sizes" note="Every control of a size has one height, a key's with its edge (D-127): sm (44 px) for dense parent screens; md (52 px) by default; lg (60 px) for anything a child types into." className="grid gap-5 sm:grid-cols-3">
        <Field label="Small"><Input size="sm" placeholder="Prenume" /></Field>
        <Field label="Medium"><Input size="md" placeholder="Prenume" /></Field>
        <Field label="Large"><Input size="lg" placeholder="Prenume" /></Field>
      </Demo>
      <Demo label="States" note="Hover darkens the border (with a mouse); click or Tab into one to see focus. Invalid and valid add an icon, so colour is never alone." stage="grid" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Default" description="Cum îi spun prietenii."><Input placeholder="Porecla" /></Field>
        <Field label="Filled"><Input defaultValue="Ana-Maria" /></Field>
        <Field label="Invalid" error="Numele are nevoie de cel puțin 2 litere."><Input defaultValue="A" /></Field>
        <Field label="Valid" success="Super, numele e liber!"><Input defaultValue="Rățușca" /></Field>
        <Field label="Disabled" description="Se poate schimba doar de părinte." disabled><Input defaultValue="Clasa a II-a" /></Field>
        <Field label="Read-only"><Input readOnly defaultValue="ana@familia.ro" leading={<Lock aria-hidden />} /></Field>
      </Demo>
      <Demo label="With the key inside" note="ActionInput: a smaller key inside the field's shell, at its right end, so the row is one shape of one height at every size; the field's focus, error and disabled states wrap both. Here it stays off until the address is whole; the Field keeps a line for its message (reserveMessage), so the error does not move the page." className="grid gap-5 lg:grid-cols-2">
        <EmailInside />
        <Field label="Caută" description="Size lg, a primary key.">
          <ActionInput size="lg" placeholder="Un joc, un nivel…" actionLabel="Caută" actionVariant="primary" actionType="button" />
        </Field>
        <Field label="Small" description="Size sm.">
          <ActionInput size="sm" placeholder="Porecla" actionLabel="Salvează" actionType="button" />
        </Field>
        <Field label="Disabled" disabled>
          <ActionInput defaultValue="ana@familia.ro" actionLabel="Anunțați-mă" actionType="button" />
        </Field>
      </Demo>
      <Demo label="With an action key" note="InputWithAction: the key is the field's exact height, edge included, in every theme; under the field on a narrow screen. Here it stays off until the address is whole." className="grid gap-5 lg:grid-cols-2">
        <EmailAction />
        <Field label="Cod de clasă" description="Size lg, a primary key.">
          <InputWithAction size="lg" placeholder="ABC-123" actionLabel="Intră" actionVariant="primary" actionType="button" />
        </Field>
        <Field label="Small" description="Size sm.">
          <InputWithAction size="sm" placeholder="Porecla" actionLabel="Salvează" actionType="button" />
        </Field>
        <Field label="Disabled" disabled>
          <InputWithAction defaultValue="ana@familia.ro" actionLabel="Anunțați-mă" actionType="button" />
        </Field>
      </Demo>
      <Demo label="Icons, buttons, clear" className="grid gap-5 sm:grid-cols-2">
        <Field label="Leading icon"><Input type="email" placeholder="parinte@exemplu.ro" leading={<Mail aria-hidden />} autoComplete="off" /></Field>
        <Field label="Trailing button" description="A small InputButton inside the field (here: listen to the word).">
          <Input defaultValue="măr" trailing={<InputButton aria-label="Ascultă cuvântul"><Volume2 aria-hidden /></InputButton>} />
        </Field>
        <Field label="Clearable" description="The × shows once there is text; it empties the field and keeps focus.">
          <Input value={nick} onChange={(e) => setNick(e.target.value)} clearable clearLabel="Șterge" leading={<User aria-hidden />} />
        </Field>
        <Field label="Password" description="The eye toggles; it is a real button with a pressed state.">
          <PasswordInput defaultValue="poiana123" showLabel="Arată parola" hideLabel="Ascunde parola" autoComplete="off" />
        </Field>
        <Field label="Search" className="sm:col-span-2">
          <SearchInput size="lg" placeholder="Caută un joc: litere, numere, culori…" clearLabel="Șterge căutarea" />
        </Field>
      </Demo>
      <Demo label="Field anatomy" note="Label (+ required asterisk or optional marker) · control · helper text · message. The control gets its id, aria-describedby and aria-invalid from the Field." className="grid gap-5 sm:grid-cols-2">
        <Field label="Prenumele copilului" required description="Apare pe ecranul de start.">
          <Input size="lg" placeholder="ex. Matei" />
        </Field>
        <Field label="Poreclă" optional="(opțional)" labelAside={<Button variant="link" className="text-caption">De ce?</Button>}>
          <Input size="lg" placeholder="ex. Iepurașul" />
        </Field>
        <div className="grid gap-2">
          <Label htmlFor="forms-bare-label">A bare Label</Label>
          <Input id="forms-bare-label" placeholder="Label + Input without a Field" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="forms-disabled-label" disabled>Disabled label</Label>
          <Input id="forms-disabled-label" disabled placeholder="Nothing to type here" />
        </div>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 2. textarea + stepper */

function TextareaAndStepper() {
  const [age, setAge] = useState(6);
  return (
    <Section id="forms-textarea-stepper" title="Textarea & number stepper"
      description="A textarea grows with its words and can count them; the stepper changes a small number with two chunky keys, never a tiny native spinner.">
      <Demo label="Textarea" className="grid gap-5 sm:grid-cols-2">
        <Field label="Auto-grow + count" description="Grows from 3 to 8 lines, then scrolls. The count turns gold near the limit.">
          <Textarea placeholder="Ce i-a plăcut azi copilului?" maxLength={120} showCount formatCount={(n, m) => `${n} / ${m}`} />
        </Field>
        <Field label="Invalid" error="Scrie măcar o propoziție.">
          <Textarea defaultValue="Da" minRows={2} />
        </Field>
        <Field label="Disabled" disabled>
          <Textarea defaultValue="Notițele profesorului se văd aici." minRows={2} />
        </Field>
        <Field label="Read-only">
          <Textarea readOnly minRows={2} defaultValue="Matei a terminat 3 jocuri de numărat și a învățat culorile curcubeului." />
        </Field>
      </Demo>
      <Demo label="Number stepper" note="The number is a spin button: arrows, Page Up/Down, Home/End. The − key switches off at the minimum, + at the maximum.">
        <Cell label="md"><NumberStepper aria-label="Runde" defaultValue={3} min={1} max={10} decrementLabel="Mai puțin" incrementLabel="Mai mult" /></Cell>
        <Cell label="lg + format">
          <NumberStepper aria-label="Vârsta" size="lg" value={age} onValueChange={setAge} min={3} max={10} formatValue={(n) => `${n} ani`} decrementLabel="Mai mic" incrementLabel="Mai mare" />
        </Cell>
        <Cell label="at min"><NumberStepper aria-label="Copii" defaultValue={1} min={1} max={4} /></Cell>
        <Cell label="at max"><NumberStepper aria-label="Copii" defaultValue={4} min={1} max={4} /></Cell>
        <Cell label="invalid"><NumberStepper aria-label="Minute" defaultValue={0} invalid /></Cell>
        <Cell label="disabled"><NumberStepper aria-label="Runde" defaultValue={5} disabled /></Cell>
        <Field label="In a Field" description="Între 1 și 5 jocuri pe zi." className="w-auto">
          <NumberStepper defaultValue={2} min={1} max={5} />
        </Field>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 3. select + combobox */

function SelectAndCombobox() {
  const [city, setCity] = useState('');
  return (
    <Section id="forms-select" title="Select & combobox"
      description="Select for a short, known list; Combobox when the list is long and typing helps. Both open a slab card under a field-shaped trigger; the chosen row is blue with a tick.">
      <Demo label="Select" note="Click to open (keyboard: Space / Enter, arrows, type-ahead). The chevron turns while it is open." className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Basic">
          <Select>
            <SelectTrigger><SelectValue placeholder="Alege clasa" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="gr">Grădiniță</SelectItem>
              <SelectItem value="cp">Clasa pregătitoare</SelectItem>
              <SelectItem value="1">Clasa I</SelectItem>
              <SelectItem value="2">Clasa a II-a</SelectItem>
              <SelectItem value="3">Clasa a III-a</SelectItem>
              <SelectItem value="4">Clasa a IV-a</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="With icons">
          <Select defaultValue="math">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="math" icon={<Calculator aria-hidden />}>Matematică</SelectItem>
              <SelectItem value="read" icon={<BookOpen aria-hidden />}>Citire</SelectItem>
              <SelectItem value="music" icon={<Music aria-hidden />}>Muzică</SelectItem>
              <SelectItem value="art" icon={<Palette aria-hidden />}>Desen</SelectItem>
              <SelectItem value="nature" icon={<Sprout aria-hidden />} disabled>Natură (în curând)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Groups + flags">
          <Select defaultValue="ro">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Acum</SelectLabel>
                <SelectItem value="ro" icon={FLAGS.ro}>Română</SelectItem>
                <SelectItem value="hu" icon={FLAGS.hu}>Maghiară</SelectItem>
              </SelectGroup>
              <SelectSeparator />
              <SelectGroup>
                <SelectLabel>În curând</SelectLabel>
                <SelectItem value="de" icon={FLAGS.de} disabled>Germană</SelectItem>
                <SelectItem value="fr" icon={FLAGS.fr} disabled>Franceză</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Invalid" error="Alege o clasă ca să potrivim jocurile.">
          <Select>
            <SelectTrigger><SelectValue placeholder="Alege clasa" /></SelectTrigger>
            <SelectContent><SelectItem value="1">Clasa I</SelectItem></SelectContent>
          </Select>
        </Field>
        <Field label="Valid" success="Perfect.">
          <Select defaultValue="1">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="1">Clasa I</SelectItem></SelectContent>
          </Select>
        </Field>
        <Field label="Disabled" disabled>
          <Select defaultValue="1">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="1">Clasa I</SelectItem></SelectContent>
          </Select>
        </Field>
      </Demo>
      <Demo label="Select sizes" className="grid gap-5 sm:grid-cols-3">
        {(['sm', 'md', 'lg'] as const).map((s) => (
          <Field key={s} label={s}>
            <Select defaultValue="ro">
              <SelectTrigger size={s}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ro" icon={FLAGS.ro}>Română</SelectItem>
                <SelectItem value="hu" icon={FLAGS.hu}>Maghiară</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        ))}
      </Demo>
      <Demo label="Combobox" note="Type to filter, with or without diacritics („iasi” finds Iași); keywords count too: try „mare”. Type „xyz” to see the empty state. Oradea and Bulgară are disabled." className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Oraș" description={city ? `Ales: ${CITIES.find((c) => c.value === city)?.label}` : 'Grupat pe regiuni.'}>
          <Combobox options={CITIES} value={city} onValueChange={setCity} placeholder="Alege orașul" searchPlaceholder="Caută un oraș…" emptyText="Nu am găsit orașul." allowDeselect />
        </Field>
        <Field label="Limba jocurilor">
          <Combobox options={LANGUAGES} defaultValue="ro" placeholder="Alege limba" searchPlaceholder="Caută o limbă…" emptyText="Nicio limbă cu numele ăsta." />
        </Field>
        <Field label="Invalid" error="Alege un oraș din listă.">
          <Combobox options={CITIES} placeholder="Alege orașul" searchPlaceholder="Caută…" emptyText="Nimic." />
        </Field>
        <Field label="Large">
          <Combobox options={LANGUAGES} size="lg" defaultValue="hu" searchPlaceholder="Caută…" />
        </Field>
        <Field label="Disabled" disabled>
          <Combobox options={LANGUAGES} defaultValue="ro" />
        </Field>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 4. checkbox, radio, switch */

const GAMES = [
  { id: 'count', label: 'Numărăm merele' },
  { id: 'letters', label: 'Literele mari' },
  { id: 'colors', label: 'Curcubeul' },
];

function Choices() {
  const [picked, setPicked] = useState<string[]>(['count']);
  const all = picked.length === GAMES.length ? true : picked.length === 0 ? false : 'indeterminate';
  return (
    <Section id="forms-choices" title="Checkbox, radio & switch"
      description="Checkboxes for any number of things, radios for one of a few, switches for a setting that applies at once. Every box is a small slab; the whole row (label and description) is the target, at least 44 px tall.">
      <Demo label="Checkbox states" note="The tick draws itself with a small pop. Press shows the box sinking." stage="grid">
        <Cell label="unchecked"><Checkbox aria-label="Unchecked" /></Cell>
        <Cell label="checked"><Checkbox aria-label="Checked" defaultChecked /></Cell>
        <Cell label="indeterminate"><Checkbox aria-label="Indeterminate" checked="indeterminate" /></Cell>
        <Cell label="invalid"><Checkbox aria-label="Invalid" invalid /></Cell>
        <Cell label="invalid checked"><Checkbox aria-label="Invalid checked" invalid defaultChecked /></Cell>
        <Cell label="disabled"><Checkbox aria-label="Disabled" disabled /></Cell>
        <Cell label="disabled checked"><Checkbox aria-label="Disabled checked" disabled defaultChecked /></Cell>
        <Cell label="lg"><Checkbox aria-label="Large" size="lg" defaultChecked /></Cell>
      </Demo>
      <Demo label="Checkbox with label and description" note="„Toate” is indeterminate while only some games are picked." className="grid gap-1 sm:grid-cols-2">
        <div className="grid gap-1">
          <Checkbox
            label="Toate jocurile"
            checked={all}
            onCheckedChange={(v) => setPicked(v === true ? GAMES.map((g) => g.id) : [])}
          />
          <div className="grid gap-1 pl-10">
            {GAMES.map((g) => (
              <Checkbox key={g.id} label={g.label} checked={picked.includes(g.id)} onCheckedChange={(v) => setPicked((p) => (v === true ? [...p, g.id] : p.filter((x) => x !== g.id)))} />
            ))}
          </div>
        </div>
        <div className="grid gap-1">
          <Checkbox label="Sunete de recompensă" description="Un clinchet scurt la fiecare stea." defaultChecked />
          <Checkbox label="Raport săptămânal" description="Un e-mail scurt duminica, pentru părinte." />
          <Checkbox label="Mod clasă" description="Disponibil doar pentru profesori." disabled />
          <Checkbox label="Am citit regulile" invalid size="lg" />
        </div>
      </Demo>
      <Demo label="Radio group" className="grid gap-6 sm:grid-cols-3">
        <Fieldset legend="Cât de greu?" description="Poți schimba oricând.">
          <RadioGroup defaultValue="easy">
            <RadioGroupItem value="easy" label="Ușor" description="Câte 3 lucruri pe ecran." />
            <RadioGroupItem value="medium" label="Mediu" description="Câte 5 lucruri pe ecran." />
            <RadioGroupItem value="hard" label="Greu" description="Deblocat după 10 stele." disabled />
          </RadioGroup>
        </Fieldset>
        <Fieldset legend="Vocea care citește" error="Alege o voce.">
          <RadioGroup>
            <RadioGroupItem value="a" label="Vocea caldă" />
            <RadioGroupItem value="b" label="Vocea veselă" />
          </RadioGroup>
        </Fieldset>
        <Fieldset legend="Large, in a row">
          <RadioGroup defaultValue="ro" orientation="horizontal" className="flex flex-wrap gap-x-6">
            <RadioGroupItem size="lg" value="ro" label="RO" />
            <RadioGroupItem size="lg" value="en" label="EN" />
          </RadioGroup>
        </Fieldset>
        <Fieldset legend="Disabled group" disabled className="sm:col-span-3">
          <RadioGroup defaultValue="x" className="flex flex-wrap gap-x-6">
            <RadioGroupItem value="x" label="Ales" />
            <RadioGroupItem value="y" label="Neales" />
          </RadioGroup>
        </Fieldset>
      </Demo>
      <Demo label="Switch" note="A cross on the knob when off, a tick when on; the knob springs across." className="grid gap-6 sm:grid-cols-2">
        <div className="grid divide-y-2 divide-border">
          <Switch label="Sunete" description="Efecte scurte când apeși." defaultChecked rowClassName="py-3" />
          <Switch label="Muzică de fundal" rowClassName="py-3" />
          <Switch label="Mișcare redusă" description="Mai puține animații." rowClassName="py-3" />
          <Switch label="Mod clasă" description="Doar pentru profesori." disabled rowClassName="py-3" />
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <Cell label="md off"><Switch aria-label="Sunete" /></Cell>
          <Cell label="md on"><Switch aria-label="Sunete" defaultChecked /></Cell>
          <Cell label="lg on"><Switch aria-label="Sunete" size="lg" defaultChecked /></Cell>
          <Cell label="no icons"><Switch aria-label="Sunete" hideIcons defaultChecked /></Cell>
          <Cell label="disabled off"><Switch aria-label="Sunete" disabled /></Cell>
          <Cell label="disabled on"><Switch aria-label="Sunete" disabled defaultChecked /></Cell>
        </div>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 5. answer cards */

function Quiz() {
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<ChoiceFeedback | undefined>();
  const done = feedback === 'correct';
  return (
    <div className="grid w-full max-w-lg gap-4">
      <p id="forms-quiz-q" className="text-h2 font-extrabold text-heading">Cine face „miau”?</p>
      <ChoiceGroup
        aria-labelledby="forms-quiz-q"
        value={value}
        onValueChange={(v) => {
          setValue(v);
          setFeedback(undefined);
        }}
        feedback={feedback}
        feedbackLabels={{ correct: 'Corect', notYet: 'Încă nu' }}
        disabled={done}
      >
        <ChoiceCard value="dog" label="Cățelul" icon={<Dog strokeWidth={2.25} />} />
        <ChoiceCard value="cat" label="Pisica" icon={<Cat strokeWidth={2.25} />} />
        <ChoiceCard value="bird" label="Păsărica" icon={<Bird strokeWidth={2.25} />} />
      </ChoiceGroup>
      <p aria-live="polite" className="min-h-6 text-body font-bold">
        {feedback === 'correct' && <span className="text-success-text">Bravo! Pisica face „miau”.</span>}
        {feedback === 'not-yet' && <span className="text-danger-text">Încă nu. Mai încearcă o dată!</span>}
      </p>
      {done ? (
        <Button block size="lg" onClick={() => { setValue(''); setFeedback(undefined); }}>Încă o dată</Button>
      ) : (
        <Button block size="lg" disabled={!value} onClick={() => setFeedback(value === 'cat' ? 'correct' : 'not-yet')}>Verifică</Button>
      )}
    </div>
  );
}

function ShapesQuiz() {
  const [value, setValue] = useState('');
  return (
    <div className="grid w-full gap-3">
      <p id="forms-shapes-q" className="text-h3 font-extrabold text-heading">Găsește triunghiul</p>
      <ChoiceGroup aria-labelledby="forms-shapes-q" layout="grid" value={value} onValueChange={setValue} feedback={value ? (value === 'triangle' ? 'correct' : 'not-yet') : undefined}>
        <ChoiceCard value="circle" label="Cerc" icon={SHAPES.circle} />
        <ChoiceCard value="square" label="Pătrat" icon={SHAPES.square} />
        <ChoiceCard value="triangle" label="Triunghi" icon={SHAPES.triangle} />
        <ChoiceCard value="star" label="Stea" icon={SHAPES.star} disabled />
      </ChoiceGroup>
    </div>
  );
}

function ChoiceCards() {
  const one = (state: string, props: { feedback?: ChoiceFeedback; selected?: boolean; disabled?: boolean }) => (
    <Cell label={state} className="w-56 justify-items-stretch">
      <ChoiceGroup aria-label={state} defaultValue={props.selected ? 'a' : ''} feedback={props.feedback}>
        <ChoiceCard value="a" label="Pisica" icon={<Cat strokeWidth={2.25} />} disabled={props.disabled} />
      </ChoiceGroup>
    </Cell>
  );
  return (
    <Section id="forms-choice-cards" title="Answer cards"
      description="The quiz's answers: big slab cards in a radio group. Blue when chosen, green with a pop when right, a gentle red shake when „not yet” (never „wrong”). A number key hint lets children (and whiteboard teachers) answer with 1, 2, 3.">
      <Demo label="Try it" note="Tab into the cards, then press 1–3 or the arrows; „Verifică” checks the answer." stage="muted">
        <Quiz />
      </Demo>
      <Demo label="States" stage="grid">
        {one('idle', {})}
        {one('selected', { selected: true })}
        {one('correct', { selected: true, feedback: 'correct' })}
        {one('not yet', { selected: true, feedback: 'not-yet' })}
        {one('disabled', { disabled: true })}
      </Demo>
      <Demo label="Picture tiles (grid layout)" note="Pictures are SVG drawn in code; „Stea” is disabled. Picking marks the card at once here.">
        <ShapesQuiz />
      </Demo>
      <Demo label="List with descriptions" className="grid max-w-lg">
        <ChoiceGroup aria-label="Alege un drum" defaultValue="forest">
          <ChoiceCard value="forest" label="Prin pădure" description="Numărăm ciupercile." icon={<Sprout strokeWidth={2.25} />} />
          <ChoiceCard value="space" label="Spre stele" description="Formele de pe cer." icon={<Rocket strokeWidth={2.25} />} />
          <ChoiceCard value="sea" label="La mare" description="Deblocat după 5 stele." icon={<Star strokeWidth={2.25} />} disabled />
        </ChoiceGroup>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 6. slider, segmented, toggles */

function SlidersAndToggles() {
  const [volume, setVolume] = useState([70]);
  const [ages, setAges] = useState([4, 7]);
  const [subjects, setSubjects] = useState<string[]>(['math', 'read']);
  return (
    <Section id="forms-slider-segmented" title="Slider, segmented control & toggles"
      description="Sliders for an amount, a segmented control for one of a few views or levels, toggle keys for on/off options (one or many).">
      <Demo label="Slider" note="Hover, focus or drag a knob to see its bubble; arrows move it, Page Up/Down jump." className="grid gap-8 sm:grid-cols-2">
        <Field label="Volum (single)">
          <Slider value={volume} onValueChange={setVolume} formatValue={(v) => `${v}%`} />
        </Field>
        <Field label="Vârste (range, bubbles always)" description={`De la ${ages[0]} la ${ages[1]} ani.`}>
          <Slider value={ages} onValueChange={setAges} min={3} max={10} showValue="always" thumbLabels={['Vârsta minimă', 'Vârsta maximă']} formatValue={(v) => `${v} ani`}
            marks={[3, 4, 5, 6, 7, 8, 9, 10].map((v) => ({ value: v }))} />
        </Field>
        <Field label="Large, steps of 5" description="Minute de joc pe zi.">
          <Slider size="lg" defaultValue={[15]} min={5} max={30} step={5} formatValue={(v) => `${v} min`} marks={[{ value: 5, label: '5' }, { value: 15, label: '15' }, { value: 30, label: '30' }]} />
        </Field>
        <Field label="Disabled" disabled>
          <Slider defaultValue={[40]} showValue="always" />
        </Field>
        <Field label="Invalid" error="Alege cel puțin 10 minute.">
          <Slider defaultValue={[5]} min={0} max={30} formatValue={(v) => `${v} min`} />
        </Field>
        <Field label="No bubble">
          <Slider defaultValue={[30]} showValue="never" />
        </Field>
      </Demo>
      <Demo label="Segmented control" note="Exactly one is chosen; the raised slab slides across with a spring. Arrow keys move." className="grid gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <SegmentedControl aria-label="Nivel" defaultValue="easy" size="sm">
            <SegmentedControlItem value="easy">Ușor</SegmentedControlItem>
            <SegmentedControlItem value="mid">Mediu</SegmentedControlItem>
            <SegmentedControlItem value="hard">Greu</SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl aria-label="Nivel" defaultValue="mid">
            <SegmentedControlItem value="easy">Ușor</SegmentedControlItem>
            <SegmentedControlItem value="mid">Mediu</SegmentedControlItem>
            <SegmentedControlItem value="hard">Greu</SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl aria-label="Afișare" defaultValue="grid" size="lg">
            <SegmentedControlItem value="grid" icon={<LayoutGrid aria-hidden />}>Grilă</SegmentedControlItem>
            <SegmentedControlItem value="list" icon={<List aria-hidden />}>Listă</SegmentedControlItem>
          </SegmentedControl>
          <SegmentedControl aria-label="Afișare" defaultValue="grid">
            <SegmentedControlItem value="grid" icon={<LayoutGrid aria-hidden />} aria-label="Grilă" />
            <SegmentedControlItem value="list" icon={<List aria-hidden />} aria-label="Listă" />
          </SegmentedControl>
        </div>
        <SegmentedControl aria-label="Perioada" defaultValue="week" block className="max-w-xl">
          <SegmentedControlItem value="day">Azi</SegmentedControlItem>
          <SegmentedControlItem value="week">Săptămâna</SegmentedControlItem>
          <SegmentedControlItem value="month">Luna</SegmentedControlItem>
          <SegmentedControlItem value="year" disabled>Anul</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Nivel" defaultValue="easy" disabled>
          <SegmentedControlItem value="easy">Disabled</SegmentedControlItem>
          <SegmentedControlItem value="mid">Mediu</SegmentedControlItem>
        </SegmentedControl>
      </Demo>
      <Demo label="Toggle group" note="Keys sink when pressed and stay tinted blue while on." className="grid gap-5">
        <Fieldset legend="Ce îi place? (multiple)" description={`${subjects.length} ales${subjects.length === 1 ? '' : 'e'}.`}>
          <ToggleGroup type="multiple" value={subjects} onValueChange={setSubjects}>
            <ToggleGroupItem value="math" icon={<Calculator aria-hidden />}>Numere</ToggleGroupItem>
            <ToggleGroupItem value="read" icon={<BookOpen aria-hidden />}>Litere</ToggleGroupItem>
            <ToggleGroupItem value="music" icon={<Music aria-hidden />}>Muzică</ToggleGroupItem>
            <ToggleGroupItem value="art" icon={<Palette aria-hidden />}>Desen</ToggleGroupItem>
            <ToggleGroupItem value="nature" icon={<Sprout aria-hidden />} disabled>Natură</ToggleGroupItem>
          </ToggleGroup>
        </Fieldset>
        <div className="flex flex-wrap items-start gap-6">
          <Cell label="single, icon-only">
            <ToggleGroup type="single" defaultValue="left" size="icon" aria-label="Aliniere">
              <ToggleGroupItem value="left" aria-label="Stânga"><AlignLeft aria-hidden /></ToggleGroupItem>
              <ToggleGroupItem value="center" aria-label="Centru"><AlignCenter aria-hidden /></ToggleGroupItem>
              <ToggleGroupItem value="right" aria-label="Dreapta"><AlignRight aria-hidden /></ToggleGroupItem>
            </ToggleGroup>
          </Cell>
          <Cell label="multiple, icon-sm">
            <ToggleGroup type="multiple" defaultValue={['bold']} size="icon-sm" aria-label="Stil">
              <ToggleGroupItem value="bold" aria-label="Îngroșat"><Bold aria-hidden /></ToggleGroupItem>
              <ToggleGroupItem value="italic" aria-label="Cursiv"><Italic aria-hidden /></ToggleGroupItem>
              <ToggleGroupItem value="underline" aria-label="Subliniat"><Underline aria-hidden /></ToggleGroupItem>
            </ToggleGroup>
          </Cell>
          <Cell label="sm"><ToggleGroup type="single" size="sm" defaultValue="a" aria-label="Mărime sm"><ToggleGroupItem value="a">Da</ToggleGroupItem><ToggleGroupItem value="b">Nu</ToggleGroupItem></ToggleGroup></Cell>
          <Cell label="lg"><ToggleGroup type="single" size="lg" defaultValue="a" aria-label="Mărime lg"><ToggleGroupItem value="a">Da</ToggleGroupItem><ToggleGroupItem value="b">Nu</ToggleGroupItem></ToggleGroup></Cell>
          <Cell label="disabled"><ToggleGroup type="single" defaultValue="a" disabled aria-label="Dezactivat"><ToggleGroupItem value="a">Da</ToggleGroupItem><ToggleGroupItem value="b">Nu</ToggleGroupItem></ToggleGroup></Cell>
        </div>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 7. PIN */

function Pins() {
  const [gate, setGate] = useState('');
  const [result, setResult] = useState<'ok' | 'no' | undefined>();
  return (
    <Section id="forms-pin" title="PIN code"
      description="Four to six boxes for a parent gate or a class code. Typing moves forward, Backspace moves back, pasting fills every box. Masked codes show dots and keep password managers away.">
      <Demo label="Parent gate" note="Try 2468 (right) or anything else (a gentle shake). The code is checked as soon as the last box is filled." stage="muted">
        <Fieldset legend="Cod de părinte" description="Doar adulții pot schimba setările."
          error={result === 'no' ? 'Codul nu se potrivește. Mai încearcă.' : undefined} success={result === 'ok' ? 'Gata, setările sunt deschise.' : undefined}>
          <PinInput mask value={gate} boxLabel={RO_PIN}
            onValueChange={(v) => { setGate(v); if (v.length < 4) setResult(undefined); }}
            onComplete={(v) => setResult(v === '2468' ? 'ok' : 'no')} />
        </Fieldset>
      </Demo>
      <Demo label="States and lengths" stage="grid" className="grid gap-6">
        <div className="flex flex-wrap items-start gap-8">
          <Cell label="4, empty"><PinInput aria-label="Cod gol" boxLabel={RO_PIN} /></Cell>
          <Cell label="4, filled"><PinInput aria-label="Cod" defaultValue="1234" boxLabel={RO_PIN} /></Cell>
          <Cell label="invalid"><PinInput aria-label="Cod greșit" defaultValue="1111" invalid boxLabel={RO_PIN} /></Cell>
          <Cell label="valid"><PinInput aria-label="Cod corect" defaultValue="2468" valid boxLabel={RO_PIN} /></Cell>
          <Cell label="disabled"><PinInput aria-label="Cod dezactivat" defaultValue="12" disabled boxLabel={RO_PIN} /></Cell>
        </div>
        <div className="flex flex-wrap items-start gap-8">
          <Cell label="6, md, one-time code"><PinInput aria-label="Cod din SMS" length={6} size="md" oneTimeCode boxLabel={RO_PIN} /></Cell>
          <Cell label="5, letters + digits (class code)"><PinInput aria-label="Codul clasei" length={5} type="alphanumeric" defaultValue="AB3" boxLabel={(i, n) => `Caracterul ${i} din ${n}`} /></Cell>
        </div>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ 8. the example form */

interface ProfileErrors { name?: string; grade?: string; interests?: string; consent?: string; pin?: string }

function ChildProfileForm() {
  const [name, setName] = useState('');
  const [age, setAge] = useState(6);
  const [grade, setGrade] = useState('');
  const [language, setLanguage] = useState('ro');
  const [interests, setInterests] = useState<string[]>([]);
  const [minutes, setMinutes] = useState([15]);
  const [sounds, setSounds] = useState(true);
  const [consent, setConsent] = useState(false);
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [submitted, setSubmitted] = useState(0);
  const [done, setDone] = useState(false);

  const validate = (): ProfileErrors => ({
    name: name.trim().length < 2 ? 'Scrie prenumele copilului (cel puțin 2 litere).' : undefined,
    grade: grade ? undefined : 'Alege clasa, ca să potrivim jocurile.',
    interests: interests.length ? undefined : 'Alege cel puțin un lucru preferat.',
    consent: consent ? undefined : 'Bifează că ești părintele sau tutorele copilului.',
    pin: /^\d{4}$/.test(pin) ? undefined : 'Codul de părinte are 4 cifre.',
  });
  const TARGETS: Record<keyof ProfileErrors, string> = {
    name: 'profile-name', grade: 'profile-grade', interests: 'profile-interest-first', consent: 'profile-consent', pin: 'profile-pin',
  };
  const summary: ErrorSummaryItem[] = (Object.keys(TARGETS) as Array<keyof ProfileErrors>).flatMap((k) => {
    const message = errors[k];
    return message ? [{ fieldId: TARGETS[k], message }] : [];
  });
  // once a submit has failed, fix messages live as the parent corrects them
  const recheck = <K extends keyof ProfileErrors>(key: K, ok: boolean) => {
    if (submitted && errors[key] && ok) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  if (done) {
    return (
      <Card variant="success" padding="lg" className="grid max-w-xl justify-items-start gap-3">
        <p className="text-h2 font-black">Profilul lui {name.trim()} e gata!</p>
        <p className="text-body font-semibold">{age} ani · {interests.length} lucruri preferate · {minutes[0]} minute pe zi · sunete {sounds ? 'pornite' : 'oprite'}.</p>
        <Button variant="neutral" onClick={() => { setDone(false); setSubmitted(0); }}>Înapoi la formular</Button>
      </Card>
    );
  }

  return (
    <form
      noValidate
      className="grid w-full max-w-xl gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const next = validate();
        setErrors(next);
        setSubmitted((n) => n + 1);
        if (Object.values(next).every((v) => !v)) setDone(true);
      }}
    >
      <div>
        {/* keyed by the submit count, so the summary re-mounts, pops and takes focus after every failed submit */}
        {summary.length > 0 && <ErrorSummary key={submitted} focusOnMount title={summary.length === 1 ? 'Mai e un lucru de completat' : `Mai sunt ${summary.length} lucruri de completat`} errors={summary} />}
      </div>
      <Field label="Prenumele copilului" required controlId="profile-name" error={errors.name} description="Apare pe ecranul de start.">
        <Input size="lg" value={name} autoComplete="off" placeholder="ex. Matei" clearable clearLabel="Șterge"
          onChange={(e) => { setName(e.target.value); recheck('name', e.target.value.trim().length >= 2); }} />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Vârsta">
          <NumberStepper size="lg" value={age} onValueChange={setAge} min={3} max={10} formatValue={(n) => `${n} ani`} decrementLabel="Mai mic" incrementLabel="Mai mare" />
        </Field>
        <Field label="Clasa" required controlId="profile-grade" error={errors.grade}>
          <Select value={grade} onValueChange={(v) => { setGrade(v); recheck('grade', true); }}>
            <SelectTrigger size="lg"><SelectValue placeholder="Alege clasa" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="gr">Grădiniță</SelectItem>
              <SelectItem value="cp">Clasa pregătitoare</SelectItem>
              <SelectItem value="1">Clasa I</SelectItem>
              <SelectItem value="2">Clasa a II-a</SelectItem>
              <SelectItem value="3">Clasa a III-a</SelectItem>
              <SelectItem value="4">Clasa a IV-a</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Limba jocurilor">
        <Combobox size="lg" options={LANGUAGES} value={language} onValueChange={setLanguage} searchPlaceholder="Caută o limbă…" emptyText="Nicio limbă cu numele ăsta." />
      </Field>
      <Fieldset legend="Ce îi place?" required error={errors.interests} description="Alege oricâte.">
        <ToggleGroup type="multiple" value={interests} onValueChange={(v) => { setInterests(v); recheck('interests', v.length > 0); }}>
          <ToggleGroupItem id="profile-interest-first" value="math" icon={<Calculator aria-hidden />}>Numere</ToggleGroupItem>
          <ToggleGroupItem value="read" icon={<BookOpen aria-hidden />}>Litere</ToggleGroupItem>
          <ToggleGroupItem value="music" icon={<Music aria-hidden />}>Muzică</ToggleGroupItem>
          <ToggleGroupItem value="art" icon={<Palette aria-hidden />}>Desen</ToggleGroupItem>
        </ToggleGroup>
      </Fieldset>
      <Field label="Timp de joc pe zi" description="O sugestie blândă, nu o limită: jocul nu se oprește la mijloc.">
        <Slider value={minutes} onValueChange={setMinutes} min={5} max={45} step={5} formatValue={(v) => `${v} min`} marks={[{ value: 5, label: '5 min' }, { value: 25, label: '25' }, { value: 45, label: '45 min' }]} />
      </Field>
      <Switch label="Sunete și muzică" description="Se pot schimba oricând din setări." checked={sounds} onCheckedChange={setSounds} />
      <Fieldset legend="Cod de părinte" required error={errors.pin} description="4 cifre; le cerem înainte de setări și cumpărături.">
        <PinInput id="profile-pin" mask value={pin} boxLabel={RO_PIN} onValueChange={(v) => { setPin(v); recheck('pin', /^\d{4}$/.test(v)); }} />
      </Fieldset>
      <Field error={errors.consent}>
        <Checkbox id="profile-consent" label="Sunt părintele sau tutorele copilului" checked={consent}
          onCheckedChange={(v) => { setConsent(v === true); recheck('consent', v === true); }} />
      </Field>
      <Button type="submit" size="lg" block>Creează profilul</Button>
    </form>
  );
}

function Example() {
  return (
    <Section id="forms-example" title="Example: create a child profile"
      description="Most of the pieces together, as a parent would meet them. Submit it empty: an error summary appears at the top and takes focus; each line jumps to its field; the field messages clear as they are fixed.">
      <Demo label="Create a child profile" stage="grid">
        <ChildProfileForm />
      </Demo>
      <Demo label="Error summary on its own" note="role=alert; each line is a link that scrolls to and focuses its field.">
        <ErrorSummary
          className="w-full max-w-xl"
          title="Mai sunt 2 lucruri de completat"
          errors={[
            { fieldId: 'forms-bare-label', message: 'Scrie prenumele copilului.' },
            { fieldId: 'forms-disabled-label', message: 'Alege clasa, ca să potrivim jocurile.' },
          ]}
        />
      </Demo>
    </Section>
  );
}

export const FORMS_SECTIONS: RunbookSection[] = [
  { id: 'forms-text-fields', title: 'Text fields', group: 'Forms', Component: TextFields },
  { id: 'forms-textarea-stepper', title: 'Textarea & stepper', group: 'Forms', Component: TextareaAndStepper },
  { id: 'forms-select', title: 'Select & combobox', group: 'Forms', Component: SelectAndCombobox },
  { id: 'forms-choices', title: 'Checkbox, radio & switch', group: 'Forms', Component: Choices },
  { id: 'forms-choice-cards', title: 'Answer cards', group: 'Forms', Component: ChoiceCards },
  { id: 'forms-slider-segmented', title: 'Slider & toggles', group: 'Forms', Component: SlidersAndToggles },
  { id: 'forms-pin', title: 'PIN code', group: 'Forms', Component: Pins },
  { id: 'forms-example', title: 'Example: child profile', group: 'Forms', Component: Example },
];
