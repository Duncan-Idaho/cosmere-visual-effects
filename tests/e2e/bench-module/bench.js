/* global Hooks, game, canvas */
// Module du banc : l'attente du repos (repos.mjs, copie du kit) et la remise à zéro. Les essais se servent des mêmes
// personnages, dont ils changent les données : la remise à zéro rend aux acteurs, aux jetons et aux réglages l'état
// relevé à la fin de la mise en place, et supprime les jetons et les acteurs qui n'y étaient pas.
import { suivreHooks } from './repos.mjs';

const quiet = suivreHooks();

const ID = 'cve-banc';
const MODULE = 'cosmere-visual-effects';
/** Ce qu'un essai change d'un acteur ou d'un jeton gardé. */
const ACTOR_FIELDS = ['name', 'system', 'flags', 'ownership'];
const TOKEN_FIELDS = ['x', 'y', 'width', 'height', 'elevation', 'hidden', 'actorLink', 'delta'];

const moduleSettings = () =>
  [...game.settings.settings.values()].filter((setting) => setting.namespace === MODULE);

const pick = (data, fields) => Object.fromEntries(fields.map((field) => [field, data[field]]));

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Fin de la mise en place (MJ) : le monde de départ, gardé dans un réglage pour survivre aux rechargements. */
async function remember() {
  await game.settings.set(ID, 'start', {
    actors: game.actors.map((actor) => actor.toObject()),
    tokens: game.scenes.active.tokens.map((token) => token.toObject()),
    settings: Object.fromEntries(
      moduleSettings().map(({ key }) => [key, game.settings.get(MODULE, key)]),
    ),
  });
}

async function resetSettings(start) {
  for (const { key, scope } of moduleSettings()) {
    if (scope === 'world' && !game.user.isGM) continue;
    if (same(game.settings.get(MODULE, key), start.settings[key])) continue;
    await game.settings.set(MODULE, key, start.settings[key]);
  }
}

async function resetWorld(start) {
  const scene = game.scenes.active;
  const known = new Set(start.tokens.map((data) => data._id));
  const added = scene.tokens.filter((token) => !known.has(token.id)).map(({ id }) => id);
  if (added.length) await scene.deleteEmbeddedDocuments('Token', added);

  for (const actor of [...game.actors]) {
    const data = start.actors.find(({ _id }) => _id === actor.id);
    if (!data) await actor.delete();
    else if (!same(pick(actor.toObject(), ACTOR_FIELDS), pick(data, ACTOR_FIELDS))) {
      await actor.update(pick(data, ACTOR_FIELDS), { recursive: false });
    }
  }

  const missing = start.tokens.filter((data) => !scene.tokens.get(data._id));
  if (missing.length) await scene.createEmbeddedDocuments('Token', missing, { keepId: true });
  const changed = start.tokens
    .filter(
      (data) =>
        !same(pick(scene.tokens.get(data._id).toObject(), TOKEN_FIELDS), pick(data, TOKEN_FIELDS)),
    )
    .map((data) => ({ _id: data._id, ...pick(data, TOKEN_FIELDS) }));
  if (changed.length) await scene.updateEmbeddedDocuments('Token', changed, { animate: false });
}

/** Appelée par le kit après chaque essai, dans chaque session : le MJ d'abord. */
async function remiseAZero() {
  const start = game.settings.get(ID, 'start');
  if (canvas.ready) canvas.tokens.releaseAll();
  await quiet.attendre(2_000);
  await resetSettings(start);
  if (game.user.isGM) await resetWorld(start);
  // Un aller-retour au moins : ce que le MJ vient de changer est arrivé dans cette page.
  await quiet.attendre(2_000);
}

Hooks.once('init', () => {
  game.settings.register(ID, 'start', { scope: 'world', config: false, type: Object, default: {} });
  game.modules.get(ID).api = { remember, remiseAZero };
});
