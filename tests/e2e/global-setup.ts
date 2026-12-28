// Banc par le service de bancs du poste : réserve une place, lie nos dossiers dans l'instance, active les modules et
// prépare le monde ; la fonction rendue libère la place, même en échec. Sans service : « banc en jeu non disponible ».
import { miseEnPlace } from './kit/mise-en-place.mjs';
import { seedWorld } from './seed';
import { fetchVeiledPaths, VEILED_PATHS_DIR } from './veiled-paths';
import { BENCH, MODULE_ID, WORLD } from './world';

export default async function globalSetup(): Promise<() => Promise<void>> {
  await fetchVeiledPaths();
  return miseEnPlace({
    module: MODULE_ID,
    // `E2E_GENERATION=14` : la même suite sur Foundry 14, avec le système Cosmere porté que sert le service.
    generation: process.env.E2E_GENERATION ?? '13',
    // dist/ : le module construit (`npm run build`, fait par `npm run test:e2e`). Veiled Paths est lié sans être activé :
    // les essais du voile s'en chargent, les autres tournent sans lui.
    liens: ['dist', 'tests/e2e/bench-module', VEILED_PATHS_DIR],
    modules: [BENCH],
    mj: WORLD.gm,
    joueurs: [WORLD.player, WORLD.witness],
    preparer: seedWorld,
  })();
}
