// Le halo à l'écran : il suit le jeton, disparaît avec lui, n'écrit rien. Captures dans test-results/halo/.
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { marquer } from './kit/foundry.mjs';
import { settled } from './foundry';
import { MODULE_ID, WORLD } from './world';

const SHOTS = `test-results/halo/v${process.env.E2E_GENERATION ?? '13'}`;

/** Le halo du personnage tel qu'il est dessiné, en pixels de la scène. */
const halo = (page: Page) =>
  page.evaluate((name) => {
    const token = canvas.tokens.placeables.find((t: any) => t.name === name);
    const sprite = token?.getChildByName('cve-halo');
    if (!sprite) return null;
    const center = canvas.stage.toLocal(sprite.getGlobalPosition());
    return {
      x: Math.round(center.x),
      y: Math.round(center.y),
      width: Math.round(sprite.width),
      alpha: sprite.alpha as number,
      visible: token.visible && sprite.visible,
      // Dessiné avant ce qui découpe l'image, avant les barres et le marqueur de tour.
      under: ['voidMesh', 'bars', 'turnMarker']
        .map((key) => token[key])
        .filter(Boolean)
        .every((child: any) => token.getChildIndex(sprite) < token.getChildIndex(child)),
    };
  }, WORLD.character);

const update = (page: Page, changes: Record<string, unknown>) =>
  page.evaluate(
    async ([name, data]) => {
      const token = canvas.scene.tokens.find((t: any) => t.name === name);
      await token.update(data, { animate: false });
    },
    [WORLD.character, changes] as const,
  );

test('il suit le jeton, chez le MJ et le joueur, et disparaît avec lui', async ({ gm, player }) => {
  const both = async (expected: Record<string, unknown>) => {
    for (const { page } of [gm, player]) {
      await expect.poll(() => halo(page)).toMatchObject(expected);
    }
  };
  await both({ x: 750, y: 550, width: 150, alpha: 1, visible: true, under: true });

  await update(gm.page, { x: 900, y: 300 });
  await both({ x: 950, y: 350, under: true });
  await update(gm.page, { width: 2, height: 2 });
  await both({ x: 1000, y: 400, width: 300 });
  await update(gm.page, { elevation: 20 });
  await both({ x: 1000, y: 400, width: 300, visible: true, under: true });

  await update(gm.page, { hidden: true });
  await expect.poll(() => halo(gm.page)).toMatchObject({ alpha: 0.5, visible: true });
  await expect.poll(() => halo(player.page)).toMatchObject({ visible: false });
  await update(gm.page, { hidden: false });
  await both({ alpha: 1, visible: true });

  await gm.page.evaluate(async (name) => {
    await canvas.scene.tokens.find((t: any) => t.name === name).delete();
  }, WORLD.character);
  await settled(gm.page, player.page);
  for (const { page } of [gm, player]) {
    expect(await halo(page)).toBeNull();
    // Aucun halo ne reste sur un jeton qui n'est plus sur la scène.
    const orphans = await page.evaluate(
      () =>
        canvas.tokens.objects.children.filter(
          (t: any) => t.getChildByName('cve-halo') && !canvas.tokens.placeables.includes(t),
        ).length,
    );
    expect(orphans).toBe(0);
  }
});

test('rien n’est écrit, et la scène n’est pas éclairée', async ({ gm, player, reglages }) => {
  await reglages.poser(`${MODULE_ID}.glowAdversaries`, true);
  for (const { page } of [gm, player]) {
    // Toute écriture d'un document passe par cette demande au serveur.
    await page.evaluate(() => {
      const socket = game.socket;
      const emit = socket.emit;
      (window as any).writes = [];
      (window as any).restore = () => (socket.emit = emit);
      socket.emit = function (this: unknown, event: string, ...args: unknown[]) {
        if (event === 'modifyDocument') (window as any).writes.push(args[0]);
        return emit.call(this, event, ...args);
      };
    });
  }
  try {
    for (const { page } of [gm, player]) {
      await page.evaluate(() => canvas.draw());
      await expect.poll(() => halo(page)).not.toBeNull();
    }
    await settled(gm.page, player.page);
    for (const { page } of [gm, player]) {
      expect(
        await page.evaluate(() => ({
          writes: (window as any).writes,
          // Un sprite de la couche des jetons : ni source de lumière, ni dessin sous l'éclairage.
          layers: canvas.tokens.placeables.map((t: any) => {
            const sprite = t.getChildByName('cve-halo');
            return (
              sprite.parent === t && !(sprite instanceof foundry.canvas.sources.PointLightSource)
            );
          }),
        })),
      ).toEqual({ writes: [], layers: [true, true] });
    }
  } finally {
    for (const { page } of [gm, player]) await page.evaluate(() => (window as any).restore());
  }
});

test('captures : carte claire et carte sombre, bague, barres, marqueur de tour', async ({
  gm,
  player,
  marque,
  reglages,
}) => {
  // Le marqueur de tour n'est pas activé dans toutes les instances : l'essai ne compte pas dessus.
  const tracker = await gm.page.evaluate(
    () => game.settings.get('core', 'combatTrackerConfig') as Record<string, any>,
  );
  await reglages.poser('core.combatTrackerConfig', {
    ...tracker,
    turnMarker: { ...tracker.turnMarker, enabled: true },
  });
  await gm.page.evaluate(
    async ([name, flags]) => {
      const token = canvas.tokens.placeables.find((t: any) => t.name === name);
      await token.document.update({
        'ring.enabled': true,
        'texture.src': 'modules/cve-banc/portrait.svg',
        displayBars: CONST.TOKEN_DISPLAY_MODES.ALWAYS,
        'bar1.attribute': 'resources.hea',
        'bar2.attribute': 'resources.foc',
      });
      await token.actor.update({ 'system.resources.hea.value': 6 });
      await token.actor.update({ 'system.resources.foc.value': 1 });
      const combat = await Combat.create({ scene: canvas.scene.id, active: true, ...flags });
      await combat.createEmbeddedDocuments('Combatant', [
        { tokenId: token.id, sceneId: canvas.scene.id, actorId: token.actor.id, initiative: 10 },
      ]);
      await combat.startCombat();
    },
    [WORLD.character, marquer({}, marque)] as const,
  );
  const maps = [
    { name: 'claire', color: '#f4f1e8', darkness: 0 },
    { name: 'sombre', color: '#14161c', darkness: 0 },
    { name: 'nuit', color: '#8a8a7a', darkness: 1 },
  ];
  // Le fond est à la scène en 13, à son niveau en 14.
  const paint = (color: string) =>
    gm.page.evaluate(async (value) => {
      const level = canvas.scene.levels?.contents[0];
      if (level) await level.update({ 'background.color': value });
      else await canvas.scene.update({ backgroundColor: value });
    }, color);
  const background = await gm.page.evaluate(
    () =>
      (canvas.scene.levels?.contents[0]?.toObject().background.color ??
        canvas.scene.toObject().backgroundColor) as string,
  );
  try {
    for (const map of maps) {
      await paint(map.color);
      await gm.page.evaluate(async (darkness) => {
        await canvas.scene.update({
          'environment.darknessLevel': darkness,
          'environment.globalLight.enabled': false,
        });
      }, map.darkness);
      for (const [who, { page }] of Object.entries({ mj: gm, joueur: player })) {
        await settled(gm.page, player.page);
        await page.waitForFunction(() => canvas.ready === true);
        // Le marqueur de tour est là, et le halo dessous.
        await page.waitForFunction(
          (name) => !!canvas.tokens.placeables.find((t: any) => t.name === name).turnMarker,
          WORLD.character,
        );
        await expect.poll(() => halo(page)).toMatchObject({ under: true });
        const clip = await page.evaluate(async () => {
          // Deux images : le dessin du changement est à l'écran.
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const scale = canvas.stage.scale.x;
          const from = canvas.stage.toGlobal(new PIXI.Point(620, 420));
          return { x: from.x, y: from.y, width: 760 * scale, height: 260 * scale };
        });
        await page.screenshot({ path: `${SHOTS}-${map.name}-${who}.png`, clip });
      }
    }
  } finally {
    await paint(background);
    await gm.page.evaluate(async () => {
      await canvas.scene.update({
        'environment.darknessLevel': 0,
        'environment.globalLight.enabled': true,
      });
    });
  }
});

test('coût avec vingt jetons qui luisent', async ({ gm, marque, reglages }) => {
  await reglages.poser(`${MODULE_ID}.glowAdversaries`, true);
  await gm.page.evaluate(
    async ([name, flags]) => {
      const actorId = game.actors.getName(name).id;
      const tokens = Array.from({ length: 18 }, (_, i) => ({
        name: `Figurant ${i}`,
        x: 300 + (i % 6) * 250,
        y: 100 + Math.floor(i / 6) * 150,
        texture: { src: 'icons/svg/mystery-man.svg' },
        actorId,
        actorLink: true,
        ...flags,
      }));
      await canvas.scene.createEmbeddedDocuments('Token', tokens);
    },
    [WORLD.character, marquer({}, marque)] as const,
  );
  await expect
    .poll(() =>
      gm.page.evaluate(
        () => canvas.tokens.placeables.filter((t: any) => t.getChildByName('cve-halo')).length,
      ),
    )
    .toBe(20);
  const cost = await gm.page.evaluate(async () => {
    const gl = canvas.app.renderer.gl;
    const sprites = canvas.tokens.placeables.map((t: any) => t.getChildByName('cve-halo'));
    // Temps d'un rendu complet, carte graphique comprise : cent rendus d'affilée, puis une lecture qui les attend.
    const render = () => {
      const pixel = new Uint8Array(4);
      const read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      read();
      const start = performance.now();
      for (let i = 0; i < 100; i++) canvas.app.renderer.render(canvas.app.stage);
      read();
      return (performance.now() - start) / 100;
    };
    // Appels de dessin d'un rendu, avec et sans halo.
    const drawCalls = (renderable: boolean) => {
      for (const sprite of sprites) sprite.renderable = renderable;
      let calls = 0;
      const original = gl.drawElements;
      gl.drawElements = (...args: unknown[]) => {
        calls++;
        original.apply(gl, args);
      };
      canvas.app.renderer.render(canvas.app.stage);
      delete gl.drawElements;
      return calls;
    };
    const calls = { withHalo: drawCalls(true), without: drawCalls(false) };
    const median = (values: number[]) =>
      values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
    const withHalo: number[] = [];
    const without: number[] = [];
    // En alternance, pour que la dérive du poste touche les deux.
    for (let round = 0; round < 5; round++) {
      for (const [renderable, times] of [
        [true, withHalo],
        [false, without],
      ] as const) {
        for (const sprite of sprites) sprite.renderable = renderable;
        times.push(render());
      }
    }
    for (const sprite of sprites) sprite.renderable = true;
    return { calls, withHaloMs: median(withHalo), withoutMs: median(without) };
  });
  console.log(`coût (20 jetons, médianes) : ${JSON.stringify(cost)}`);
  test.info().annotations.push({ type: 'coût', description: JSON.stringify(cost) });
});
