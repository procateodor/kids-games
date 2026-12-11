import { useEffect } from 'react';
import type { SceneProps } from '@/engine-kit/types';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { Sprite } from '@/engine-kit/stage/Sprite';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { wait } from '@/engine-kit/stage/play';
import type { Action, Config, Event, State } from '../logic';

export function Scene({ state, interactive, dispatch, registerDirector }: SceneProps<Config, State, Action, Event>) {
  useEffect(() => {
    registerDirector(async (e, signal) => {
      if (e.type === 'fx/tapped' || e.type === 'fx/checked') await wait(120, signal);
    });
  }, [registerDirector]);
  return (
    <>
      <Sprite x={200} y={460} width={140} height={180} anchor="mascot"><CharacterRenderer character="tup" size={180} /></Sprite>
      <div data-testid="fixture-count" style={{ position: 'absolute', left: 600, top: 300, width: 400, textAlign: 'center', font: '800 96px var(--font-display)' }}>
        {state.count}
      </div>
      <StageButton rect={{ x: 720, y: 600, w: 160, h: 160 }} variant="success" icon="plus" iconSize={72} ariaLabel="tap"
        anchor="tap" disabled={!interactive} onTap={() => dispatch({ type: 'tap' })} data-testid="fixture-tap" />
      <StageButton rect={{ x: 960, y: 600, w: 160, h: 160 }} variant="violet" icon="check" iconSize={72} ariaLabel="check"
        anchor="check" disabled={!interactive} onTap={() => dispatch({ type: 'check' })} data-testid="fixture-check" />
    </>
  );
}
