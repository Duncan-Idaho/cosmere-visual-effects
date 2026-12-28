import { HALO_SPREAD, haloShape } from './shape';

/** Ce que le dessin lit d'un jeton de Foundry. */
export interface GlowingToken extends PIXI.Container {
  w: number;
  h: number;
  document: { hidden: boolean; texture: { scaleX: number; scaleY: number } };
  detectionFilter?: unknown;
}

/** Tout au fond du jeton : le marqueur de tour y est aussi (à -∞ en 14), et le halo passe encore dessous. */
const Z_INDEX = -Infinity;
const TEXTURE_SIZE = 256;
/** Rayon de l'image dans le dégradé : un jeton rond s'arrête là. */
const EDGE = 1 / HALO_SPREAD;
/** Liseré clair juste hors de l'image, puis bleu soutenu : lisible sur une carte claire comme sur une sombre. */
const STOPS: [number, string][] = [
  [0, 'rgba(0, 120, 235, 0)'],
  [EDGE * 0.7, 'rgba(0, 120, 235, 0.15)'],
  [EDGE, 'rgba(40, 190, 255, 0.8)'],
  [EDGE + 0.04, 'rgba(215, 250, 255, 1)'],
  [EDGE + 0.1, 'rgba(40, 190, 255, 0.95)'],
  [EDGE + 0.19, 'rgba(0, 120, 235, 0.6)'],
  [1, 'rgba(0, 110, 230, 0)'],
];

const halos = new WeakMap<GlowingToken, PIXI.Sprite>();
let texture: PIXI.Texture | undefined;

/** Une seule texture pour tous les jetons : leurs halos se dessinent en un lot. */
function haloTexture(): PIXI.Texture {
  if (texture) return texture;
  const element = document.createElement('canvas');
  element.width = element.height = TEXTURE_SIZE;
  const context = element.getContext('2d')!;
  const center = TEXTURE_SIZE / 2;
  const gradient = context.createRadialGradient(center, center, 0, center, center, center);
  for (const [offset, color] of STOPS) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  return (texture = PIXI.Texture.from(element));
}

/**
 * Met le halo d'un jeton à jour, ou le retire. Il est enfant du jeton : il le suit et disparaît avec lui, hors de
 * l'éclairage de la scène. Placé avant `voidMesh`, qui efface de l'interface ce que couvre l'image du jeton, il passe
 * derrière elle et sa bague.
 */
export function syncHalo(token: GlowingToken, glows: boolean): void {
  let halo = halos.get(token);
  // Foundry détruit les enfants du jeton quand il le redessine.
  if (halo?.destroyed) halo = undefined;
  if (!glows) {
    halo?.destroy();
    halos.delete(token);
    return;
  }
  if (!halo) {
    halo = new PIXI.Sprite(haloTexture());
    halo.name = 'cve-halo';
    halo.anchor.set(0.5);
    halo.eventMode = 'none';
    halo.zIndex = Z_INDEX;
    halos.set(token, halo);
  }
  // À zIndex égal, l'ordre des enfants décide : un marqueur ajouté depuis repasse devant.
  if (halo.parent !== token || token.getChildIndex(halo) !== 0) token.addChildAt(halo, 0);

  const { scaleX, scaleY } = token.document.texture;
  const shape = haloShape({
    width: token.w,
    height: token.h,
    scaleX,
    scaleY,
    hidden: token.document.hidden,
    detected: !!token.detectionFilter,
  });
  halo.position.set(shape.x, shape.y);
  halo.width = shape.width;
  halo.height = shape.height;
  halo.alpha = shape.alpha;
  halo.visible = shape.visible;
}
