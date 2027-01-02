/** Les deux réglages du monde. */
export interface GlowSettings {
  characters: boolean;
  adversaries: boolean;
}

/** Ce que la décision lit d'un acteur. */
export interface GlowActor {
  type: string | undefined;
  /** Investiture préparée par le système (déjà bornée à son maximum). */
  investiture: number | undefined;
}

/** Ce jeton doit-il luire pour cet utilisateur ? Un joueur voilé ne voit aucun halo, même celui d'un voisin. */
export function shouldGlow(
  actor: GlowActor | null | undefined,
  settings: GlowSettings,
  veiled = false,
): boolean {
  if (veiled || !actor || !((actor.investiture ?? 0) > 0)) return false;
  if (actor.type === 'character') return settings.characters;
  if (actor.type === 'adversary') return settings.adversaries;
  return false;
}

/** Les intensités réglables, en pourcentage de l'opacité du halo. */
export interface GlowIntensities {
  invested: number;
  empowered: number;
}

/** Opacité du halo d'un jeton qui luit, de 0 à 1 ; `empowered` : son acteur est dans cet état. */
export function glowIntensity(empowered: boolean, intensities: GlowIntensities): number {
  return (empowered ? intensities.empowered : intensities.invested) / 100;
}
