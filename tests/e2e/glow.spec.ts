// Quand luire : l'investiture saisie sur la fiche et les réglages cochés dans la fenêtre de Foundry, sans recharger.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { settled } from './foundry';
import { MODULE_ID, WORLD } from './world';

const SHOTS = `test-results/glow/v${process.env.E2E_GENERATION ?? '13'}`;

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

/** Saisit l'investiture dans la barre de la fiche, à la souris et au clavier, puis ferme la fiche. */
async function typeInvestiture(page: Page, name: string, value: number): Promise<void> {
  await page.evaluate(async (actorName) => {
    const token = canvas.tokens.placeables.find((t: any) => t.name === actorName);
    await token.actor.sheet.render(true);
  }, name);
  const bar = page.locator('.resource.inv .bar').first();
  await bar.click();
  const input = bar.locator('input');
  await input.fill(String(value));
  await input.press('Enter');
  await expect(bar.locator('.current')).toHaveText(String(value));
  await page.evaluate(async (actorName) => {
    const token = canvas.tokens.placeables.find((t: any) => t.name === actorName);
    await token.actor.sheet.close();
  }, name);
}

/** Coche ou décoche un réglage du module dans « Configurer les paramètres », puis enregistre. */
async function toggleSetting(page: Page, key: string): Promise<void> {
  await page.evaluate(() => game.settings.sheet.render(true));
  const app = page.locator('#settings-config');
  await app.locator(`[data-tab="${MODULE_ID}"]`).first().click();
  await app.locator(`[name="${MODULE_ID}.${key}"]`).click();
  await app.locator('button[type="submit"]').click();
  // En 14, le premier enregistrement demande de recharger, à cause d'un réglage du système (`applyButtonsTo`, relu en
  // texte) : on refuse, les nôtres agissent sans cela.
  if (process.env.E2E_GENERATION === '14') {
    const refuse = page.locator('#reload-world-confirm button[data-action="no"]');
    await refuse.click({ timeout: 3_000 }).catch(() => {});
  }
  await page.evaluate(() => game.settings.sheet.close());
}

const snapshot = async (page: Page, name: string) => {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  await page.screenshot({ path: `${SHOTS}-${name}.png` });
};

for (const linked of [true, false]) {
  test(`le personnage s’éteint à 0 et luit à 1, jeton ${linked ? 'lié' : 'non lié'}`, async ({
    gm,
    player,
  }) => {
    const pages = [gm.page, player.page];
    if (!linked) {
      await gm.page.evaluate(async (name) => {
        await canvas.scene.tokens.find((t: any) => t.name === name).update({ actorLink: false });
      }, WORLD.character);
      await settled(...pages);
    }
    await expectGlowing(pages, [WORLD.character]);

    // Le joueur, propriétaire du personnage, puis le MJ.
    await typeInvestiture(player.page, WORLD.character, 0);
    await expectGlowing(pages, []);
    await snapshot(player.page, `eteint-joueur-${linked ? 'lie' : 'non-lie'}`);
    await typeInvestiture(gm.page, WORLD.character, 1);
    await expectGlowing(pages, [WORLD.character]);
    await snapshot(player.page, `allume-joueur-${linked ? 'lie' : 'non-lie'}`);

    // Un jeton non lié a son propre acteur : celui de l'annuaire ne change pas.
    const base = await gm.page.evaluate(
      (name) => game.actors.getName(name).system.resources.inv.value as number,
      WORLD.character,
    );
    expect(base).toBe(1);
  });
}

test('un effet qui ramène le maximum à 0 éteint le jeton, son retrait le rallume', async ({
  gm,
  player,
}) => {
  const pages = [gm.page, player.page];
  await expectGlowing(pages, [WORLD.character]);
  await gm.page.evaluate(async (name) => {
    await game.actors.getName(name).createEmbeddedDocuments('ActiveEffect', [
      {
        name: 'Sans investiture',
        changes: [
          {
            key: 'system.resources.inv.max.override',
            mode: CONST.ACTIVE_EFFECT_MODES.OVERRIDE,
            value: '0',
          },
        ],
      },
    ]);
  }, WORLD.character);
  await expectGlowing(pages, []);
  await gm.page.evaluate(async (name) => {
    const actor = game.actors.getName(name);
    await actor.deleteEmbeddedDocuments(
      'ActiveEffect',
      actor.effects.map((e: any) => e.id),
    );
  }, WORLD.character);
  await expectGlowing(pages, [WORLD.character]);
});

test('chaque réglage agit sur son type d’acteur, sans recharger', async ({
  gm,
  player,
  reglages,
}) => {
  const pages = [gm.page, player.page];
  // Remis à leur valeur de départ après l'essai.
  await reglages.poser(`${MODULE_ID}.glowCharacters`, true);
  await reglages.poser(`${MODULE_ID}.glowAdversaries`, false);
  await expectGlowing(pages, [WORLD.character]);

  await toggleSetting(gm.page, 'glowAdversaries');
  await expectGlowing(pages, [WORLD.character, WORLD.adversary]);
  await snapshot(player.page, 'deux-joueur');
  await toggleSetting(gm.page, 'glowCharacters');
  await expectGlowing(pages, [WORLD.adversary]);
  await snapshot(player.page, 'adversaire-joueur');
  await toggleSetting(gm.page, 'glowAdversaries');
  await expectGlowing(pages, []);

  // L'investiture ne rallume pas un type désactivé.
  await typeInvestiture(gm.page, WORLD.character, 3);
  await expectGlowing(pages, []);
  await toggleSetting(gm.page, 'glowCharacters');
  await expectGlowing(pages, [WORLD.character]);
});

/** L'opacité du halo du personnage, dans la page. */
const opacity = (page: Page) =>
  page.evaluate((name) => {
    const token = canvas.tokens.placeables.find((t: any) => t.name === name);
    const sprite = token?.getChildByName('cve-halo');
    return sprite ? Math.round(sprite.alpha * 100) : null;
  }, WORLD.character);

async function expectOpacity(pages: Page[], percent: number): Promise<void> {
  for (const page of pages) await expect.poll(() => opacity(page)).toBe(percent);
}

/** Pose ou retire un état par le menu du jeton (clic droit), à la souris. */
async function clickStatus(page: Page, status: string): Promise<void> {
  const point = await page.evaluate((name) => {
    const token = canvas.tokens.placeables.find((t: any) => t.name === name);
    const { x, y } = canvas.stage.toGlobal(token.center);
    return { x, y };
  }, WORLD.character);
  await page.mouse.click(point.x, point.y, { button: 'right' });
  const hud = page.locator('#token-hud');
  await hud.locator('[data-action="togglePalette"][data-palette="effects"]').click();
  await hud.locator(`[data-status-id="${status}"]`).click();
  await page.evaluate(() => canvas.hud.token.close());
}

/** Saisit une intensité dans « Configurer les paramètres », puis enregistre. */
async function typeIntensity(page: Page, key: string, value: number): Promise<void> {
  await page.evaluate(() => game.settings.sheet.render(true));
  const app = page.locator('#settings-config');
  await app.locator(`[data-tab="${MODULE_ID}"]`).first().click();
  const input = app.locator(`range-picker[name="${MODULE_ID}.${key}"] input[type="number"]`);
  await input.fill(String(value));
  await input.press('Tab');
  await app.locator('button[type="submit"]').click();
  if (process.env.E2E_GENERATION === '14') {
    const refuse = page.locator('#reload-world-confirm button[data-action="no"]');
    await refuse.click({ timeout: 3_000 }).catch(() => {});
  }
  await page.evaluate(() => game.settings.sheet.close());
}

test('l’intensité suit l’état Empowered et les deux réglages, sans recharger', async ({
  gm,
  player,
  reglages,
}) => {
  const pages = [gm.page, player.page];
  // Remis à leur valeur de départ après l'essai.
  await reglages.poser(`${MODULE_ID}.intensityInvested`, 10);
  await reglages.poser(`${MODULE_ID}.intensityEmpowered`, 30);
  await expectOpacity(pages, 10);

  await clickStatus(gm.page, 'empowered');
  await expectOpacity(pages, 30);
  await snapshot(player.page, 'empowered-joueur');
  await typeIntensity(gm.page, 'intensityEmpowered', 60);
  await expectOpacity(pages, 60);
  await clickStatus(gm.page, 'empowered');
  await expectOpacity(pages, 10);
  await typeIntensity(gm.page, 'intensityInvested', 45);
  await expectOpacity(pages, 45);
  await snapshot(player.page, 'intensite-joueur');
});
