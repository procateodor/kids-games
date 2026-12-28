import type { Locale } from '@poiana/shared';
import type { Accounts, Failure, No } from '@/platform/account/types';

/** „o secundă”, „5 secunde”, „30 de secunde”, „2 minute”. */
const roWait = (s: number) => {
  const [n, one, many] = s < 60 ? [s, 'o secundă', 'secunde'] : [Math.ceil(s / 60), 'un minut', 'minute'];
  return n === 1 ? one : `${n} ${n % 100 === 0 || n % 100 > 19 ? 'de ' : ''}${many}`;
};
const enWait = (s: number) => {
  const [n, one, many] = s < 60 ? [s, 'one second', 'seconds'] : [Math.ceil(s / 60), 'one minute', 'minutes'];
  return n === 1 ? one : `${n} ${many}`;
};

const ro = {
  gate: {
    title: 'Pentru adulți', intro: 'Răspunde la întrebare ca să mergi mai departe.', question: (a: number, b: number) => `Cât fac ${a}\u00a0×\u00a0${b}?`,
    honest: 'Întrebarea ține copiii mici departe de paginile pentru adulți. Nu verifică vârsta nimănui.',
    answer: 'Răspunsul tău', empty: 'Încă nicio cifră', keypad: 'Cifre', erase: 'Șterge ultima cifră', confirm: 'Continuă',
    wrong: (left: number) => `Răspunsul nu este corect. Mai ai ${left === 1 ? 'o încercare' : `${left} încercări`}.`,
    locked: (s: number) => `Prea multe încercări. Poți încerca din nou peste ${roWait(s)}.`,
    unlocked: 'Poți încerca din nou. Iată o întrebare nouă.',
  },
  back: 'Înapoi',
  fields: {
    address: 'Un nume sau adresa de e-mail', addressHelp: 'Cu el intri data viitoare. Nu îți trimitem niciun mesaj.', email: 'Adresa de e-mail', name: 'Numele afișat', nameHelp: 'Îl vezi doar tu, în paginile pentru adulți.',
    password: 'Parola', passwordNow: 'Parola de acum', newPassword: 'Parola nouă', passwordHelp: 'Cel puțin 10 semne. Alege una pe care nu o folosești în altă parte.',
    show: 'Arată ce ai scris', hide: 'Ascunde ce ai scris', phone: 'Numărul de telefon',
    code: { app: 'Codul din aplicația de autentificare', phone: 'Codul din mesaj' }, codeHelp: 'Șase cifre.',
    terms: 'Am citit și accept termenii de utilizare.', privacy: 'Am citit informarea privind datele personale.', pending: 'Documentul este în pregătire.',
  },
  wrong: {
    empty: 'Completează acest câmp.', email: 'Scrie o adresă de e-mail validă.', short: 'Parola trebuie să aibă cel puțin 10 semne.', long: 'Parola poate avea cel mult 128 de semne.', code: 'Codul are șase cifre.', accept: 'Bifează pentru a continua.',
  },
  start: {
    title: 'Colțul adulților', lead: 'Nu îți trebuie un cont ca să adaugi sau să ștergi copii. Cu unul al tău, pagina aceasta se deschide cu parola ta.',
    make: 'Fă-ți un cont', trial: 'Deschide contul de probă', trialNote: 'Contul de probă se deschide fără nume și fără parolă.',
    knows: 'Bine de știut',
    truths: {
      apart: 'Fiecare copil are stelele, jocurile și personajul lui, cu sau fără cont.',
      here: 'Contul rămâne doar pe acest dispozitiv. Nu se trimite nimic nicăieri.',
      open: 'Nu e un lacăt. Cine are dispozitivul în mână poate adăuga un copil, se poate juca în locul oricăruia și poate vedea ce a strâns.',
      wiped: 'Dacă ștergi datele browserului, dispar și contul, și ce au strâns copiii.',
    },
    elsewhere: 'Ai un cont pe alt dispozitiv? Fiecare cont rămâne pe dispozitivul pe care a fost făcut.',
    broken: 'Contul de aici nu se mai poate citi. Poți face unul nou. Copiii și ce au strâns rămân la locul lor.',
    newer: 'Contul de aici a fost făcut cu o versiune mai nouă a aplicației. Închide aplicația peste tot și deschide-o din nou.',
  },
  create: {
    title: 'Fă-ți un cont', submit: 'Creează contul',
    truth: 'Contul rămâne doar pe acest dispozitiv. Cu el, colțul adulților se deschide cu parola ta, dar nu e un lacăt pentru date.',
    adults: 'Contul este pentru adulți. Copiii nu au cont și nu le trebuie unul ca să joace.',
    overTitle: 'Un cont nou', overTruth: 'Ia locul celui vechi, care nu se mai deschide. Copiii și tot ce au strâns rămân.',
    have: 'Ai deja cont?',
  },
  signIn: {
    title: 'Intră în cont', submit: 'Intră în cont', forgot: 'Am uitat parola', none: 'Nu ai cont?', create: 'Creează un cont', or: 'sau',
    adults: 'Contul este pentru profesori și părinți. Copiii joacă fără cont.',
    codeTitle: { app: 'Confirmă cu al doilea factor', phone: 'Scrie codul primit' },
    codeIntro: { app: 'Deschide aplicația de autentificare și scrie codul pentru Poiana.', phone: 'Ți-am trimis un mesaj cu un cod.' }, codeSubmit: 'Confirmă',
    linkTitle: 'Ai deja un cont aici', linkIntro: 'Scrie o dată parola lui. De acum intri în același cont în ambele feluri.', linkSubmit: 'Leagă conturile',
    phoneTitle: 'Numărul tău de telefon', phoneSubmit: 'Trimite codul',
    board: 'Este tabla unei clase?', boardLink: 'Conectează tabla',
  },
  mail: {
    title: 'Verifică-ți e-mailul', confirm: 'Ți-am trimis un mesaj de confirmare. Deschide linkul din el ca să folosești contul. Dacă nu-l vezi, uită-te și în dosarul de spam.',
    link: 'Dacă există un cont cu această adresă, ți-am trimis un link de conectare. Verifică-ți e-mailul.', reset: 'Dacă există un cont cu această adresă, ți-am trimis un link. Verifică-ți e-mailul.',
    again: 'Trimite din nou mesajul', sent: 'Dacă adresa este înregistrată și neconfirmată, am trimis din nou mesajul.',
  },
  forgot: {
    title: 'Ai uitat parola?', lead: 'Contul e doar pe acest dispozitiv, așa că nu avem de unde să îți trimitem parola.',
    way: 'Poți face un cont nou în locul lui. Copiii și tot ce au strâns rămân aici.', over: 'Fă un cont nou',
    mailTitle: 'Resetează parola', mailLead: 'Scrie adresa contului. Îți trimitem un link pentru o parolă nouă.', mailSubmit: 'Trimite linkul',
  },
  renew: {
    first: 'Schimbă parola', firstLead: 'Întâi intră încă o dată, cu parola de acum.', stale: 'Linkul nu mai este valabil. Cere unul nou.', next: 'Continuă',
    title: 'Alege o parolă nouă', submit: 'Salvează parola', done: 'Parola a fost schimbată.',
    ended: 'Parola a fost schimbată. Celelalte sesiuni au fost închise. Intră în cont cu parola nouă.', missing: 'Linkul nu este complet. Deschide din nou linkul din e-mail sau cere unul nou.',
  },
  fresh: {
    title: 'Șterge progresul', lead: 'Alege copilul. Te mai întrebăm o dată înainte.', key: (n: string) => `Șterge progresul: ${n}`, short: 'Șterge', link: 'Șterge doar progresul unui copil',
    ask: (n: string) => `Ștergi ce a strâns ${n}?`, body: 'Se pierd nivelurile, stelele, pietrele prețioase și tot ce s-a strâns în taberele jocurilor. Nu se mai pot aduce înapoi.',
    stays: 'Personajul și hainele lui rămân.', all: 'Se pierd și personajul cu hainele lui, jocurile preferate și setările. Copilul începe ca pe un dispozitiv nou.', others: 'Ceilalți copii nu pierd nimic.',
    too: 'Șterge și personajul, și tot ce mai are aici', yes: 'Șterge progresul', yesAll: 'Șterge tot', done: (n: string) => `S-a șters ce a strâns ${n}.`,
    class: 'Progresul unei clase din cont se șterge din pagina clasei.',
  },
  home: {
    title: 'Colțul adulților', kids: 'Cine se joacă aici', now: 'Se joacă acum',
    alone: 'Tot ce s-a strâns până acum aici este al primului copil.', add: 'Adaugă un copil', full: 'Aici încap șase copii.',
    pick: 'Alege o față', pickNew: 'Ce față are copilul nou?', pickOther: (n: string) => `Altă față pentru ${n}`, cancel: 'Renunță',
    added: (n: string) => `${n} se poate juca de acum aici.`, changed: 'Fața a fost schimbată.',
    friend: (n: string) => `Prietenul ales: ${n}`,
    remove: (n: string) => `Șterge copilul: ${n}`, removeTitle: (n: string) => `Ștergi copilul „${n}” de aici?`,
    removeBody: 'Nu va mai fi la „Cine se joacă?”. Stelele, nivelurile, pietrele prețioase, personajul și hainele lui dispar de pe acest dispozitiv și nu se mai pot aduce înapoi. Ceilalți copii nu pierd nimic.',
    removeOr: 'Dacă vrei doar să înceapă din nou, păstrează copilul și alege „Șterge doar progresul unui copil”.',
    removeYes: 'Șterge copilul', keep: 'Păstrează', removed: (n: string) => `Copilul „${n}” a fost șters de aici.`, go: 'Cine se joacă?',
    trial: 'E deschis contul de probă. Oricine trece de întrebarea de la intrare îl poate deschide.', own: 'Fă-ți contul tău',
    account: 'Contul', change: 'Schimbă parola', out: 'Ieși din cont', outDone: 'Ai ieșit din cont. Copiii se pot juca mai departe.',
    gone: 'Șterge contul', goneTitle: 'Ștergi contul de pe acest dispozitiv?', goneBody: 'Copiii și tot ce au strâns rămân. Poți face oricând alt cont.',
    goneKids: 'Șterge și copiii, cu personajele și tot ce au strâns', goneKidsNote: 'Nu se mai pot aduce înapoi.', goneYes: 'Șterge contul', goneDone: 'Contul a fost șters de pe acest dispozitiv.',
    goneAllTitle: 'Ștergi contul și copiii de pe acest dispozitiv?', goneAllBody: 'Copiii, personajele lor și tot ce au strâns dispar de pe acest dispozitiv și nu se mai pot aduce înapoi.', goneAllYes: 'Șterge contul și copiii',
    goneHalf: 'Contul a fost șters, dar copiii au rămas: dispozitivul nu ne lasă să ștergem.',
    refused: {
      offline: 'Acum nu e internet, iar pagina trebuie deschisă din nou după ștergere. Nu s-a schimbat nimic.',
      full: 'Aici încap șase copii.', last: 'Rămâne mereu măcar un copil.', storage: 'Dispozitivul nu mai are loc. Nu s-a schimbat nimic.',
      newer: 'Lista copiilor a fost făcută cu o versiune mai nouă a aplicației. Închide aplicația peste tot și deschide-o din nou.',
    },
  },
};

const en: typeof ro = {
  gate: {
    title: 'For adults', intro: 'Answer the question to continue.', question: (a, b) => `What is ${a}\u00a0×\u00a0${b}?`,
    honest: 'This question keeps young children away from the pages for adults. It does not check anyone’s age.',
    answer: 'Your answer', empty: 'No digits yet', keypad: 'Digits', erase: 'Delete the last digit', confirm: 'Continue',
    wrong: (left) => `That is not right. You have ${left === 1 ? 'one more try' : `${left} more tries`}.`,
    locked: (s) => `Too many tries. You can try again in ${enWait(s)}.`,
    unlocked: 'You can try again. Here is a new question.',
  },
  back: 'Back',
  fields: {
    address: 'A name or your e-mail address', addressHelp: 'You sign in with it next time. We never send you a message.', email: 'E-mail address', name: 'Display name', nameHelp: 'Only you see it, on the pages for adults.',
    password: 'Password', passwordNow: 'Current password', newPassword: 'New password', passwordHelp: 'At least 10 characters. Choose one you do not use anywhere else.',
    show: 'Show what you typed', hide: 'Hide what you typed', phone: 'Phone number',
    code: { app: 'Code from your authenticator app', phone: 'Code from the message' }, codeHelp: 'Six digits.',
    terms: 'I have read and accept the terms of use.', privacy: 'I have read the information about personal data.', pending: 'The document is being prepared.',
  },
  wrong: {
    empty: 'Fill in this field.', email: 'Enter a valid e-mail address.', short: 'The password needs at least 10 characters.', long: 'The password can have at most 128 characters.', code: 'The code has six digits.', accept: 'Tick to continue.',
  },
  start: {
    title: 'The adults’ corner', lead: 'You need no account to add or delete children. With one of your own, this page opens with your password.',
    make: 'Make an account', trial: 'Open the trial account', trialNote: 'The trial account opens with no name and no password.',
    knows: 'Good to know',
    truths: {
      apart: 'Each child has their own stars, games and character, with or without an account.',
      here: 'The account stays on this device only. Nothing is sent anywhere.',
      open: 'It is not a lock. Whoever holds the device can add a child, play as any of them and see what they have won.',
      wiped: 'If you clear the browser’s data, the account goes, and so does what the children have won.',
    },
    elsewhere: 'Do you have an account on another device? Each account stays on the device it was made on.',
    broken: 'The account kept here can no longer be read. You can make a new one. The children and what they have won stay where they are.',
    newer: 'The account kept here was made with a newer version of the app. Close the app everywhere and open it again.',
  },
  create: {
    title: 'Make an account', submit: 'Create the account',
    truth: 'The account stays on this device only. With it, the adults’ corner opens with your password, but it is not a lock on data.',
    adults: 'Accounts are for adults. Children have no account and need none to play.',
    overTitle: 'A new account', overTruth: 'It takes the place of the old one, which will not open any more. The children and all they have won stay.',
    have: 'Already have an account?',
  },
  signIn: {
    title: 'Sign in', submit: 'Sign in', forgot: 'I forgot my password', none: 'No account yet?', create: 'Create an account', or: 'or',
    adults: 'Accounts are for teachers and parents. Children play without an account.',
    codeTitle: { app: 'Confirm with your second factor', phone: 'Enter the code you received' },
    codeIntro: { app: 'Open your authenticator app and enter the code for Poiana.', phone: 'We have sent you a message with a code.' }, codeSubmit: 'Confirm',
    linkTitle: 'You already have an account here', linkIntro: 'Enter its password once. From now on both ways open the same account.', linkSubmit: 'Join the accounts',
    phoneTitle: 'Your phone number', phoneSubmit: 'Send the code',
    board: 'Is this a class board?', boardLink: 'Connect the board',
  },
  mail: {
    title: 'Check your e-mail', confirm: 'We have sent you a confirmation message. Open the link in it to use your account. If you cannot see it, look in your spam folder too.',
    link: 'If there is an account with this address, we have sent it a sign-in link. Check your e-mail.', reset: 'If there is an account with this address, we have sent it a link. Check your e-mail.',
    again: 'Send the message again', sent: 'If the address is registered and not confirmed, we have sent the message again.',
  },
  forgot: {
    title: 'Forgot your password?', lead: 'The account is on this device only, so there is nowhere for us to send the password from.',
    way: 'You can make a new account in its place. The children and all they have won stay here.', over: 'Make a new account',
    mailTitle: 'Reset your password', mailLead: 'Enter your account’s address. We will send you a link to choose a new password.', mailSubmit: 'Send the link',
  },
  renew: {
    first: 'Change the password', firstLead: 'First sign in once more, with your current password.', stale: 'This link is no longer valid. Ask for a new one.', next: 'Continue',
    title: 'Choose a new password', submit: 'Save the password', done: 'The password has been changed.',
    ended: 'Your password was changed and your other sessions were signed out. Sign in with the new password.', missing: 'The link is incomplete. Open the link in the e-mail again or ask for a new one.',
  },
  fresh: {
    title: 'Delete the progress', lead: 'Choose the child. We ask once more before anything goes.', key: (n) => `Delete the progress: ${n}`, short: 'Delete', link: 'Delete only a child’s progress',
    ask: (n) => `Delete what ${n} has won?`, body: 'The levels, the stars, the gems and everything gathered in the games’ camps are lost. They cannot be brought back.',
    stays: 'The character and its clothes stay.', all: 'The character and its clothes, the favourite games and the settings are lost too. The child begins as on a new device.', others: 'The other children lose nothing.',
    too: 'Delete the character too, and all else they have here', yes: 'Delete the progress', yesAll: 'Delete everything', done: (n) => `What ${n} had won has been deleted.`,
    class: 'The progress of a class of the account is deleted from the class’s own page.',
  },
  home: {
    title: 'The adults’ corner', kids: 'Who plays here', now: 'Playing now',
    alone: 'Everything won here so far belongs to the first child.', add: 'Add a child', full: 'There is room for six children here.',
    pick: 'Choose a face', pickNew: 'Which face for the new child?', pickOther: (n) => `Another face for ${n}`, cancel: 'Cancel',
    added: (n) => `${n} can play here from now on.`, changed: 'The face has been changed.',
    friend: (n) => `Chosen friend: ${n}`,
    remove: (n) => `Delete the child: ${n}`, removeTitle: (n) => `Delete the child “${n}” from here?`,
    removeBody: 'They will no longer be on “Who is playing?”. The stars, the levels, the gems, the character and its clothes go from this device and cannot be brought back. The other children lose nothing.',
    removeOr: 'If you only want them to start again, keep the child and choose “Delete only a child’s progress”.',
    removeYes: 'Delete the child', keep: 'Keep', removed: (n) => `The child “${n}” was deleted from here.`, go: 'Who is playing?',
    trial: 'The trial account is open. Anyone who answers the question at the entrance can open it.', own: 'Make your own account',
    account: 'The account', change: 'Change the password', out: 'Sign out', outDone: 'You are signed out. The children can go on playing.',
    gone: 'Delete the account', goneTitle: 'Delete the account from this device?', goneBody: 'The children and all they have won stay. You can make another account at any time.',
    goneKids: 'Delete the children too, with their characters and all they have won', goneKidsNote: 'They cannot be brought back.', goneYes: 'Delete the account', goneDone: 'The account has been deleted from this device.',
    goneAllTitle: 'Delete the account and the children from this device?', goneAllBody: 'The children, their characters and all they have won go from this device and cannot be brought back.', goneAllYes: 'Delete the account and the children',
    goneHalf: 'The account has been deleted, but the children are still here: the device does not let us delete.',
    refused: {
      offline: 'There is no internet right now, and the page has to open again after deleting. Nothing was changed.',
      full: 'There is room for six children here.', last: 'One child always stays.', storage: 'The device has no room left. Nothing was changed.',
      newer: 'The list of children was made with a newer version of the app. Close the app everywhere and open it again.',
    },
  },
};

export type Strings = typeof ro;
export const STRINGS: Record<Locale, Strings> = { ro, en };

const FAILED: Record<Locale, Record<Exclude<Failure, 'credentials' | 'slow'>, string>> = {
  ro: {
    code: 'Codul nu este corect.', easy: 'Parola aceasta se ghicește ușor. Alege alta.', short: 'Alege o parolă mai lungă.', known: 'Parola aceasta apare în listele de parole compromise. Alege alta.',
    locked: 'Prea multe parole greșite pentru acest cont. Încearcă din nou mai târziu sau resetează parola.', busy: 'Prea multe încercări de pe această rețea. Încearcă din nou peste câteva minute.',
    again: 'Au trecut câteva minute. Scrie încă o dată parola de acum.', stale: 'Linkul nu mai este valabil. Cere unul nou.', unverified: 'Adresa de e-mail nu este confirmată încă. Ți-am trimis din nou mesajul de confirmare.', cancelled: 'Nu ai terminat conectarea. Poți încerca din nou.',
    taken: 'Pe acest dispozitiv există deja un cont. Intră în el.', network: 'Nu ne putem conecta la server. Verifică internetul și încearcă din nou.', maintenance: 'Lucrăm la server. Încearcă din nou peste câteva minute.',
    outdated: 'Aplicația are o versiune nouă. Reîncarcă pagina.', storage: 'Browserul nu poate păstra nimic pe acest dispozitiv: nu mai are loc sau e o fereastră privată. Contul nu s-a schimbat.',
    insecure: 'Pagina nu e deschisă printr-o adresă sigură (https), așa că nu putem păzi o parolă aici.', newer: ro.start.newer, unknown: 'Ceva n-a mers. Încearcă din nou.',
  },
  en: {
    code: 'The code is not right.', easy: 'This password is easy to guess. Choose another one.', short: 'Choose a longer password.', known: 'This password appears in lists of leaked passwords. Choose another one.',
    locked: 'Too many wrong passwords for this account. Try again later or reset your password.', busy: 'Too many attempts from this network. Try again in a few minutes.',
    again: 'A few minutes have passed. Type your current password once more.', stale: 'This link is no longer valid. Ask for a new one.', unverified: 'Your e-mail address is not confirmed yet. We have sent the confirmation message again.', cancelled: 'The sign-in was not finished. You can try again.',
    taken: 'There is already an account on this device. Sign in to it.', network: 'We cannot reach the server. Check the internet connection and try again.', maintenance: 'We are working on the server. Try again in a few minutes.',
    outdated: 'There is a new version of the app. Reload the page.', storage: 'The browser cannot keep anything on this device: there is no room left, or this is a private window. The account has not changed.',
    insecure: 'This page is not open through a secure address (https), so we cannot guard a password here.', newer: en.start.newer, unknown: 'Something went wrong. Try again.',
  },
};

/** Why a try did not succeed, in one sentence (or two, when there is a wait). */
export function sayNo(locale: Locale, { why, wait, says }: Pick<No, 'why' | 'wait' | 'says'>, kind: Accounts['kind']): string {
  if (says) return says;
  const later = wait ? (locale === 'ro' ? `Poți încerca din nou peste ${roWait(wait)}.` : `You can try again in ${enWait(wait)}.`) : '';
  if (why === 'slow') return `${locale === 'ro' ? 'Prea multe încercări.' : 'Too many tries.'} ${later}`.trim();
  if (why !== 'credentials') return FAILED[locale][why];
  if (kind === 'server') return locale === 'ro' ? 'Adresa de e-mail sau parola nu sunt corecte.' : 'The e-mail address or the password is not right.';
  return `${locale === 'ro' ? 'Numele sau parola nu se potrivesc.' : 'The name or the password does not match.'} ${later || (locale === 'ro' ? 'Mai încearcă o dată.' : 'Try once more.')}`;
}
