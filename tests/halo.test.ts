import { describe, expect, it } from 'vitest';
import { HALO_SPREAD, haloShape } from '../src/halo/shape';

const token = {
  width: 100,
  height: 100,
  scaleX: 1,
  scaleY: 1,
  hidden: false,
  detected: false,
  intensity: 1,
};

describe('forme du halo', () => {
  it('est centré sur le jeton et le déborde', () => {
    expect(haloShape(token)).toEqual({
      x: 50,
      y: 50,
      width: 100 * HALO_SPREAD,
      height: 100 * HALO_SPREAD,
      alpha: 1,
      visible: true,
    });
    expect(HALO_SPREAD).toBeGreaterThan(1);
  });

  it('suit la taille du jeton, même non carré', () => {
    const shape = haloShape({ ...token, width: 200, height: 300 });
    expect(shape).toMatchObject({ x: 100, y: 150 });
    expect(shape.width).toBe(200 * HALO_SPREAD);
    expect(shape.height).toBe(300 * HALO_SPREAD);
  });

  it('grandit avec une image agrandie (ou retournée), sans rétrécir sous la case', () => {
    expect(haloShape({ ...token, scaleX: -1.5, scaleY: 1.5 }).width).toBe(150 * HALO_SPREAD);
    expect(haloShape({ ...token, scaleX: 0.5, scaleY: 0.5 }).width).toBe(100 * HALO_SPREAD);
  });

  it('a l’opacité de son intensité, moitié moins sur un jeton caché', () => {
    expect(haloShape({ ...token, intensity: 0.3 }).alpha).toBeCloseTo(0.3);
    expect(haloShape({ ...token, intensity: 0.3, hidden: true }).alpha).toBeCloseTo(0.15);
  });

  it('s’estompe sur un jeton caché', () => {
    expect(haloShape({ ...token, hidden: true }).alpha).toBe(0.5);
  });

  it('disparaît quand le jeton n’est que détecté (image non montrée)', () => {
    expect(haloShape({ ...token, detected: true }).visible).toBe(false);
  });
});
