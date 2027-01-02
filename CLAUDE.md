# Cosmere Visual Effects

Module Foundry VTT `cosmere-visual-effects` : ce que les pouvoirs d'un personnage donnent à voir sur son jeton. Le suivi
du travail est dans les issues GitHub.

@.claude/contract.md

## Décisions de l'humain (2026-12-27)

- Premier jalon : la **lueur** seule. Les signes visibles des états viennent dans un second jalon.
- La lueur est un **halo dessiné** autour du jeton, visible de jour comme de nuit : elle n'éclaire rien et ne change pas
  la vision.
- **Deux réglages** : un pour les personnages joueurs, un pour les adversaires.

## Principe

- Un jeton luit tant que l'investiture de son acteur est au-dessus de 0.
- Deux intensités réglables (opacité du halo) : avec de l'investiture (10 %) et avec l'état `empowered` (30 %), qui ne
  fait pas luire sans investiture.
- Réglages du monde : personnages joueurs activé, adversaires désactivé au départ. L'investiture d'un adversaire est
  souvent pleine d'office : sa lueur dirait aux joueurs qu'il a des pouvoirs.
- **Affichage seulement** : chaque client dessine ce que son utilisateur doit voir. Rien n'est écrit dans un acteur, un
  jeton ou une scène ; module coupé, il ne reste rien.
- **Aucun indice pour un joueur voilé** : il ne voit de halo sur aucun jeton, même celui d'un voisin.
- Aucune règle ici, et aucun module requis : Veiled Paths est facultatif (`game.modules.get(id)?.active`).

## Versions visées

| Dépendance | Version | Source |
| --- | --- | --- |
| Foundry VTT | 13.351 et 14.371 | code non public : pas de lien |
| Système `cosmere-rpg` | 3.2.2 (minimum déclaré 3.0.0) | `the-metalworks/cosmere-rpg`, tag `release-3.2.2` |
| Cosmere Veiled Paths (facultatif) | dernière release | `Duncan-Idaho/cosmere-veiled-paths` |

Lire le code d'une dépendance à son tag (clone en lecture seule hors du dépôt), jamais sa branche principale. Ces
versions sont tenues à jour par des issues de ce dépôt quand elles changent.

## Ce qu'il faut savoir

Lu dans le code, rien d'essayé.

- **Investiture** : ressource `inv` de l'acteur, `system.resources.inv` (`src/system/data/actor/common.ts`). Type de
  l'acteur : `isCharacter()` et `isAdversary()` (`src/system/documents/actor.ts`).
- **Jeton** : `Token` est un conteneur PIXI ; son image (`mesh`) n'y est pas, elle est dans `canvas.primary`
  (`client/canvas/placeables/token.mjs`, `_draw`). Le marqueur de tour, lui, est un enfant du jeton placé en premier.
  Vu à l'écran en 13 et 14 : un enfant placé avant `voidMesh` passe derrière l'image (ce maillage efface de l'interface
  ce qu'elle couvre) et échappe à l'éclairage de la scène ; dans `canvas.primary`, il s'assombrit avec la scène. En 14,
  le marqueur de tour a un `zIndex` de -∞ (`src/halo/draw.ts`).
- **Halo et bague dynamique** : un jeton peut avoir une bague (`hasDynamicRing`) dont les couleurs servent déjà au système
  de Foundry ; ne pas la détourner.
- **Voile** : `game.modules.get('cosmere-veiled-paths')?.api.isVeiledReader()` dit si l'utilisateur courant est un joueur
  voilé ; à appeler à partir de `ready`. La réponse change quand un voile bouge : redessiner sur `updateActor` quand le
  changement touche `flags.cosmere-veiled-paths` (README de ce module).
- **Veiled Paths au banc** : sa release (version et somme dans `tests/e2e/veiled-paths.ts`) est liée dans l'instance sans
  être activée ; seuls les essais du voile l'activent, puis le coupent.
- Foundry 13 est la version de travail : pas d'AppV1 nouvelle, pas de jQuery, éléments DOM natifs.

## Contenu sous licence

Ce dépôt est public et MIT : ni texte, ni image, ni capture des livres ou des modules payants. Le halo est dessiné par le
code. Les bancs se servent de personnages fictifs.

## Connaissances nouvelles

Ce qui servirait au-delà de ce module (Foundry, système, modules tiers) se fait savoir aussitôt par l'outil `remonter`
du gouverneur (skill `remontee`) : un sujet par appel, compréhensible seul.

## Développement

```
npm ci
npm run build      # le module, dans dist/
npm run typecheck
npm run lint       # npm run format pour corriger
npm test
npm run test:e2e   # banc en jeu (service de bancs du poste) ; E2E_GENERATION=14 pour Foundry 14
```

- Vite, une entrée (`src/main.ts`) ; `dist/` est le dossier du module.
- Tests Vitest dans `tests/**/*.test.ts` ; `tests/build.test.ts` construit le module et le charge avec une doublure.
- Textes dans `lang/en.json` et `lang/fr.json`, mêmes clés, sous `CVE`.
- « Ce jeton doit-il luire pour cet utilisateur ? » est une fonction pure, testée sans Foundry ; le dessin est à part.
- Captures du README (`docs/img/`) : `tests/e2e/readme.spec.ts`, avec les seules images dessinées pour ce dépôt
  (`tests/e2e/bench-module/`), à recopier à la main depuis `test-results/readme/`.
- Recette : `npm run build`, puis `node tests/e2e/recette.mjs tests/e2e/recette.json` (kit, `BANCS.md`, « Recette »).
- Banc : `tests/e2e/`, kit copié tel quel (`tests/e2e/kit/BANCS.md`), module de banc `cve-banc`.
- Un essai en jeu fait le geste réel (souris, dialogues), en MJ **et** en joueur, avec une capture du jeton.
