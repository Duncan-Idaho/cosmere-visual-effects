import { MODULE_ID } from './constants';
import { glowIntensity, shouldGlow } from './glow';
import { syncHalo, type GlowingToken } from './halo/draw';
import { glowIntensities, glowSettings, registerSettings } from './settings';
import { isVeiled } from './veil';

type ActorToken = GlowingToken & {
  actor?: {
    type: string;
    system: { resources?: { inv?: { value?: number } } };
    statuses: Set<string>;
  } | null;
};

function update(token: unknown): void {
  const { actor } = token as ActorToken;
  const subject = actor && { type: actor.type, investiture: actor.system.resources?.inv?.value };
  syncHalo(
    token as ActorToken,
    shouldGlow(subject, glowSettings(), isVeiled()),
    glowIntensity(!!actor?.statuses.has('empowered'), glowIntensities()),
  );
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
  // Les voiles de Veiled Paths sont sur les acteurs : un voile bougé, un personnage voilé créé ou supprimé.
  'createActor',
  'updateActor',
  'deleteActor',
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
  Hooks.on('canvasReady', updateAll);
  for (const hook of CHANGES) Hooks.on(hook as 'updateActor', updateAll);
});

// Les jetons dessinés avant `ready` ne luisent pas quand Veiled Paths est actif (`isVeiled`).
Hooks.once('ready', updateAll);
