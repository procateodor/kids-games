import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef, useState } from 'react';
import manifestJson from '@/content/audio-manifest.json';
import ro from '@/content/voice/lines.ro.json';
import en from '@/content/voice/lines.en.json';

/**
 * „Voce”: the listening review of doc 09 §11 — every line of both languages with a play button, its caption and its
 * manifest status. A line without a file cannot be played here; in the app it takes the caption route.
 */
const meta: Meta = { title: 'Content/Voice', parameters: { layout: 'padded' } };
export default meta;

type Entry = { file: string; durationMs: number; source?: string; reviewed?: boolean; stale?: boolean };
const manifest = manifestJson as unknown as { voice: Partial<Record<'ro' | 'en', Record<string, Entry>>> };
const SCRIPTS = { ro: ro.lines as Record<string, string>, en: en.lines as Record<string, string> };

const status = (e: Entry | undefined) => (!e ? 'missing' : e.stale ? 'stale' : e.reviewed ? 'reviewed' : 'unreviewed');
const COLOURS: Record<string, string> = { missing: 'var(--status-error-bg)', stale: 'var(--status-warning-bg)', unreviewed: 'var(--status-info-bg)', reviewed: 'var(--status-success-bg)' };

function VoiceTable({ lang }: { lang: 'ro' | 'en' }) {
  const player = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const block = manifest.voice[lang] ?? {};
  const ids = Object.keys(SCRIPTS[lang]);
  const counts = ids.reduce<Record<string, number>>((c, id) => { const s = status(block[id]); c[s] = (c[s] ?? 0) + 1; return c; }, {});
  const play = (id: string, e: Entry) => {
    player.current?.pause();
    const a = new Audio(`${import.meta.env.BASE_URL}audio/${e.file}`);
    player.current = a;
    setPlaying(id);
    a.onended = a.onerror = () => setPlaying((p) => (p === id ? null : p));
    void a.play().catch(() => setPlaying(null));
  };
  return (
    <section style={{ display: 'grid', gap: 12 }}>
      <h2 style={{ font: 'var(--type-h2)', margin: 0 }}>{lang === 'ro' ? 'Română' : 'English'}</h2>
      <p style={{ font: 'var(--type-body)', margin: 0 }}>
        {ids.length} lines · {Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(' · ')}
      </p>
      <table style={{ borderCollapse: 'collapse', font: 'var(--type-small)', color: 'var(--text-primary)' }}>
        <thead>
          <tr>{['', 'id', 'caption', 'status', 'source', 'ms'].map((h) => <th key={h} scope="col" style={{ textAlign: 'left', padding: '4px 8px' }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {ids.map((id) => {
            const e = block[id];
            const s = status(e);
            return (
              <tr key={id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '4px 8px' }}>
                  <button type="button" disabled={!e} onClick={() => e && play(id, e)} aria-label={`play ${lang} ${id}`}
                    style={{ minWidth: 64, minHeight: 40, font: 'inherit' }}>{playing === id ? '■' : '▶'}</button>
                </td>
                <td style={{ padding: '4px 8px' }}><code>{id}</code></td>
                <td style={{ padding: '4px 8px' }} lang={lang}>{SCRIPTS[lang][id]}</td>
                <td style={{ padding: '4px 8px' }}><span style={{ background: COLOURS[s], padding: '2px 8px', borderRadius: 8 }}>{s}</span></td>
                <td style={{ padding: '4px 8px' }}>{e?.source ?? '—'}</td>
                <td style={{ padding: '4px 8px' }}>{e?.durationMs ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export const Romanian: StoryObj = { render: () => <VoiceTable lang="ro" /> };
export const English: StoryObj = { render: () => <VoiceTable lang="en" /> };
