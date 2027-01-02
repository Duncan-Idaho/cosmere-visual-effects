/* global game, Actor, Scene, CONST */
// La scène de démonstration des captures du README et de la recette : un sol à moitié clair, à moitié sombre, et quatre
// personnages fictifs, dessinés pour ce dépôt. Chargée dans la page du MJ par le banc et par la recette.
const PATH = 'modules/cve-banc';

/** [nom, type, investiture, x, y, image] */
const FIGURES = [
  ['Aria', 'character', 1, 100, 250, 'figure-1'],
  ['Borin', 'character', 0, 300, 250, 'figure-2'],
  ['Cira', 'character', 2, 600, 250, 'figure-3'],
  ['Rôdeur', 'adversary', 3, 800, 250, 'figure-4'],
];

/** Crée les acteurs, la scène et les jetons, et active la scène. `playerName` est propriétaire d'Aria. */
export async function showcase({ playerName, name = 'Jour', darkness = 0, actors }) {
  const player = game.users.getName(playerName);
  const { OWNER } = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  const created = !actors;
  actors ??= await Actor.create(
    FIGURES.map(([figure, type, value, , , image]) => ({
      name: figure,
      type,
      img: `${PATH}/${image}.svg`,
      ownership: figure === 'Aria' ? { default: 0, [player.id]: OWNER } : { default: 0 },
      system: { resources: { inv: { value, max: { override: 3, useOverride: true } } } },
    })),
  );
  if (created) await actors[2].toggleStatusEffect('empowered', { active: true });
  if (!player.character) await player.update({ character: actors[0].id });
  const scene = await Scene.create({
    name,
    navigation: true,
    width: 1000,
    height: 600,
    padding: 0,
    grid: { size: 100, distance: 5, units: 'ft', alpha: 0.15 },
    tokenVision: false,
    fog: { mode: 0 },
    initial: { x: 500, y: 300, scale: 1 },
    environment: { darknessLevel: darkness, globalLight: { enabled: darkness === 0 } },
  });
  // Le fond est à la scène en 13, à son niveau en 14.
  const level = scene.levels?.contents[0];
  await (level ?? scene).update({ 'background.src': `${PATH}/map.svg` });
  await scene.createEmbeddedDocuments(
    'Token',
    actors.map((actor, index) => {
      const [, , , x, y, image] = FIGURES[index];
      return {
        name: actor.name,
        actorId: actor.id,
        actorLink: true,
        x,
        y,
        texture: { src: `${PATH}/${image}.svg` },
      };
    }),
  );
  await scene.activate();
  return { scene, actors };
}
