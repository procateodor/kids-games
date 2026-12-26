import { kindOf, ranked } from '../voiceRank';

/** The lists as each system is known to give them (from their makers' papers and from memory: none was read off a device here). */
const v = (name: string, lang: string, uri = name, more: { localService?: boolean; default?: boolean } = {}) => ({ name, lang, voiceURI: uri, localService: true, default: false, ...more });
const online = { localService: false };
const compact = (n: string, lang: string) => v(n, lang, `com.apple.voice.compact.${lang}.${n}`);

const LISTS = {
  iPad: [compact('Daniel', 'en-GB'), v('Eddy (English (UK))', 'en-GB', 'com.apple.eloquence.en-GB.Eddy'), v('Bubbles', 'en-US', 'com.apple.speech.synthesis.voice.Bubbles'), v('Fred', 'en-US', 'com.apple.speech.synthesis.voice.Fred'), v('Samantha', 'en-US', 'com.apple.voice.compact.en-US.Samantha', { default: true }), compact('Ioana', 'ro-RO'), v('Ioana (îmbunătățită)', 'ro-RO', 'com.apple.voice.enhanced.ro-RO.Ioana')],
  mac: [v('Albert', 'en-US'), v('Whisper', 'en-US'), v('Zarvox', 'en-US'), v('Daniel', 'en-GB', 'Daniel', { default: true }), v('Serena (Premium)', 'en-GB', 'com.apple.voice.premium.en-GB.Serena'), v('Google UK English Female', 'en-GB', 'Google UK English Female', online), v('Ioana', 'ro-RO')],
  macSiri: [compact('Daniel', 'en-GB'), v('Martha', 'en-GB', 'com.apple.ttsbundle.siri_Martha_en-GB_compact')],
  android: [v('English United States', 'en_US', 'English United States', { default: true }), v('English United Kingdom', 'en_GB'), v('Romanian Romania', 'ro_RO'), v('Romance Test', 'rom')],
  windows: [v('Microsoft Andrei - Romanian (Romania)', 'ro-RO'), v('Microsoft Emil Online (Natural) - Romanian (Romania)', 'ro-RO', 'Microsoft Emil Online (Natural)', online), v('Microsoft Alina Online (Natural) - Romanian (Romania)', 'ro-RO'), v('Microsoft George - English (United Kingdom)', 'en-GB', 'George', { default: true }), v('Microsoft Hazel - English (United Kingdom)', 'en-GB'), v('Microsoft Zira - English (United States)', 'en-US')],
  chromebook: [v('eSpeak English', 'en-GB'), v('eSpeak Romanian', 'ro'), v('Chrome OS US English 1', 'en-US'), v('Google UK English 2 (Natural)', 'en-GB')],
  firefoxLinux: [v('Romanian+whisper', 'ro', 'urn:moz-tts:speechd:Romanian+whisper?ro'), v('Romanian', 'ro', 'urn:moz-tts:speechd:Romanian?ro')],
};
const first = (list: keyof typeof LISTS, L: 'ro' | 'en') => ranked(LISTS[list], L)[0]?.name;

test.each([
  ['iPad', 'ro', 'Ioana (îmbunătățită)'], ['iPad', 'en', 'Samantha'], ['mac', 'ro', 'Ioana'], ['mac', 'en', 'Serena (Premium)'], ['macSiri', 'en', 'Martha'],
  ['android', 'ro', 'Romanian Romania'], ['android', 'en', 'English United Kingdom'], ['windows', 'ro', 'Microsoft Andrei - Romanian (Romania)'], ['windows', 'en', 'Microsoft Hazel - English (United Kingdom)'],
  ['chromebook', 'ro', 'eSpeak Romanian'], ['chromebook', 'en', 'Google UK English 2 (Natural)'], ['firefoxLinux', 'ro', 'Romanian'],
] as const)('%s, %s: %s', (list, L, name) => expect(first(list, L)).toBe(name));

test('an online voice never speaks, nor one of another language, nor a joke voice where there is nothing else', () => {
  for (const list of Object.values(LISTS)) for (const L of ['ro', 'en'] as const) for (const x of ranked(list, L)) {
    expect(x.localService).toBe(true);
    expect(x.name).not.toMatch(/Online|Albert|Whisper|whisper|Zarvox|Bubbles|Romance/);
    expect(x.lang.slice(0, 2)).toBe(L);
  }
  expect(ranked([v('Bubbles', 'en-US'), v('Daniel', 'en-GB', 'Daniel', online)], 'en')).toEqual([]);
  expect(ranked(LISTS.macSiri, 'ro')).toEqual([]);
});

test('a robot is the last choice, and told as one so that it speaks slower', () => {
  expect(ranked(LISTS.iPad, 'en').slice(-2).map(kindOf)).toEqual(['robot', 'robot']);
  expect([kindOf(LISTS.mac[4]!), kindOf(LISTS.mac[3]!), kindOf(LISTS.chromebook[1]!), kindOf({ lang: 'ro-RO', localService: true })]).toEqual(['natural', 'standard', 'robot', 'standard']);
});
