// Le module construit se charge chez le MJ et le joueur, sans erreur (contrôle de fixtures.ts).
import { expect, test } from './fixtures';
import { MODULE_ID, WORLD } from './world';

test('le module est actif et les jetons sont là, chez le MJ et le joueur', async ({
  gm,
  player,
}) => {
  for (const { page } of [gm, player]) {
    const seen = await page.evaluate(
      (id) => ({
        active: game.modules.get(id).active as boolean,
        tokens: canvas.tokens.placeables.map((token: any) => token.name as string).sort(),
      }),
      MODULE_ID,
    );
    expect(seen).toEqual({ active: true, tokens: [WORLD.adversary, WORLD.character] });
  }
});
