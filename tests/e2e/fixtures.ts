// Fixtures du kit (kit/fixtures.mjs) : une session MJ et une session joueur par worker, avec le canevas, et la remise à
// zéro par l'API après chaque essai (bench-module/). S'y ajoute le contrôle des erreurs de console.
import { expect } from '@playwright/test';
import { creerFixtures, type SessionBanc } from './kit/fixtures.mjs';
import { BENCH, MODULE_ID, WORLD } from './world';

interface Fixtures {
  gm: SessionBanc;
  /** L'utilisateur joueur, propriétaire du personnage. */
  player: SessionBanc;
  /** L'autre joueur, qui n'est propriétaire d'aucun personnage préparé. */
  witness: SessionBanc;
  checkErrors: void;
}

/** Sessions ouvertes dans ce worker, et nombre d'erreurs déjà contrôlées. */
const checked = new Map<SessionBanc, number>();

async function open(session: SessionBanc): Promise<void> {
  if (!checked.has(session)) checked.set(session, 0);
  await session.page.waitForFunction(() => canvas.ready === true);
}

const kit = creerFixtures({
  mj: WORLD.gm,
  joueur: WORLD.player,
  canvas: true,
  moduleEssai: BENCH,
  // Les messages viennent du système : ils ne portent pas la marque du kit.
  toutSupprimer: ['combats', 'messages'],
});

export const test = kit.extend<Fixtures>({
  gm: async ({ mj }, use) => {
    await open(mj);
    await use(mj);
  },
  // Le joueur se connecte après le MJ (`gm` demandé pour l'ordre).
  player: async ({ gm, joueur }, use) => {
    void gm;
    await open(joueur);
    await use(joueur);
  },
  witness: async ({ gm, ouvrirSession }, use) => {
    void gm;
    const session = await ouvrirSession(WORLD.witness);
    await open(session);
    await use(session);
  },
  // Après chaque essai, dans chaque session ouverte : aucune erreur de console ne vient de notre module.
  checkErrors: [
    // eslint-disable-next-line no-empty-pattern -- Playwright exige un motif d'objet
    async ({}, use) => {
      await use();
      for (const [session, seen] of checked) {
        const errors = session.erreurs.slice(seen).filter((error) => error.includes(MODULE_ID));
        checked.set(session, session.erreurs.length);
        expect.soft(errors, `erreurs du module (${session.utilisateur})`).toEqual([]);
      }
    },
    { auto: true },
  ],
});

export { expect };
