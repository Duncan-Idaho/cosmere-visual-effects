// Peuple le monde neuf par l'API de Foundry, depuis une session MJ. Personnages fictifs.
import type { Page } from '@playwright/test';
import { BENCH, WORLD } from './world';

export async function seedWorld(page: Page): Promise<void> {
  await page.evaluate(async (names) => {
    // Le monde d'une instance V14 s'ouvre en pause, et le joueur ne bouge alors pas son jeton.
    if (game.paused) game.togglePause(false, { broadcast: true });
    // Créé par la mise en place du kit.
    const player = game.users.getName(names.player);
    // Investiture : 1 sur 3 (le maximum est saisi à la main).
    const system = { resources: { inv: { value: 1, max: { override: 3, useOverride: true } } } };
    const character = await Actor.create({
      system,
      name: names.character,
      type: 'character',
      ownership: { default: 0, [player.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
    });
    await player.update({ character: character.id });
    const adversary = await Actor.create({ name: names.adversary, type: 'adversary', system });

    const scene = await Scene.create({
      name: names.scene,
      width: 2000,
      height: 1200,
      padding: 0,
      grid: { size: 100, distance: 5, units: 'ft' },
      tokenVision: false,
      initial: { x: 1000, y: 600, scale: 0.8 },
    });
    await scene.activate();
    await scene.createEmbeddedDocuments(
      'Token',
      [character, adversary].map((actor, index) => ({
        name: actor.name,
        actorId: actor.id,
        actorLink: true,
        x: [700, 1200][index],
        y: [500, 500][index],
      })),
    );
  }, WORLD);
  // Le monde auquel chaque essai revient (bench-module/bench.js).
  await page.evaluate((id) => game.modules.get(id).api.remember(), BENCH);
}
