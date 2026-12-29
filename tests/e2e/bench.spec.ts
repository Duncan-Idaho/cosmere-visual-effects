// Le banc lui-même : la remise à zéro rend la scène et la vue, et le module démarre sans le module d'essai.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { reload } from './foundry';
import { BENCH, MODULE_ID, WORLD } from './world';

/** Ce qu'un essai peut changer de la scène et de la vue. */
const sceneAndView = (page: Page) =>
  page.evaluate((name) => {
    const scene = canvas.scene.toObject() as any;
    const token = canvas.scene.tokens.find((t: any) => t.name === name).toObject();
    return {
      tokenVision: scene.tokenVision,
      environment: scene.environment,
      backgrounds: scene.levels?.map((level: any) => level.background.color) ?? [
        scene.backgroundColor,
      ],
      sight: token.sight,
      view: [canvas.stage.pivot.x, canvas.stage.pivot.y, canvas.stage.scale.x].map((value) =>
        Number(value.toFixed(2)),
      ),
    };
  }, WORLD.character);

const resetBench = (page: Page) =>
  page.evaluate((id) => game.modules.get(id).api.remiseAZero(), BENCH);

test('la remise à zéro rend la vision, la scène et la vue', async ({ gm, player }) => {
  const pages = [gm.page, player.page];
  // Le MJ d'abord, comme le kit.
  for (const page of pages) await resetBench(page);
  const before = await Promise.all(pages.map(sceneAndView));

  await gm.page.evaluate(async (name) => {
    const token = canvas.scene.tokens.find((t: any) => t.name === name);
    await token.update({ 'sight.enabled': !token.sight.enabled, 'sight.range': 30 });
    const color = '#14161c';
    const level = canvas.scene.levels?.contents[0];
    if (level) await level.update({ 'background.color': color });
    await canvas.scene.update({
      tokenVision: true,
      'environment.darknessLevel': 1,
      'environment.globalLight.enabled': false,
      ...(level ? {} : { backgroundColor: color }),
    });
  }, WORLD.character);
  await expect.poll(() => sceneAndView(player.page).then((s) => s.tokenVision)).toBe(true);
  for (const [index, page] of pages.entries()) {
    await page.evaluate(() => canvas.pan({ x: 200, y: 200, scale: 1.5 }));
    expect((await sceneAndView(page)).view).not.toEqual(before[index]!.view);
  }

  for (const page of pages) await resetBench(page);
  for (const [index, page] of pages.entries()) {
    await expect.poll(() => sceneAndView(page)).toEqual(before[index]);
  }
});

/** Met le module d'essai en service ou hors service, puis recharge le MJ et le joueur. */
async function setBench(gm: Page, player: Page, active: boolean): Promise<void> {
  await gm.evaluate(
    async ([id, value]) => {
      const configuration = { ...game.settings.get('core', 'moduleConfiguration'), [id]: value };
      await game.settings.set('core', 'moduleConfiguration', configuration);
    },
    [BENCH, active] as const,
  );
  for (const page of [gm, player]) await reload(page);
}

test('le module démarre sans le module d’essai, chez le MJ et le joueur', async ({
  gm,
  player,
}) => {
  const sessions = [gm, player];
  const seen = sessions.map((session) => session.erreurs.length);
  try {
    await setBench(gm.page, player.page, false);
    for (const [index, { page, erreurs, utilisateur }] of sessions.entries()) {
      expect(await page.evaluate((id) => game.modules.get(id).active, BENCH)).toBe(false);
      // L'effet du démarrage : les réglages sont là, et le personnage investi luit.
      await expect
        .poll(() =>
          page.evaluate(
            ([id, name]) => ({
              settings: game.settings.settings.has(`${id}.glowCharacters`),
              halo: !!canvas.tokens.placeables
                .find((t: any) => t.name === name)
                .getChildByName('cve-halo'),
            }),
            [MODULE_ID, WORLD.character] as const,
          ),
        )
        .toEqual({ settings: true, halo: true });
      expect(erreurs.slice(seen[index]), `erreurs au démarrage (${utilisateur})`).toEqual([]);
    }
  } finally {
    await setBench(gm.page, player.page, true);
  }
});
