import { genderOf, phrases, roNumber, spoken } from '../spoken';
import { spokenLines } from './spokenLines';

const RO: [shown: string, said: string][] = [
  // a count agrees with what is counted
  ['2 mere', 'două mere'], ['1 floare', 'o floare'], ['1 ou', 'un ou'], ['12 lucruri', 'douăsprezece lucruri'],
  ['21 de pete', 'douăzeci și una de pete'], ['21 de lucruri', 'douăzeci și unu de lucruri'], ['22 de morcovi', 'douăzeci și doi de morcovi'], ['102 puncte', 'o sută două puncte'],
  ['Ai grijă de 2 prieteni: 1 pată.', 'Ai grijă de doi prieteni: o pată.'], ['2 locuri, 2 locuitori', 'două locuri, doi locuitori'],
  ['Din 12 ouă luăm 2.', 'Din douăsprezece ouă luăm două.'], ['12 din 14 întrebări', 'douăsprezece din paisprezece întrebări'], ['1 din 4 pași', 'unul din patru pași'],
  ['2.000 de puncte', 'două mii de puncte'], ['Un kilogram are 1000 de grame.', 'Un kilogram are o mie de grame.'], ['365 de zile', 'trei sute șaizeci și cinci de zile'], ['Încă 1 XP până la ținta de azi.', 'Încă un punct până la ținta de azi.'],
  // a bare number is a number
  ['Numere de la 1 la 2.', 'Numere de la unu la doi.'], ['Da! 4 e mai mult decât 1.', 'Da! patru e mai mult decât unu.'], ['Nivelul 2. Pete și numere.', 'Nivelul doi. Pete și numere.'],
  ['Runda 1. Etichete noi.', 'Prima rundă. Etichete noi.'], ['Runda 2.', 'Runda a doua.'], ['La urgențe sunăm la 112.', 'La urgențe sunăm la unu unu doi.'],
  ['Ora 2 fix', 'Ora două fix'], ['Ora 1 fix', 'Ora unu fix'], ['12 și jumătate', 'douăsprezece și jumătate'],
  // signs
  ['2 + 12 = 14.', 'doi plus doisprezece fac paisprezece.'], ['4 + 4 + 4', 'patru plus patru plus patru'], ['7 − 5 = 2', 'șapte minus cinci fac doi'], ['3 × 4 = 12', 'trei ori patru fac doisprezece'], ['30 : 5 = 6', 'treizeci împărțit la cinci fac șase'],
  ['Ce număr lipsește? 5 + ? = 18', 'Ce număr lipsește? cinci plus cât fac optsprezece?'], ['50%', 'cincizeci la sută'], ['3/24', 'trei din douăzeci și patru'], ['5 km', 'cinci kilometri'], ['vârsta 3–6', 'vârsta de la trei la șase'], ['2,5', 'doi virgulă cinci'],
  ['Fă un combo ×5: adună căpșuni.', 'Fă un combo de cinci: adună căpșuni.'], ['Cu ×2 fiecare ghindă valorează dublu.', 'Cu ori doi fiecare ghindă valorează dublu.'], ['Primul ghiont are +20%.', 'Primul ghiont are plus douăzeci la sută.'], ['Umple 2 rânduri.', 'Umple două rânduri.'], ['Ocolește 12 mașini.', 'Ocolește douăsprezece mașini.'],
  // letters by themselves, and those that are not
  ['Ce literă este înainte de F?', 'Ce literă este înainte de ef?'], ['A: Ș. B: Â. C: Ț. D: O.', 'A: șe. be: â din a. ce: țe. de: O.'], ['S-a spart. O stea.', 'S-a spart. O stea.'],
  ['mare ȘI roșu', 'mare și roșu'], ['START', 'start'],
  // what helps only the eye
  ['Opusul lui „mic” (dintre două) este „mare”.', 'Opusul lui mic, dintre două, este mare.'], ['Fără sfârșit · Clasic', 'Fără sfârșit, Clasic'], ['Bravo! 🎉⭐', 'Bravo!'], ['Începem cu Trosc!.', 'Începem cu Trosc!'], ['Țup\u00a0', 'Țup'],
  ['Umbrela · 4 bucățele. 4 bucățele de pus la loc.', 'Umbrela. patru bucățele de pus la loc.'], ['Beau ____.', 'Beau …'], ['Se desparte așa: e-le-fant. Are 3 silabe.', 'Se desparte așa: e, le, fant. Are trei silabe.'],
  // what a child need not hear
  ['Corect! 20 de puncte. 2 + 4 = 6.', 'Corect! doi plus patru fac șase.'], ['Corect! 20 de puncte.', 'Corect! douăzeci de puncte.'], ['7. 6 + 7 = 13.', 'șase plus șapte fac treisprezece.'],
  ['Oac crede că e C: Lână. Un prieten are dreptate de 4 ori din 5.', 'Oac crede că e: Lână. Un prieten are dreptate de patru ori din cinci.'],
  ['Nu acolo: eticheta cere merele, 3 locuri, iar tu ai o minge galbenă. Încearcă alt borcan.', 'Nu acolo: borcanul vrea merele. Încearcă alt borcan.'],
  ['Nu acolo: eticheta cere cele verzi, iar tu ai un măr. Încearcă alt borcan. Uite unde merge: borcanul 1 luminează.', 'Nu acolo: borcanul vrea cele verzi. Încearcă alt borcan. Uite unde merge: borcanul unu luminează.'],
  ['Soarele apune în 120 de secunde.', 'Soarele apune în două minute.'], ['Soarele apune în 90 de secunde.', 'Soarele apune într-un minut și jumătate.'], ['Soarele apune în 205 secunde.', 'Soarele apune cam în trei minute și jumătate.'], ['Soarele apune în 45 de secunde.', 'Soarele apune în patruzeci și cinci de secunde.'],
  ['Dublul lui 32 este 32 + 32 = 64.', 'Dublul lui treizeci și doi este treizeci și doi plus treizeci și doi, adică șaizeci și patru.'],
];
const EN: [shown: string, said: string][] = [
  ['2 apples', '2 apples'], ['32 XP to today’s goal.', "32 points to today's goal."], ['1 XP', '1 point'], ['5 × 4 = 20', '5 times 4 equals 20'], ['8 ÷ 2 = 4', '8 divided by 2 equals 4'], ['5 + ? = 18', '5 plus what equals 18?'], ['7 − 5', '7 minus 5'],
  ['3/24', '3 of 24'], ['ages 3–6', 'ages 3 to 6'], ['Here comes Țup!', 'Here comes Tsoop!'], ['big AND red', 'big and red'], ['5 km', '5 kilometres'], ['Make a x5 combo.', 'Make a combo of 5.'], ['With ×2 every acorn counts twice.', 'With times 2 every acorn counts twice.'], ['A cheer lifts your chance by +20%.', 'A cheer lifts your chance by plus 20 percent.'],
  ['"star" is said in one beat', 'star is said in one beat'], ['Say it in beats: um-brel-la. That makes 3 syllables.', 'Say it in beats: um, brel, la. That makes 3 syllables.'], ['a hot-air balloon', 'a hot-air balloon'],
  ['Not there: the label asks for carrots, room for 3, and you have an acorn. Try another jar.', 'Not there: this jar wants carrots. Try another jar.'],
  ['Oac thinks it is C: 16.', 'Wahk thinks it is: 16.'], ['Correct! 20 points. 7 − 3 = 4.', 'Correct! 7 minus 3 equals 4.'], ['The sun sets in 120 seconds.', 'The sun sets in 2 minutes.'], ['The sun sets in 365 seconds.', 'The sun sets in about 6 minutes.'], ['Double 32 is 32 + 32 = 64.', 'Double 32 is 32 plus 32, that is 64.'], ['The sun sets in 90 seconds.', 'The sun sets in one and a half minutes.'],
];

describe('a line as it is said', () => {
  test.each(RO)('ro: %s', (shown, said) => expect(spoken(shown, 'ro')).toBe(said));
  test.each(EN)('en: %s', (shown, said) => expect(spoken(shown, 'en')).toBe(said));
  test('Romanian numbers in the three genders', () => {
    expect([1, 2, 12, 21, 32].map((n) => roNumber(n, 'her'))).toEqual(['una', 'două', 'douăsprezece', 'douăzeci și una', 'treizeci și două']);
    expect([1, 2, 12, 21, 32].map((n) => roNumber(n, 'it'))).toEqual(['unu', 'două', 'douăsprezece', 'douăzeci și unu', 'treizeci și două']);
    expect([0, 1, 100, 1000, 2000, 20_000, 112_345].map((n) => roNumber(n))).toEqual(['zero', 'unu', 'o sută', 'o mie', 'două mii', 'douăzeci de mii', 'o sută douăsprezece mii trei sute patruzeci și cinci']);
  });
});

describe('a line in its breaths', () => {
  const texts = (line: string) => phrases(line).map((p) => p.text);
  test('a question keeps its tune, its answers come one by one', () => {
    const p = phrases('Câte mere sunt? A: două. be: trei.');
    expect(p.map((x) => x.text)).toEqual(['Câte mere sunt?', 'A: două.', 'be: trei.']);
    expect(p[0]!.rest).toBeGreaterThan(p[1]!.rest);
  });
  test('short words go with what follows, long sentences are cut at their marks', () => {
    expect(texts('Da! Bravo! Sunt trei ciuperci.')).toEqual(['Da! Bravo! Sunt trei ciuperci.']);
    const long = 'Prietenii se întorc plini de noroi și flămânzi, freacă-i cu buretele, clătește-i, șterge-i, piaptănă-i și dă-le ce își doresc.';
    expect(texts(long).length).toBe(2);
    expect(texts(long).join(' ')).toBe(long);
  });
  test('a list is told one thing at a time', () => {
    expect(texts('Etichete noi: unu: cele albastre; doi: cele galbene; trei: stelele.')).toEqual(['Etichete noi: unu: cele albastre;', 'doi: cele galbene;', 'trei: stelele.']);
  });
  test('a place left empty is a pause', () => {
    const p = phrases('Pisica bea … din castron.');
    expect(p.map((x) => x.text)).toEqual(['Pisica bea …', 'din castron.']);
    expect(p[0]!.rest).toBeGreaterThan(400);
    expect(phrases('… !')).toEqual([]);
  });
});

/** Words after a number that are not what is counted: the number stands by itself. */
const NOT_COUNTED = /^(?:luminează|este|vine|și|fix|în|e|din|fac|la|fără|[A-D]|înseamnă|dublează|fiecare)$/;

describe('every line the games and the hub can say', () => {
  test.each(['ro', 'en'] as const)('%s: nothing is left that a voice stumbles over', async (L) => {
    const bad: string[] = [];
    const nouns = new Set<string>();
    for (const { line } of await spokenLines(L)) {
      const said = spoken(line, L);
      const parts = phrases(said);
      if (!parts.length || parts.some((p) => p.text.length > 115)) bad.push(`length: ${said}`);
      if (/[^\p{L}\p{N}\s.,!?:;…'-]|\.\.|[!?]\.|, ?,|\s[,.!?:;]/u.test(said)) bad.push(`marks: ${said}`);
      if (/(?<!\p{L})\p{Lu}{2,}(?!\p{L})/u.test(said)) bad.push(`capitals: ${said}`);
      if (L === 'ro') {
        if (/\d/.test(said) || /(?<![\p{L}'-])[b-df-hj-np-tv-zșț](?![\p{L}'-])/iu.test(said)) bad.push(`digit or letter: ${said}`);
        for (const [, word] of line.matchAll(/(?<![\d.])\d+(?: de)? (\p{L}+)/gu)) if (!genderOf(word!) && !NOT_COUNTED.test(word!) && word !== 'XP') nouns.add(word!);
      }
    }
    expect(bad.slice(0, 8)).toEqual([]);
    // (a noun new to the lines goes in the list of its gender, spoken.ts)
    expect([...nouns]).toEqual([]);
  }, 30_000);
});
