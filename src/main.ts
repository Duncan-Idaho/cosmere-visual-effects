import { MODULE_ID } from './constants';
import { shouldGlow } from './glow';
import { syncHalo, type GlowingToken } from './halo/draw';
import { glowSettings, registerSettings } from './settings';

type ActorToken = GlowingToken & {
  actor?: { type: string; system: { resources?: { inv?: { value?: number } } } } | null;
};

function update(token: unknown): void {
  const { actor } = token as ActorToken;
  const subject = actor && { type: actor.type, investiture: actor.system.resources?.inv?.value };
  syncHalo(token as ActorToken, shouldGlow(subject, glowSettings()));
}

function updateAll(): void {
  if (!canvas?.ready) return;
  for (const token of canvas.tokens!.placeables) update(token);
}

/**
 * Ce qui peut changer l'investiture préparée ou l'acteur d'un jeton sans que celui-ci soit redessiné : l'acteur, ses
 * effets et ses objets (qui portent des effets), et les données propres d'un jeton non lié.
 */
const CHANGES = [
  'updateActor',
  'updateToken',
  ...['ActiveEffect', 'Item'].flatMap((name) => [
    `create${name}`,
    `update${name}`,
    `delete${name}`,
  ]),
];

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | init`);
  registerSettings(updateAll);
  Hooks.on('drawToken', update);
  Hooks.on('refreshToken', update);
  for (const hook of CHANGES) Hooks.on(hook as 'updateActor', updateAll);
});
