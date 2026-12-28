const VEILED_PATHS = 'cosmere-veiled-paths';

type VeiledPaths = { active: boolean; api?: { isVeiledReader(): boolean } };

/**
 * L'utilisateur courant est-il un joueur voilé selon Cosmere Veiled Paths ? Sans ce module, non. Il ne se consulte qu'à
 * partir de `ready` : avant, on tient l'utilisateur pour voilé, pour qu'aucun halo ne paraisse le temps de le savoir.
 */
export function isVeiled(): boolean {
  const module = game.modules!.get(VEILED_PATHS) as unknown as VeiledPaths | undefined;
  if (!module?.active) return false;
  if (!game.ready) return true;
  return module.api?.isVeiledReader() ?? false;
}
