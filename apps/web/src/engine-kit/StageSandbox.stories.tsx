import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import fix01 from './__fixtures__/levels/fix-01.json';
import fix02 from './__fixtures__/levels/fix-02.json';
import { registerEngine } from './registry';
import { parseLevel, type LoadedLevel } from './loadLevel';
import { GameHost } from './host/GameHost';

registerEngine('tap-count', () => import('./__fixtures__/tap-count'));

function Sandbox({ raw }: { raw: unknown }) {
  const [loaded, setLoaded] = useState<LoadedLevel | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [key, setKey] = useState(0);
  useEffect(() => { void parseLevel(raw).then(setLoaded); }, [raw]);
  if (!loaded) return null;
  return (
    <>
      <GameHost key={key} loaded={loaded} siblings={[{ id: 'fix-01', order: 1, title: 'A', completed: false }, { id: 'fix-02', order: 2, title: 'B', completed: false }]}
        nextLevelId="fix-02" bandComplete={false}
        onCompleted={(a) => setLog((l) => [...l, `completed ${JSON.stringify(a)}`])}
        onAbandoned={() => setLog((l) => [...l, 'abandoned'])}
        onNavigate={(to) => { setLog((l) => [...l, `navigate ${JSON.stringify(to)}`]); setKey((k) => k + 1); }} />
      <output data-testid="sandbox-log" style={{ position: 'fixed', left: 0, bottom: 0, fontSize: 10, opacity: 0.01 }}>{log.join('\n')}</output>
    </>
  );
}

const meta: Meta = { title: 'Engine kit/Stage sandbox', parameters: { layout: 'fullscreen', a11y: { test: 'off' } } };
export default meta;
export const TapThree: StoryObj = { render: () => <Sandbox raw={fix01} /> };
export const WithDemo: StoryObj = { render: () => <Sandbox raw={fix02} /> };
