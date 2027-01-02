// Les captures du README (docs/img/), prises avec les seules images de ce dépôt : sans l'interface de Foundry, son
// marqueur de tour ni ses bagues. Elles sortent dans test-results/readme/ ; les copier dans docs/img/ à la main.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { settled } from './foundry';
import { WORLD } from './world';

const SHOTS = `test-results/readme/v${process.env.E2E_GENERATION ?? '13'}`;

const glowing = (page: Page) =>
  page.evaluate(() =>
    canvas.tokens.placeables
      .filter((t: any) => t.getChildByName('cve-halo'))
      .map((t: any) => t.name as string)
      .sort(),
  );

/** La bande des jetons, seule : tout ce qui n'est pas le canevas est masqué le temps de la capture. */
async function capture(page: Page, path: string): Promise<void> {
  const style = await page.addStyleTag({
    content: 'body > *:not(#board) { visibility: hidden !important; }',
  });
  const clip = await page.evaluate(async () => {
    canvas.tokens.releaseAll();
    // Les icônes d'état sont celles du système : elles n'entrent pas dans les captures.
    for (const token of canvas.tokens.placeables) token.effects.visible = false;
    await canvas.animatePan({ x: 500, y: 300, scale: 1, duration: 0 });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const from = canvas.stage.toGlobal(new PIXI.Point(50, 190));
    return { x: from.x, y: from.y, width: 900, height: 220 };
  });
  await page.screenshot({ path, clip });
  await style.evaluate((element: any) => element.remove());
}

test('captures du README : sol clair et sol sombre, de jour et de nuit', async ({ gm, player }) => {
  const previous = await gm.page.evaluate(() => game.scenes.active.id as string);
  try {
    let actors: string[] | undefined;
    for (const [name, darkness] of [
      ['jour', 0],
      ['nuit', 1],
    ] as const) {
      actors = await gm.page.evaluate(
        async (options) => {
          const url = '/modules/cve-banc/showcase.js';
          const { showcase } = await import(url);
          const made = await showcase({
            ...options,
            actors: options.actors?.map((id: string) => game.actors.get(id)),
          });
          return made.actors.map((actor: any) => actor.id);
        },
        { playerName: WORLD.player, name, darkness, actors },
      );
      await settled(gm.page, player.page);
      await player.page.waitForFunction(
        (scene) => canvas.ready && canvas.scene.name === scene,
        name,
      );
      await expect.poll(() => glowing(player.page)).toEqual(['Aria', 'Cira']);
      await capture(player.page, `${SHOTS}-${name}.png`);
    }
  } finally {
    await gm.page.evaluate(async (id) => {
      await game.scenes.get(id).activate();
      for (const scene of game.scenes.filter((s: any) => ['jour', 'nuit'].includes(s.name))) {
        await scene.delete();
      }
    }, previous);
  }
});
