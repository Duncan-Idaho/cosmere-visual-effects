// La recette en jeu : `npm run build`, puis `node tests/e2e/recette.mjs tests/e2e/recette.json`.
/* global game, Combat, CONST */
import { recette } from './kit/recette.mjs';

await recette(undefined, {
  module: 'cosmere-visual-effects',
  liens: ['dist', 'tests/e2e/bench-module'],
  joueurs: ['Joueur'],
  preparer: async (page) => {
    await page.evaluate(async () => {
      if (game.paused) game.togglePause(false, { broadcast: true });
      const tracker = game.settings.get('core', 'combatTrackerConfig');
      await game.settings.set('core', 'combatTrackerConfig', {
        ...tracker,
        turnMarker: { ...tracker.turnMarker, enabled: true },
      });
      const url = '/modules/cve-banc/showcase.js';
      const { showcase } = await import(url);
      const night = await showcase({ playerName: 'Joueur', name: 'Nuit', darkness: 1 });
      const { scene, actors } = await showcase({
        playerName: 'Joueur',
        name: 'Jour',
        actors: night.actors,
      });
      // Aria : bague dynamique, barres et marqueur de tour.
      const token = scene.tokens.find((t) => t.name === 'Aria');
      await token.update({
        'ring.enabled': true,
        'texture.src': 'modules/cve-banc/portrait.svg',
        displayBars: CONST.TOKEN_DISPLAY_MODES.ALWAYS,
        'bar1.attribute': 'resources.hea',
        'bar2.attribute': 'resources.foc',
      });
      await actors[0].update({ 'system.resources.hea.value': 6 });
      const combat = await Combat.create({ scene: scene.id, active: true });
      await combat.createEmbeddedDocuments('Combatant', [
        { tokenId: token.id, sceneId: scene.id, actorId: actors[0].id, initiative: 10 },
      ]);
      await combat.startCombat();
    });
  },
});
