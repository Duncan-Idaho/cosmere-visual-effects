/** Côté du halo, en côtés du jeton. */
export const HALO_SPREAD = 1.5;

export interface HaloToken {
  /** Taille du jeton, en pixels de la scène. */
  width: number;
  height: number;
  /** Échelle de l'image dans la case (négative : image retournée). */
  scaleX: number;
  scaleY: number;
  hidden: boolean;
  /** Le jeton n'est perçu que par un mode de détection : son image n'est pas montrée. */
  detected: boolean;
  /** Opacité réglée, de 0 à 1. */
  intensity: number;
}

export interface HaloShape {
  /** Centre et taille, dans le repère du jeton. */
  x: number;
  y: number;
  width: number;
  height: number;
  alpha: number;
  visible: boolean;
}

export function haloShape(token: HaloToken): HaloShape {
  const spread = (scale: number) => Math.max(1, Math.abs(scale)) * HALO_SPREAD;
  return {
    x: token.width / 2,
    y: token.height / 2,
    width: token.width * spread(token.scaleX),
    height: token.height * spread(token.scaleY),
    alpha: token.intensity * (token.hidden ? 0.5 : 1),
    visible: !token.detected,
  };
}
