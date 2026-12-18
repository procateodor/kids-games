import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeft, BookOpen, Calculator, ChartColumn, Copy, Flame, Gamepad2, Gem, Gift, Heart, House, Inbox, Languages, Leaf, Lock,
  LogOut, Map as MapIcon, Moon, Palette, PanelLeftClose, PanelLeftOpen, Pencil, Puzzle, Rocket, Search, Settings, Share2, Shield,
  Sparkles, Star, Trash2, Trophy, User, Users, Volume2, WifiOff,
} from 'lucide-react';
import { Button, Card, Checkbox, cn, DropdownMenuStatic, HoverCardStatic, PopoverStatic, TooltipStatic } from '@poiana/ui';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
  Alert, AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogStatic, AlertDialogTitle, AlertDialogTrigger, AspectRatio, Avatar, AvatarGroup,
  BottomNav, BottomNavItem, Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage,
  BreadcrumbSeparator, Collapsible, CollapsibleChevron, CollapsibleContent, CollapsibleTrigger,
  Command, CommandDialog, CommandEmpty, CommandFooter, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
  CommandShortcut, Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader,
  DialogIllustration, DialogStatic, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent,
  DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator,
  DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, EmptyState,
  HoverCard, HoverCardContent, HoverCardTrigger, Kbd, KbdGroup, Pagination, PaginationDots, Popover, PopoverClose,
  PopoverContent, PopoverTrigger, ScrollArea, Separator, Sheet, SheetBody, SheetClose, SheetContent, SheetDescription,
  SheetFooter, SheetHeader, SheetStatic, SheetTitle, SheetTrigger, SideNav, SideNavHeading, SideNavItem, Skeleton,
  SkeletonAvatar, SkeletonCard, SkeletonText, Spinner, Tabs, TabsContent, TabsList, TabsTrigger, ToastCard,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, TopBar, TopBarStat, toast,
} from '@ui/components/overlays';
import { Cell, Demo, Section } from '../kit';
import type { RunbookSection } from './index';

/* ------------------------------------------------------------------ helpers */

/** A stand-in lesson progress bar (the real one lives with the learning components). */
function FakeProgress({ value }: { value: number }) {
  return (
    <div role="progressbar" aria-label="Progres lecție" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-4 w-full rounded-full bg-track">
      <div className="relative h-full rounded-full bg-green-500 transition-[width] duration-500 ease-out" style={{ width: `${value}%` }}>
        <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/35" />
      </div>
    </div>
  );
}

/** A phone-sized frame for app chrome demos. */
function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative flex h-[460px] w-[340px] max-w-full flex-col overflow-hidden rounded-[2.25rem] border-[6px] border-grey-900 bg-background dark:border-night-600 ${className ?? ''}`}>
      {children}
    </div>
  );
}

/** A tiny avatar picture drawn in code (no remote images). */
const AVATAR_SRC = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ddf4ff"/><circle cx="32" cy="70" r="30" fill="#1cb0f6"/><circle cx="32" cy="28" r="14" fill="#e5ae7c"/><path d="M18 26c0-10 7-15 14-15s14 5 14 15c-4-5-9-7-14-7s-10 2-14 7z" fill="#90461f"/><circle cx="27" cy="29" r="2" fill="#3c3c3c"/><circle cx="37" cy="29" r="2" fill="#3c3c3c"/><path d="M27 35q5 4 10 0" stroke="#3c3c3c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>')}`;
const AVATAR_SRC_2 = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ecffde"/><circle cx="32" cy="70" r="30" fill="#ce82ff"/><circle cx="32" cy="29" r="14" fill="#c07f41"/><circle cx="20" cy="18" r="7" fill="#3c3c3c"/><circle cx="44" cy="18" r="7" fill="#3c3c3c"/><circle cx="27" cy="30" r="2" fill="#3c3c3c"/><circle cx="37" cy="30" r="2" fill="#3c3c3c"/><path d="M27 36q5 4 10 0" stroke="#3c3c3c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>')}`;

/** A sleepy leaf for empty states, drawn in code. */
function SleepyLeaf() {
  return (
    <svg viewBox="0 0 120 120" className="size-28" aria-hidden>
      <ellipse cx="60" cy="108" rx="34" ry="6" className="fill-track" />
      <path d="M60 14c26 10 38 34 30 58-6 18-20 28-30 28S36 90 30 72C22 48 34 24 60 14z" className="fill-green-500" />
      <path d="M60 22v72" className="stroke-green-600" strokeWidth="4" strokeLinecap="round" />
      <path d="M44 60q6 5 12 0M64 60q6 5 12 0" className="stroke-grey-900" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <ellipse cx="60" cy="74" rx="5" ry="3.5" className="fill-grey-900" />
      <text x="88" y="30" className="fill-blue-500 text-[18px] font-black">z</text>
      <text x="98" y="16" className="fill-blue-300 text-[13px] font-black">z</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ Overlays */

function DialogsSection() {
  return (
    <Section id="overlays-dialog" title="Dialog"
      description="A slab panel over the dimmed page: a big friendly title, an optional illustration that pops in, a body that scrolls on its own, and stacked full-width keys with the main action on top. The panel takes focus on open (no key looks pre-selected); Escape, the X or the backdrop close it.">
      <Demo label="Open (static preview)" note="DialogStatic draws the same panel in place: no portal, no backdrop." stage="muted" className="items-start justify-center gap-6">
        <DialogStatic size="sm" className="w-[22rem]">
          <DialogIllustration tone="warning"><Trophy className="fill-gold-500 text-gold-600" /></DialogIllustration>
          <DialogHeader>
            <DialogTitle>Lecție terminată!</DialogTitle>
            <DialogDescription>Ai adunat 3 stele. Bravo, Ana!</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button size="lg">Continuă</Button>
            <Button size="lg" variant="ghost">Revezi greșelile</Button>
          </DialogFooter>
        </DialogStatic>
        <DialogStatic size="sm" className="w-[22rem]">
          <DialogHeader className="text-left">
            <DialogTitle className="text-h2">Sunetul jocului</DialogTitle>
            <DialogDescription>Alege cum se aude Poiana pe acest dispozitiv.</DialogDescription>
          </DialogHeader>
          <DialogBody className="grid gap-2">
            {['Muzică', 'Efecte', 'Vocea care citește'].map((s, i) => (
              <Checkbox key={s} label={s} defaultChecked={i !== 0} rowClassName="rounded-xl bg-muted px-4 py-2" />
            ))}
          </DialogBody>
          <DialogFooter layout="row">
            <Button>Salvează</Button>
            <Button variant="neutral">Renunță</Button>
          </DialogFooter>
        </DialogStatic>
      </Demo>

      <Demo label="Try it: sizes" note="sm 384 · md 448 (default) · lg 512 · xl 672; always 1 rem from the phone's edges.">
        {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
          <Dialog key={size}>
            <DialogTrigger asChild><Button variant="neutral">Dialog {size}</Button></DialogTrigger>
            <DialogContent size={size}>
              <DialogHeader>
                <DialogTitle>Mărimea {size}</DialogTitle>
                <DialogDescription>Un dialog pentru o întrebare scurtă și una sau două acțiuni.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild><Button size="lg">Am înțeles</Button></DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ))}
      </Demo>

      <Demo label="Try it: use cases">
        <Dialog>
          <DialogTrigger asChild><Button variant="gold" leading={<Gift aria-hidden />}>Cufăr deschis</Button></DialogTrigger>
          <DialogContent size="sm">
            <DialogIllustration tone="super"><Gift className="text-purple-500" /></DialogIllustration>
            <DialogHeader>
              <DialogTitle>O surpriză!</DialogTitle>
              <DialogDescription>Ai găsit un scut în plus pentru lecția de mâine.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild><Button size="lg" variant="super">Super!</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog>
          <DialogTrigger asChild><Button variant="neutral" leading={<BookOpen aria-hidden />}>Corp lung (scroll)</Button></DialogTrigger>
          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle>Cum se joacă</DialogTitle>
              <DialogDescription>Titlul și butoanele rămân pe loc; textul derulează.</DialogDescription>
            </DialogHeader>
            <DialogBody className="grid gap-3">
              {Array.from({ length: 14 }, (_, i) => (
                <p key={i} className="rounded-xl bg-muted p-3 text-small"><b className="text-heading">Pasul {i + 1}.</b> Ascultă cuvântul, apoi atinge imaginea potrivită. Dacă nu e încă bine, mai încerci o dată.</p>
              ))}
            </DialogBody>
            <DialogFooter>
              <DialogClose asChild><Button size="lg">Hai să jucăm</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog>
          <DialogTrigger asChild><Button variant="neutral">Fără X, butoane pe rând</Button></DialogTrigger>
          <DialogContent size="lg" showClose={false}>
            <DialogHeader>
              <DialogTitle>Salvezi progresul?</DialogTitle>
              <DialogDescription>Pe ecrane late, cheile stau pe un rând; pe telefon, una sub alta.</DialogDescription>
            </DialogHeader>
            <DialogFooter layout="row">
              <DialogClose asChild><Button>Salvează</Button></DialogClose>
              <DialogClose asChild><Button variant="neutral">Nu acum</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Demo>
    </Section>
  );
}

function AlertDialogsSection() {
  return (
    <Section id="overlays-alert-dialog" title="Alert dialog"
      description="A confirm that has to be answered: no backdrop click, Escape means Cancel. The safe choice is the big key on top and takes focus; the destructive one sits below, red and quieter.">
      <Demo label="Open (static preview)" stage="muted" className="items-start justify-center gap-6">
        <AlertDialogStatic className="w-[22rem]">
          <AlertDialogHeader>
            <AlertDialogTitle>Stai puțin, nu pleca!</AlertDialogTitle>
            <AlertDialogDescription>Mai ai doar două întrebări până la final.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="primary">Continuă să înveți</AlertDialogCancel>
            <AlertDialogAction variant="ghost" className="text-danger-text">Ieși din lecție</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogStatic>
        <AlertDialogStatic className="w-[22rem]">
          <AlertDialogHeader>
            <span aria-hidden className="mx-auto mb-1 grid size-16 place-items-center rounded-full bg-danger-soft text-danger-text"><Trash2 className="size-8" /></span>
            <AlertDialogTitle>Ștergi profilul lui Matei?</AlertDialogTitle>
            <AlertDialogDescription>Progresul și insignele lui vor dispărea. Nu se poate anula.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="primary" size="md">Păstrează</AlertDialogCancel>
            <AlertDialogAction variant="ghost" size="md" className="text-danger-text">Șterge profilul</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogStatic>
      </Demo>
      <Demo label="Try it">
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="neutral" leading={<LogOut aria-hidden />}>Ieși din lecție</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Stai puțin, nu pleca!</AlertDialogTitle>
              <AlertDialogDescription>Mai ai doar două întrebări până la final.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="primary">Continuă să înveți</AlertDialogCancel>
              <AlertDialogAction variant="ghost" className="text-danger-text">Ieși din lecție</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="danger" leading={<Trash2 aria-hidden />}>Șterge profilul</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <span aria-hidden className="mx-auto mb-1 grid size-16 place-items-center rounded-full bg-danger-soft text-danger-text"><Trash2 className="size-8" /></span>
              <AlertDialogTitle>Ștergi profilul lui Matei?</AlertDialogTitle>
              <AlertDialogDescription>Progresul și insignele lui vor dispărea. Nu se poate anula.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="primary" size="md">Păstrează</AlertDialogCancel>
              <AlertDialogAction variant="ghost" size="md" className="text-danger-text">Șterge profilul</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Demo>
    </Section>
  );
}

const SHEET_ROWS: Array<{ label: string; Icon: typeof Volume2 }> = [
  { label: 'Muzică', Icon: Volume2 }, { label: 'Temă întunecată', Icon: Moon }, { label: 'Limba', Icon: Languages }, { label: 'Profiluri', Icon: Users },
];

function SheetBodyDemo() {
  return (
    <div className="grid gap-2">
      {SHEET_ROWS.map(({ label, Icon }) => (
        <div key={label} className="flex min-h-12 items-center gap-3 rounded-xl bg-muted px-4 text-small font-bold text-heading">
          <Icon className="size-5 text-link" aria-hidden />{label}
        </div>
      ))}
    </div>
  );
}

function SheetsSection() {
  return (
    <Section id="overlays-sheet" title="Sheet"
      description="A panel that slides in from an edge (vaul). With side auto (the default) it slides up from the bottom on phones, with a handle to drag it down, and in from the right on tablets and laptops.">
      <Demo label="Open (static preview)" note="Bottom (phone) and right (tablet, laptop)." stage="muted" className="items-end justify-center gap-6">
        <div className="flex h-[380px] w-[340px] items-end overflow-hidden rounded-3xl bg-overlay">
          <SheetStatic side="bottom">
            <SheetHeader>
              <SheetTitle>Setări</SheetTitle>
              <SheetDescription>Doar pentru acest dispozitiv.</SheetDescription>
            </SheetHeader>
            <SheetBodyDemo />
            <SheetFooter><Button>Gata</Button></SheetFooter>
          </SheetStatic>
        </div>
        <div className="flex h-[380px] w-[440px] max-w-full justify-end overflow-hidden rounded-3xl bg-overlay">
          <SheetStatic side="right" className="w-72">
            <SheetHeader>
              <SheetTitle>Filtre</SheetTitle>
              <SheetDescription>Ce jocuri vede Ana.</SheetDescription>
            </SheetHeader>
            <SheetBodyDemo />
            <SheetFooter><Button>Aplică</Button></SheetFooter>
          </SheetStatic>
        </div>
      </Demo>
      <Demo label="Try it" note="Resize the window under 768 px to see auto switch to the bottom.">
        {(['auto', 'bottom', 'right', 'left'] as const).map((side) => (
          <Sheet key={side} side={side}>
            <SheetTrigger asChild><Button variant="neutral" leading={<Settings aria-hidden />}>{side}</Button></SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Setări</SheetTitle>
                <SheetDescription>Sheet din partea „{side}”.</SheetDescription>
              </SheetHeader>
              <SheetBody><SheetBodyDemo /></SheetBody>
              <SheetFooter>
                <SheetClose asChild><Button size="lg">Gata</Button></SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        ))}
      </Demo>
    </Section>
  );
}

function FloatingSection() {
  return (
    <Section id="overlays-popover" title="Popover, tooltip, hover card"
      description="Small surfaces anchored to a trigger, with a matching arrow and a springy zoom from the trigger's side. Popover on click (a hint, a word's meaning); tooltip on hover or focus to name an icon key; hover card to preview a profile.">
      <Demo label="Shown open" note="Static previews with the exact look (PopoverStatic, TooltipStatic, HoverCardStatic). Live overlays pinned open would sit in the page's layer stack and swallow Escape and outside clicks meant for real dialogs and selects." stage="muted" className="items-start gap-6">
        <div className="grid w-80 max-w-full justify-items-start gap-3">
          <Button variant="neutral" size="sm">Ce înseamnă?</Button>
          <PopoverStatic side="bottom">
            <p className="text-body font-extrabold text-heading">„Poiană”</p>
            <p className="mt-1 text-small text-muted-foreground">Un loc fără copaci în mijlocul pădurii, plin de iarbă și flori.</p>
          </PopoverStatic>
        </div>
        {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
          <div key={side} className="grid h-32 w-[19rem] max-w-full place-items-center rounded-2xl border-2 border-dashed border-border">
            <div className={cn('flex items-center gap-2.5', side === 'top' && 'flex-col-reverse', side === 'bottom' && 'flex-col', side === 'left' && 'flex-row-reverse')}>
              <Button size="icon-sm" variant="neutral" aria-label={`Ascultă (${side})`} className="mb-1"><Volume2 aria-hidden /></Button>
              <TooltipStatic side={side}>Ascultă din nou</TooltipStatic>
            </div>
          </div>
        ))}
        <div className="grid w-80 max-w-full justify-items-start gap-3">
          <a href="#overlays-popover" className="text-small font-extrabold text-link underline-offset-4 hover:underline">@ana.maria</a>
          <HoverCardStatic side="bottom" className="max-w-full">
            <div className="flex gap-3">
              <Avatar name="Ana Maria" src={AVATAR_SRC} size="lg" />
              <div className="grid gap-1">
                <p className="text-body font-extrabold text-heading">Ana Maria</p>
                <p className="text-small text-muted-foreground">Joacă din septembrie · 7 ani</p>
                <p className="flex items-center gap-1 text-small font-bold text-heading"><Flame className="size-4 fill-orange-500 text-orange-500" aria-hidden />12 zile jucate</p>
              </div>
            </div>
          </HoverCardStatic>
        </div>
      </Demo>
      <Demo label="Try it">
        <Popover>
          <PopoverTrigger asChild><Button variant="secondary" leading={<Sparkles aria-hidden />}>Un indiciu</Button></PopoverTrigger>
          <PopoverContent>
            <p className="text-body font-extrabold text-heading">Indiciu</p>
            <p className="mt-1 text-small text-muted-foreground">Cuvântul începe cu sunetul „m”.</p>
            <PopoverClose asChild><Button size="sm" variant="neutral" className="mt-3">Am înțeles</Button></PopoverClose>
          </PopoverContent>
        </Popover>
        <TooltipProvider>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild><Button size="icon" variant="neutral" aria-label="Ascultă din nou"><Volume2 aria-hidden /></Button></TooltipTrigger>
              <TooltipContent>Ascultă din nou</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild><Button size="icon" variant="neutral" aria-label="Setări"><Settings aria-hidden /></Button></TooltipTrigger>
              <TooltipContent side="bottom">Setări</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild><Button size="icon" variant="neutral" aria-label="Distribuie"><Share2 aria-hidden /></Button></TooltipTrigger>
              <TooltipContent side="right">Distribuie</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
        <HoverCard openDelay={200}>
          <HoverCardTrigger asChild><a href="#overlays-popover" className="text-body font-extrabold text-link underline-offset-4 hover:underline">@matei</a></HoverCardTrigger>
          <HoverCardContent>
            <div className="flex gap-3">
              <Avatar name="Matei Pop" size="lg" />
              <div className="grid gap-1">
                <p className="text-body font-extrabold text-heading">Matei Pop</p>
                <p className="text-small text-muted-foreground">Îi plac jocurile cu numere.</p>
              </div>
            </div>
          </HoverCardContent>
        </HoverCard>
      </Demo>
    </Section>
  );
}

function MenuBody({ inline = false }: { inline?: boolean }) {
  const [sound, setSound] = useState(true);
  const [hints, setHints] = useState(false);
  const [voice, setVoice] = useState('ana');
  return (
    <>
      <DropdownMenuLabel>Contul meu</DropdownMenuLabel>
      <DropdownMenuGroup>
        <DropdownMenuItem><User aria-hidden />Profil<DropdownMenuShortcut>⌘P</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuItem><Pencil aria-hidden />Schimbă numele</DropdownMenuItem>
        <DropdownMenuItem><Copy aria-hidden />Copiază codul clasei<DropdownMenuShortcut>⌘C</DropdownMenuShortcut></DropdownMenuItem>
        <DropdownMenuItem disabled><Lock aria-hidden />Abonament (curând)</DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Joc</DropdownMenuLabel>
      <DropdownMenuCheckboxItem checked={sound} onCheckedChange={setSound}>Sunete</DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem checked={hints} onCheckedChange={setHints}>Indicii automate</DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Vocea</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={voice} onValueChange={setVoice}>
        <DropdownMenuRadioItem value="ana">Ana</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="radu">Radu</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      {!inline && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger><Languages aria-hidden />Limba</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>Română</DropdownMenuItem>
            <DropdownMenuItem>English</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="danger"><LogOut aria-hidden />Ieși din cont</DropdownMenuItem>
    </>
  );
}

function MenuSection() {
  return (
    <Section id="overlays-menu" title="Dropdown menu"
      description="Actions under a trigger: roomy 44 px rows with icons, shortcut hints, checkbox and radio rows, labelled groups, separators, a sub-menu, a disabled row and a red row for destructive actions. Arrow keys move, typing jumps to a row, Escape closes.">
      <Demo label="Shown open" note="A static preview with the menu's exact parts (DropdownMenuStatic); hover a row for the highlight. Try it below for the keyboard." stage="muted" className="items-start">
        <div className="grid justify-items-start gap-2">
          <Button variant="neutral" leading={<User aria-hidden />}>Ana</Button>
          <DropdownMenuStatic className="w-72 max-w-full"><MenuBody inline /></DropdownMenuStatic>
        </div>
      </Demo>
      <Demo label="Try it">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="neutral" leading={<User aria-hidden />}>Contul meu</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72"><MenuBody /></DropdownMenuContent>
        </DropdownMenu>
      </Demo>
    </Section>
  );
}

const GAMES = [
  { label: 'Numără merele', icon: Calculator },
  { label: 'Literele pădurii', icon: BookOpen },
  { label: 'Culori și forme', icon: Palette },
  { label: 'Puzzle cu animale', icon: Puzzle },
];

function PaletteList({ onPick }: { onPick?: () => void }) {
  return (
    <>
      <CommandEmpty><Search aria-hidden />Nu am găsit nimic. Încearcă alt cuvânt.</CommandEmpty>
      <CommandGroup heading="Jocuri">
        {GAMES.map(({ label, icon: I }) => (
          <CommandItem key={label} onSelect={onPick}><I aria-hidden />{label}</CommandItem>
        ))}
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="Mergi la">
        <CommandItem onSelect={onPick}><House aria-hidden />Acasă<CommandShortcut><Kbd>G</Kbd><Kbd>A</Kbd></CommandShortcut></CommandItem>
        <CommandItem onSelect={onPick}><ChartColumn aria-hidden />Rapoarte<CommandShortcut><Kbd>G</Kbd><Kbd>R</Kbd></CommandShortcut></CommandItem>
        <CommandItem onSelect={onPick}><Settings aria-hidden />Setări<CommandShortcut><Kbd>⌘</Kbd><Kbd>,</Kbd></CommandShortcut></CommandItem>
        <CommandItem disabled><Lock aria-hidden />Clasa mea (curând)</CommandItem>
      </CommandGroup>
    </>
  );
}

function CommandSection() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <Section id="overlays-command" title="Command palette"
      description="Search across games, places and settings (cmdk): grouped rows with icons and shortcuts, the keyboard row tinted blue, an empty state and a footer of key hints. Inline as a searchable list, or in a dialog on ⌘K / Ctrl K for grown-ups.">
      <Demo label="Inline" stage="muted" className="items-start gap-6">
        <Command className="w-[26rem] max-w-full slab-border">
          <CommandInput placeholder="Caută un joc sau o pagină…" />
          <CommandList><PaletteList /></CommandList>
          <CommandFooter />
        </Command>
        <Command className="w-[22rem] max-w-full slab-border">
          <CommandInput placeholder="Caută…" value="dinozaur" readOnly aria-label="Căutare fără rezultate (exemplu)" />
          <CommandList className="max-h-none"><PaletteList /></CommandList>
        </Command>
      </Demo>
      <Demo label="Try it" note="Or press ⌘K / Ctrl K anywhere on this page.">
        <Button variant="neutral" leading={<Search aria-hidden />} trailing={<KbdGroup><Kbd>⌘</Kbd><Kbd>K</Kbd></KbdGroup>} onClick={() => setOpen(true)}>
          Caută
        </Button>
        <CommandDialog open={open} onOpenChange={setOpen}>
          <CommandInput placeholder="Caută un joc sau o pagină…" />
          <CommandList><PaletteList onPick={() => setOpen(false)} /></CommandList>
          <CommandFooter />
        </CommandDialog>
      </Demo>
    </Section>
  );
}

/* ------------------------------------------------------------------ Navigation */

function TabsSection() {
  return (
    <Section id="overlays-tabs" title="Tabs"
      description="Two looks: a segmented pill (a raised chip glides between options) and an underline (a thick bar glides under the active tab). With icons and counts; arrow keys move between tabs.">
      <Demo label="Pill" className="grid gap-6">
        <Tabs defaultValue="games">
          <TabsList>
            <TabsTrigger value="games">Jocuri</TabsTrigger>
            <TabsTrigger value="stories">Povești</TabsTrigger>
            <TabsTrigger value="songs">Cântece</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs defaultValue="week">
          <TabsList>
            <TabsTrigger value="week" icon={<ChartColumn aria-hidden />}>Săptămâna</TabsTrigger>
            <TabsTrigger value="month" icon={<MapIcon aria-hidden />}>Luna</TabsTrigger>
            <TabsTrigger value="all" icon={<Trophy aria-hidden />} disabled>Tot (curând)</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs defaultValue="new" block className="max-w-md">
          <TabsList>
            <TabsTrigger value="new" count={3}>Noi</TabsTrigger>
            <TabsTrigger value="done" count={12}>Terminate</TabsTrigger>
          </TabsList>
          <TabsContent value="new"><Card>Trei jocuri noi te așteaptă.</Card></TabsContent>
          <TabsContent value="done"><Card>Ai terminat 12 jocuri. Bravo!</Card></TabsContent>
        </Tabs>
      </Demo>
      <Demo label="Underline" className="grid gap-6">
        <Tabs look="underline" defaultValue="learn" className="max-w-xl">
          <TabsList>
            <TabsTrigger value="learn" icon={<BookOpen aria-hidden />}>Învăță</TabsTrigger>
            <TabsTrigger value="play" icon={<Gamepad2 aria-hidden />} count={2}>Joacă</TabsTrigger>
            <TabsTrigger value="rewards" icon={<Star aria-hidden />}>Premii</TabsTrigger>
          </TabsList>
          <TabsContent value="learn"><p className="text-body">Lecții scurte, câte una pe zi.</p></TabsContent>
          <TabsContent value="play"><p className="text-body">Două jocuri noi în poiană.</p></TabsContent>
          <TabsContent value="rewards"><p className="text-body">Stelele și insignele tale.</p></TabsContent>
        </Tabs>
        <Tabs look="underline" defaultValue="a" block className="max-w-md">
          <TabsList>
            <TabsTrigger value="a">Copii</TabsTrigger>
            <TabsTrigger value="b">Părinți</TabsTrigger>
            <TabsTrigger value="c" disabled>Școli</TabsTrigger>
          </TabsList>
        </Tabs>
      </Demo>
    </Section>
  );
}

function AccordionSection() {
  const [open, setOpen] = useState(false);
  return (
    <Section id="overlays-accordion" title="Accordion and collapsible"
      description="Questions that open in place. Slab items (each its own card, blue edge when open) or a plain divided list; one open at a time or many. The chevron turns with a spring and the body slides to its height.">
      <Demo label="Slab · single · with icons" className="grid max-w-xl">
        <Accordion type="single" collapsible defaultValue="a">
          <AccordionItem value="a">
            <AccordionTrigger icon={<Shield className="text-blue-500" aria-hidden />}>Ce sunt scuturile?</AccordionTrigger>
            <AccordionContent>Scuturile te ajută când greșești: un răspuns care nu e încă bun folosește un scut, iar jocul merge mai departe. Nu pierzi niciodată.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="b">
            <AccordionTrigger icon={<Flame className="text-orange-500" aria-hidden />}>Ce înseamnă zilele jucate?</AccordionTrigger>
            <AccordionContent>Numărăm zilele în care te-ai jucat. Dacă iei o pauză, nu se pierde nimic.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="c" disabled>
            <AccordionTrigger icon={<Lock className="text-subtle" aria-hidden />}>Clasa mea (curând)</AccordionTrigger>
            <AccordionContent>—</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Demo>
      <Demo label="Plain · multiple" className="grid max-w-xl">
        <Accordion type="multiple" look="plain" defaultValue={['x']} className="w-full">
          <AccordionItem value="x">
            <AccordionTrigger>Pentru ce vârstă e Poiana?</AccordionTrigger>
            <AccordionContent>Pentru copiii între 3 și 10 ani, acasă și la clasă.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="y">
            <AccordionTrigger>Merge fără internet?</AccordionTrigger>
            <AccordionContent>Da, jocurile deja deschise merg și offline.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="z">
            <AccordionTrigger>Pot avea mai mulți copii?</AccordionTrigger>
            <AccordionContent>Da, fiecare copil are profilul lui.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Demo>
      <Demo label="Collapsible" className="grid max-w-xl">
        <Collapsible open={open} onOpenChange={setOpen} className="w-full rounded-2xl slab-border bg-card p-2">
          <CollapsibleTrigger className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-button font-extrabold uppercase tracking-[0.06em] text-heading hover:bg-muted">
            {open ? 'Ascunde nivelurile' : 'Arată toate nivelurile'}
            <CollapsibleChevron />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="grid gap-2 px-3 pb-2 pt-1">
              {['Nivelul 1 · Fructe', 'Nivelul 2 · Animale', 'Nivelul 3 · Culori', 'Nivelul 4 · Forme'].map((l) => (
                <li key={l} className="rounded-xl bg-muted px-4 py-3 text-small font-bold">{l}</li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </Demo>
    </Section>
  );
}

function WayfindingSection() {
  const [page, setPage] = useState(5);
  const [few, setFew] = useState(1);
  const [slide, setSlide] = useState(1);
  return (
    <Section id="overlays-breadcrumb-pagination" title="Breadcrumb and pagination"
      description="Where you are in a grown-up area, and numbered keys through long lists (the current page is the blue key; ends go flat). Dots for carousels and story pages.">
      <Demo label="Breadcrumb" className="grid gap-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="#overlays-breadcrumb-pagination"><House aria-hidden />Acasă</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbLink href="#overlays-breadcrumb-pagination">Părinți</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Raportul Anei</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="#overlays-breadcrumb-pagination">Acasă</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbLink href="#overlays-breadcrumb-pagination">Jocuri</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Numără merele</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </Demo>
      <Demo label="Pagination" className="grid gap-5">
        <Cell label={`many pages · page ${page} of 20`} className="justify-items-start"><Pagination page={page} pageCount={20} onPageChange={setPage} /></Cell>
        <Cell label={`few pages · first (previous is flat) · page ${few}`} className="justify-items-start"><Pagination page={few} pageCount={4} onPageChange={setFew} /></Cell>
        <Cell label="sm · last page (next is flat)" className="justify-items-start"><Pagination size="sm" page={12} pageCount={12} onPageChange={() => {}} /></Cell>
      </Demo>
      <Demo label="Dots">
        <Cell label="clickable"><PaginationDots count={5} index={slide} onSelect={setSlide} /></Cell>
        <Cell label="progress only"><PaginationDots count={4} index={2} /></Cell>
      </Demo>
    </Section>
  );
}

const NAV = [
  { key: 'home', label: 'Acasă', icon: House },
  { key: 'games', label: 'Jocuri', icon: Gamepad2 },
  { key: 'rewards', label: 'Premii', icon: Trophy },
  { key: 'inbox', label: 'Noutăți', icon: Inbox },
  { key: 'me', label: 'Eu', icon: User },
] as const;

function AppNavSection() {
  const [tab, setTab] = useState<string>('home');
  const [iconTab, setIconTab] = useState<string>('games');
  const [side, setSide] = useState<string>('learn');
  const [collapsed, setCollapsed] = useState(false);
  const [progress, setProgress] = useState(40);
  const navItems = (active: string, set: (k: string) => void) => NAV.map(({ key, label, icon: I }) => (
    <BottomNavItem key={key} label={label} icon={<I aria-hidden />} active={active === key} onClick={() => set(key)}
      dot={key === 'rewards'} count={key === 'inbox' ? 3 : undefined} />
  ));
  return (
    <Section id="overlays-app-nav" title="App navigation"
      description="The app's chrome. Phones: a bottom tab bar (the active tab sits in a blue outline box that glides between tabs; dots and counts mark news, spoken too). Tablets and laptops: a side column that folds to an icon rail with tooltips. In a lesson: a top bar with close, progress and stats, nothing that counts down.">
      <Demo label="Bottom nav (phone)" stage="muted" className="items-start justify-center gap-6">
        <Phone>
          <div className="grid flex-1 place-items-center p-6 text-center text-small text-muted-foreground">Ecranul „{NAV.find((n) => n.key === tab)?.label}”</div>
          <BottomNav>{navItems(tab, setTab)}</BottomNav>
        </Phone>
        <Phone>
          <div className="grid flex-1 place-items-center p-6 text-center text-small text-muted-foreground">Doar iconițe (etichetele rămân pentru cititorul de ecran)</div>
          <BottomNav showLabels={false}>{navItems(iconTab, setIconTab)}</BottomNav>
        </Phone>
      </Demo>
      <Demo label="Side nav (tablet, laptop)" stage="muted" className="items-stretch gap-6">
        <div className="h-[500px] overflow-hidden rounded-3xl slab-border bg-background">
          <SideNav collapsed={collapsed}
            header={(
              <div className={collapsed ? 'flex justify-center' : 'flex items-center justify-between px-2'}>
                {!collapsed && <span className="flex items-center gap-2 text-h3 font-black text-brand-600 dark:text-brand-300"><Leaf className="size-7 fill-brand-500" aria-hidden />poiana</span>}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="icon-sm" variant="ghost" aria-label={collapsed ? 'Deschide meniul' : 'Strânge meniul'} aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)}>
                      {collapsed ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right">{collapsed ? 'Deschide meniul' : 'Strânge meniul'}</TooltipContent>
                </Tooltip>
              </div>
            )}
            footer={<SideNavItemList><SideNavItem icon={<Settings aria-hidden />} label="Setări" active={side === 'settings'} onClick={() => setSide('settings')} /></SideNavItemList>}>
            <SideNavItem icon={<House aria-hidden />} label="Învață" active={side === 'learn'} onClick={() => setSide('learn')} />
            <SideNavItem icon={<Gamepad2 aria-hidden />} label="Jocuri" active={side === 'games'} onClick={() => setSide('games')} count={2} />
            <SideNavItem icon={<Trophy aria-hidden />} label="Premii" active={side === 'rewards'} onClick={() => setSide('rewards')} dot />
            <SideNavHeading>Părinți</SideNavHeading>
            <SideNavItem icon={<ChartColumn aria-hidden />} label="Rapoarte" active={side === 'reports'} onClick={() => setSide('reports')} />
            <SideNavItem icon={<Lock aria-hidden />} label="Clasa mea" disabled />
          </SideNav>
        </div>
        <div className="h-[500px] overflow-hidden rounded-3xl slab-border bg-background">
          <SideNav collapsed footer={<SideNavItemList><SideNavItem icon={<Settings aria-hidden />} label="Setări" /></SideNavItemList>}>
            <SideNavItem icon={<House aria-hidden />} label="Învață" active />
            <SideNavItem icon={<Gamepad2 aria-hidden />} label="Jocuri" count={2} />
            <SideNavItem icon={<Trophy aria-hidden />} label="Premii" dot />
            <SideNavHeading />
            <SideNavItem icon={<ChartColumn aria-hidden />} label="Rapoarte" />
            <SideNavItem icon={<Lock aria-hidden />} label="Clasa mea" disabled />
          </SideNav>
        </div>
      </Demo>
      <Demo label="Top bar (lesson)" className="grid gap-4" stage="grid">
        <TopBar onClose={() => {}} progress={<FakeProgress value={progress} />}
          stats={<TopBarStat tone="heart" icon={<Heart />} value={3} label="3 scuturi" />} />
        <TopBar onClose={() => {}} progress={<FakeProgress value={80} />}
          stats={<><TopBarStat tone="gem" icon={<Gem />} value={120} label="120 nestemate" /><TopBarStat tone="streak" icon={<Flame />} value={12} label="12 zile jucate" /></>} />
        <TopBar onClose={() => {}} closeIcon={<ArrowLeft aria-hidden />} closeLabel="Înapoi"
          progress={<p className="text-center text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground">Întrebarea 4 din 10</p>}
          stats={<TopBarStat tone="gold" icon={<Star />} value={7} label="7 stele" />} />
        <div className="flex gap-3">
          <Button size="sm" variant="neutral" onClick={() => setProgress((p) => Math.max(0, p - 20))}>−20%</Button>
          <Button size="sm" variant="neutral" onClick={() => setProgress((p) => Math.min(100, p + 20))}>+20%</Button>
        </div>
      </Demo>
    </Section>
  );
}

/** The side nav footer is its own list so it keeps list semantics. */
function SideNavItemList({ children }: { children: ReactNode }) {
  return <ul className="grid w-full gap-1.5">{children}</ul>;
}

/* ------------------------------------------------------------------ Feedback */

function ToastSection() {
  return (
    <Section id="overlays-toast" title="Toasts"
      description="A short message that slides in at the top and leaves by itself after 4 s (or swipe, or X). A slab card with a tone disc and its own icon, a bold title, an optional line and one action. Call toast.success(…) from anywhere; mount <Toaster /> once.">
      <Demo label="Tones (static cards)" stage="muted" className="grid gap-3 sm:grid-cols-2">
        <ToastCard tone="success" title="Progres salvat" description="Îl găsești pe orice dispozitiv." onDismiss={() => {}} />
        <ToastCard tone="info" title="Joc nou în poiană!" description="„Literele pădurii” te așteaptă." action={{ label: 'Joacă', onClick: () => {} }} onDismiss={() => {}} />
        <ToastCard tone="warning" title="Ești offline" description="Continuăm cu jocurile deja descărcate." icon={<WifiOff />} onDismiss={() => {}} />
        <ToastCard tone="danger" title="Nu am putut salva" action={{ label: 'Încearcă din nou', onClick: () => {} }} onDismiss={() => {}} />
      </Demo>
      <Demo label="Try it">
        <Button variant="primary" onClick={() => toast.success('Progres salvat', { description: 'Îl găsești pe orice dispozitiv.' })}>Success</Button>
        <Button variant="secondary" onClick={() => toast('Joc nou în poiană!', { description: '„Literele pădurii” te așteaptă.', action: { label: 'Joacă', onClick: () => {} } })}>Info + action</Button>
        <Button variant="gold" onClick={() => toast.warning('Ești offline', { icon: <WifiOff /> })}>Warning</Button>
        <Button variant="danger" onClick={() => toast.danger('Nu am putut salva', { action: { label: 'Încearcă din nou', onClick: () => toast.success('Salvat!') } })}>Danger</Button>
        <Button variant="ghost" onClick={() => toast.dismiss()}>Dismiss all</Button>
      </Demo>
    </Section>
  );
}

function AlertSection() {
  const [shown, setShown] = useState(true);
  return (
    <Section id="overlays-alert" title="Alerts and callouts"
      description="A tinted panel in the page's flow. The icon sits on the first line and stays on top when the text wraps; tone is shown by icon and colour together. Optional title, action and X (it folds away).">
      <Demo label="Tones" className="grid max-w-2xl gap-3">
        <Alert tone="info" title="Lecție nouă mâine">Revino mâine pentru o poveste despre arici.</Alert>
        <Alert tone="success" title="Bravo!">Ai terminat toate lecțiile din această săptămână.</Alert>
        <Alert tone="warning" title="Ești offline">Progresul se salvează când revine internetul.</Alert>
        <Alert tone="danger" title="Nu am putut încărca jocul">Verifică conexiunea și încearcă din nou.</Alert>
        <Alert tone="tip" title="Sfat pentru părinți">Jucați-vă împreună 10 minute pe zi; e de ajuns.</Alert>
      </Demo>
      <Demo label="With action, without title, long text, dismissible" className="grid max-w-2xl gap-3">
        <Alert tone="info" title="Actualizare disponibilă" action={<><Button size="sm" variant="secondary">Actualizează</Button><Button size="sm" variant="ghost">Mai târziu</Button></>}>
          Avem jocuri noi și câteva reparații.
        </Alert>
        <Alert tone="success">Salvat. Fără titlu, doar o propoziție.</Alert>
        <Alert tone="warning" title="Un text mai lung, ca să vezi cum stă iconița">
          Când textul se întinde pe mai multe rânduri, iconița rămâne sus, aliniată cu primul rând, iar X-ul la fel. Așa ochiul găsește repede începutul mesajului, chiar și pe un telefon îngust.
        </Alert>
        {shown
          ? <Alert tone="info" title="Poți închide acest mesaj" onDismiss={() => setShown(false)}>Apasă X: panoul se strânge.</Alert>
          : <Button size="sm" variant="neutral" className="w-fit" onClick={() => setShown(true)}>Arată din nou</Button>}
        <Alert tone="danger" icon={false} title="Fără iconiță">Folosiți rar: iconița ajută cititorii mici.</Alert>
      </Demo>
    </Section>
  );
}

function LoadingSection() {
  return (
    <Section id="overlays-loading" title="Skeleton and spinner"
      description="While something loads: skeletons in the shape of what is coming (a soft shine sweeps across), or a spinner when the shape is unknown. Ring for work, three dots for a character thinking. Both go still under reduced motion.">
      <Demo label="Skeleton shapes" className="grid gap-6 sm:grid-cols-[repeat(3,minmax(0,1fr))]">
        <div className="grid content-start gap-4"><SkeletonText lines={4} /></div>
        <div className="grid content-start gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3"><SkeletonAvatar /><div className="grid flex-1 gap-2"><Skeleton shape="line" className="w-2/3" /><Skeleton shape="line" className="h-3 w-1/3" /></div></div>
          ))}
        </div>
        <SkeletonCard />
      </Demo>
      <Demo label="Spinner · ring · sizes and tones">
        <Cell label="sm"><Spinner size="sm" /></Cell>
        <Cell label="md"><Spinner size="md" /></Cell>
        <Cell label="lg"><Spinner size="lg" /></Cell>
        <Cell label="xl"><Spinner size="xl" /></Cell>
        <Cell label="primary"><Spinner size="lg" tone="primary" /></Cell>
        <Cell label="super"><Spinner size="lg" tone="super" /></Cell>
        <Cell label="gold"><Spinner size="lg" tone="gold" /></Cell>
        <Cell label="muted"><Spinner size="lg" tone="muted" /></Cell>
        <Cell label="white on a key"><span className="grid size-14 place-items-center rounded-xl bg-blue-500"><Spinner tone="white" /></span></Cell>
      </Demo>
      <Demo label="Spinner · dots">
        <Cell label="md"><Spinner kind="dots" /></Cell>
        <Cell label="lg"><Spinner kind="dots" size="lg" tone="muted" /></Cell>
        <Cell label="xl · thinking"><span className="grid h-14 w-24 place-items-center rounded-2xl rounded-bl-sm bg-muted"><Spinner kind="dots" size="lg" tone="super" label="Se gândește" /></span></Cell>
        <Cell label="inline"><span className="flex items-center gap-2 text-small font-bold text-muted-foreground"><Spinner size="sm" tone="current" />Se salvează…</span></Cell>
      </Demo>
    </Section>
  );
}

function EmptySection() {
  return (
    <Section id="overlays-empty" title="Empty state"
      description="What a screen says when there is nothing yet: a drawing or icon on a soft disc that floats gently, a short title, one line, and the one action that fills the space.">
      <Demo label="Variants" className="grid gap-6 lg:grid-cols-3" stage="grid">
        <EmptyState icon={<Gamepad2 aria-hidden />} title="Niciun joc încă" description="Alege primul joc și îl găsești aici data viitoare." action={<Button>Alege un joc</Button>} />
        <EmptyState bare icon={<SleepyLeaf />} title="Poiana doarme" description="Nu avem noutăți azi. Revino mâine!" />
        <EmptyState size="sm" framed tone="super" icon={<Rocket aria-hidden />} title="Fără rapoarte" description="Rapoartele apar după prima săptămână de joc." action={<Button size="sm" variant="neutral">Află mai mult</Button>} />
      </Demo>
      <Demo label="Search with no results" className="max-w-md" stage="grid">
        <EmptyState size="sm" tone="neutral" className="w-full" icon={<Search aria-hidden />} title="Nimic pentru „dinozaur”" description="Încearcă „animale” sau „numere”." />
      </Demo>
    </Section>
  );
}

function AvatarSection() {
  return (
    <Section id="overlays-avatar" title="Avatar"
      description="A picture in a circle; while it loads or if it fails, initials on a colour picked from the name (the same name, the same colour). Sizes, rings (the active profile), status dots with spoken labels, and groups.">
      <Demo label="Sizes">
        {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((s) => <Cell key={s} label={s}><Avatar name="Ana Maria" src={AVATAR_SRC} size={s} /></Cell>)}
      </Demo>
      <Demo label="Fallback initials" note="No picture, or one that failed to load.">
        {['Ana Maria', 'Matei Pop', 'Ioana', 'Radu Ionescu', 'Elena', 'Bunica Maria'].map((n) => <Cell key={n} label={n}><Avatar name={n} size="lg" /></Cell>)}
        <Cell label="broken image"><Avatar name="Vlad Stan" src="data:image/png;base64,broken" size="lg" /></Cell>
        <Cell label="icon fallback"><Avatar name="Profil nou" fallback={<User aria-hidden />} size="lg" /></Cell>
      </Demo>
      <Demo label="Rings and status">
        {(['primary', 'secondary', 'gold', 'super', 'streak'] as const).map((r) => <Cell key={r} label={r}><Avatar name="Ioana" src={AVATAR_SRC_2} size="lg" ring={r} /></Cell>)}
        <Cell label="online"><Avatar name="Ana Maria" src={AVATAR_SRC} size="lg" status="online" statusLabel="joacă acum" /></Cell>
        <Cell label="away"><Avatar name="Matei Pop" size="lg" status="away" statusLabel="în pauză" /></Cell>
        <Cell label="offline"><Avatar name="Radu" size="lg" status="offline" statusLabel="deconectat" /></Cell>
        <Cell label="xl + online"><Avatar name="Ana Maria" src={AVATAR_SRC} size="xl" ring="secondary" status="online" statusLabel="joacă acum" /></Cell>
      </Demo>
      <Demo label="Group">
        <Cell label="md, max 4"><AvatarGroup aria-label="Copiii din familie">{['Ana Maria', 'Matei Pop', 'Ioana', 'Radu Ionescu', 'Elena', 'Vlad'].map((n, i) => <Avatar key={n} name={n} src={i === 0 ? AVATAR_SRC : i === 2 ? AVATAR_SRC_2 : undefined} />)}</AvatarGroup></Cell>
        <Cell label="sm, max 3"><AvatarGroup size="sm" max={3} aria-label="Colegi">{['Ana', 'Mihai', 'Ioana', 'Radu'].map((n) => <Avatar key={n} name={n} size="sm" />)}</AvatarGroup></Cell>
      </Demo>
    </Section>
  );
}

function UtilitiesSection() {
  return (
    <Section id="overlays-utilities" title="Kbd, separator, scroll area, aspect ratio"
      description="Small helpers: key caps for shortcut hints, rounded 2 px dividers (with a word in the middle), a scroll box with our own chunky scrollbar, and a box that keeps its ratio.">
      <Demo label="Kbd">
        <Cell label="single"><Kbd>Esc</Kbd></Cell>
        <Cell label="chord"><KbdGroup><Kbd>⌘</Kbd><Kbd>K</Kbd></KbdGroup></Cell>
        <Cell label="arrows"><KbdGroup><Kbd>←</Kbd><Kbd>→</Kbd></KbdGroup></Cell>
        <Cell label="in text"><p className="text-small">Apasă <Kbd>Space</Kbd> ca să asculți din nou.</p></Cell>
      </Demo>
      <Demo label="Separator" className="grid max-w-md gap-5">
        <Separator />
        <Separator label="sau" />
        <div className="flex h-10 items-center gap-4 text-small font-bold">Jocuri<Separator orientation="vertical" />Povești<Separator orientation="vertical" />Cântece</div>
      </Demo>
      <Demo label="Scroll area" className="grid gap-6 sm:grid-cols-2">
        <ScrollArea className="h-56 rounded-2xl slab-border bg-card" label="Lista de cuvinte">
          <ul className="grid gap-1 p-3">
            {['măr', 'pară', 'prună', 'cireașă', 'caisă', 'piersică', 'gutuie', 'nucă', 'strugure', 'pepene', 'zmeură', 'mură', 'căpșună', 'afină'].map((w) => (
              <li key={w} className="rounded-lg px-3 py-2 text-body font-bold text-heading hover:bg-muted">{w}</li>
            ))}
          </ul>
        </ScrollArea>
        <ScrollArea orientation="horizontal" className="rounded-2xl slab-border bg-card" label="Insigne">
          <div className="flex w-max gap-3 p-4 pb-5">
            {[Trophy, Star, Flame, Gem, Heart, Shield, Gift, Rocket, Leaf, Sparkles].map((I, i) => (
              <span key={i} className="grid size-20 place-items-center rounded-2xl bg-muted"><I className="size-9 text-link" aria-hidden /></span>
            ))}
          </div>
        </ScrollArea>
      </Demo>
      <Demo label="Aspect ratio" className="grid gap-6 sm:grid-cols-3">
        {([['16 / 9', 16 / 9], ['4 / 3', 4 / 3], ['1 / 1', 1]] as const).map(([label, r]) => (
          <Cell key={label} label={label} className="w-full justify-items-stretch">
            <AspectRatio ratio={r} className="grid place-items-center bg-info-soft">
              <MapIcon className="size-10 text-info-text" aria-hidden />
            </AspectRatio>
          </Cell>
        ))}
      </Demo>
    </Section>
  );
}

export const OVERLAYS_SECTIONS: RunbookSection[] = [
  { id: 'overlays-dialog', title: 'Dialog', group: 'Overlays', Component: DialogsSection },
  { id: 'overlays-alert-dialog', title: 'Alert dialog', group: 'Overlays', Component: AlertDialogsSection },
  { id: 'overlays-sheet', title: 'Sheet', group: 'Overlays', Component: SheetsSection },
  { id: 'overlays-popover', title: 'Popover, tooltip, hover card', group: 'Overlays', Component: FloatingSection },
  { id: 'overlays-menu', title: 'Dropdown menu', group: 'Overlays', Component: MenuSection },
  { id: 'overlays-command', title: 'Command palette', group: 'Overlays', Component: CommandSection },
  { id: 'overlays-tabs', title: 'Tabs', group: 'Navigation', Component: TabsSection },
  { id: 'overlays-accordion', title: 'Accordion, collapsible', group: 'Navigation', Component: AccordionSection },
  { id: 'overlays-breadcrumb-pagination', title: 'Breadcrumb, pagination', group: 'Navigation', Component: WayfindingSection },
  { id: 'overlays-app-nav', title: 'App navigation', group: 'Navigation', Component: AppNavSection },
  { id: 'overlays-toast', title: 'Toasts', group: 'Feedback', Component: ToastSection },
  { id: 'overlays-alert', title: 'Alerts, callouts', group: 'Feedback', Component: AlertSection },
  { id: 'overlays-loading', title: 'Skeleton, spinner', group: 'Feedback', Component: LoadingSection },
  { id: 'overlays-empty', title: 'Empty state', group: 'Feedback', Component: EmptySection },
  { id: 'overlays-avatar', title: 'Avatar', group: 'Feedback', Component: AvatarSection },
  { id: 'overlays-utilities', title: 'Kbd, separator, scroll, ratio', group: 'Feedback', Component: UtilitiesSection },
];
