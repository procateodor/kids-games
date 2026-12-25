import { Character, cn } from '@poiana/ui';
import type { GameMeta } from '@/games/registry';
import { GameScene } from '@/screens/Landing/scenes';

/** A game as a small picture: its own scene with its friend standing on it. A part of its own, as the scenes are; off the screen it is not drawn. */
export default function GamePicture({ game, className }: { game: GameMeta; className: string }) {
  const { host, scene, tint } = game.landing;
  return (
    <span aria-hidden className={cn('relative flex items-end justify-center overflow-hidden [content-visibility:auto]', tint, className)}>
      <GameScene id={scene} />
      <Character who={host.who} pose={host.pose} size={96} motion={false} className="relative h-[72%] w-auto translate-y-0.5" />
    </span>
  );
}
