// Le voile de Cosmere Veiled Paths : un joueur voilé ne voit aucun halo. Le MJ baisse et lève le voile Stormlight à la
// souris, dans le panneau de ce module. Captures dans test-results/veil/.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { reload, settled } from './foundry';
import { activerModules, marquer } from './kit/foundry.mjs';
import { VEILED_PATHS } from './veiled-paths';
import { MODULE_ID, WORLD } from './world';

const SHOTS = `test-results/veil/v${process.env.E2E_GENERATION ?? '13'}`;
const NEIGHBOUR = 'Voisin d’essai';

/** Les noms des jetons qui ont un halo, dans la page. */
const glowing = (page: Page) =>
  page.evaluate(() =>
    canvas.tokens.placeables
      .filter((t: any) => t.getChildByName('cve-halo'))
      .map((t: any) => t.name as string)
      .sort(),
  );

async function expectGlowing(pages: Page[], names: string[]): Promise<void> {
  for (const page of pages) await expect.poll(() => glowing(page)).toEqual([...names].sort());
}

const snapshot = async (page: Page, name: string) => {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await page.screenshot({ path: `${SHOTS}-${name}.png` });
};

/** Ouvre le panneau de Veiled Paths par le menu de la fenêtre de la fiche, et clique la case du voile Stormlight. */
async function clickStormlightVeil(gm: Page, actorName: string): Promise<void> {
  await gm.evaluate(async (name) => {
    await game.actors.getName(name).sheet.render(true);
  }, actorName);
  const sheet = gm.locator('.application.sheet.actor');
  await sheet.locator('[data-action="toggleControls"]').click();
  await gm.getByText('Veiled Paths', { exact: true }).click();
  const box = gm.locator('.cvp-panel input[name="veil-stormlight"]');
  const before = await box.isChecked();
  await box.click();
  await expect(box).toBeChecked({ checked: !before });
  await gm.evaluate(async (name) => {
    const actor = game.actors.getName(name);
    for (const app of Object.values<any>(actor.apps)) await app.close();
  }, actorName);
}

/** Met Veiled Paths en service ou hors service, puis recharge les autres pages. */
async function setVeiledPaths(gm: Page, others: Page[], active: boolean): Promise<void> {
  if (active) await activerModules(gm, [VEILED_PATHS]);
  else {
    await gm.evaluate(async (id) => {
      const configuration = { ...game.settings.get('core', 'moduleConfiguration'), [id]: false };
      await game.settings.set('core', 'moduleConfiguration', configuration);
    }, VEILED_PATHS);
  }
  for (const page of [gm, ...others]) await reload(page);
}

test('un joueur voilé ne voit aucun halo ; le MJ et les autres les voient', async ({
  gm,
  player,
  witness,
  marque,
  reglages,
}) => {
  const pages = [gm.page, player.page, witness.page];
  const all = [WORLD.character, WORLD.adversary, NEIGHBOUR];
  await reglages.poser(`${MODULE_ID}.glowAdversaries`, true);
  // Un voisin : le personnage d'un autre joueur, avec son jeton.
  await gm.page.evaluate(
    async ([names, neighbour, flags]) => {
      const owner = game.users.getName(names.witness);
      const actor = await Actor.create({
        name: neighbour,
        type: 'character',
        ownership: { default: 0, [owner.id]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
        system: { resources: { inv: { value: 1, max: { override: 3, useOverride: true } } } },
        ...flags,
      });
      await canvas.scene.createEmbeddedDocuments('Token', [
        { name: neighbour, actorId: actor.id, actorLink: true, x: 950, y: 750, ...flags },
      ]);
    },
    [WORLD, NEIGHBOUR, marquer({}, marque)] as const,
  );

  try {
    await setVeiledPaths(gm.page, [player.page, witness.page], true);
    await expectGlowing(pages, all);
    await snapshot(player.page, 'leve-joueur');

    await clickStormlightVeil(gm.page, WORLD.character);
    await expectGlowing([player.page], []);
    await settled(...pages);
    await expectGlowing([player.page], []);
    await expectGlowing([gm.page, witness.page], all);
    await snapshot(player.page, 'voile-joueur');
    await snapshot(gm.page, 'voile-mj');
    await snapshot(witness.page, 'voile-temoin');

    // Au chargement aussi, et les jetons redessinés ensuite n'en retrouvent pas.
    await reload(player.page);
    await settled(...pages);
    await expectGlowing([player.page], []);
    await player.page.evaluate(() => canvas.draw());
    await settled(...pages);
    await expectGlowing([player.page], []);

    // Levé, sans recharger.
    await clickStormlightVeil(gm.page, WORLD.character);
    await expectGlowing(pages, all);
    await snapshot(player.page, 'releve-joueur');

    // Veiled Paths coupé, voile encore baissé sur le personnage : rien ne change.
    await clickStormlightVeil(gm.page, WORLD.character);
    await expectGlowing([player.page], []);
    await setVeiledPaths(gm.page, [player.page, witness.page], false);
    await expectGlowing(pages, all);
  } finally {
    await setVeiledPaths(gm.page, [player.page, witness.page], false);
  }
});
