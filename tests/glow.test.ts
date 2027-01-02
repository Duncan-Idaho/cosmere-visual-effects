import { describe, expect, it } from 'vitest';
import { glowIntensity, shouldGlow } from '../src/glow';

const both = { characters: true, adversaries: true };

describe('quand luire', () => {
  it('luit tant que l’investiture est au-dessus de 0', () => {
    expect(shouldGlow({ type: 'character', investiture: 1 }, both)).toBe(true);
    expect(shouldGlow({ type: 'character', investiture: 7 }, both)).toBe(true);
    expect(shouldGlow({ type: 'character', investiture: 0 }, both)).toBe(false);
  });

  it('suit le réglage de son type, et lui seul', () => {
    const character = { type: 'character', investiture: 2 };
    const adversary = { type: 'adversary', investiture: 2 };
    const onlyCharacters = { characters: true, adversaries: false };
    const onlyAdversaries = { characters: false, adversaries: true };
    expect(shouldGlow(character, onlyCharacters)).toBe(true);
    expect(shouldGlow(adversary, onlyCharacters)).toBe(false);
    expect(shouldGlow(character, onlyAdversaries)).toBe(false);
    expect(shouldGlow(adversary, onlyAdversaries)).toBe(true);
  });

  it('ne luit sur aucun jeton pour un joueur voilé', () => {
    for (const type of ['character', 'adversary']) {
      expect(shouldGlow({ type, investiture: 2 }, both, true)).toBe(false);
    }
  });

  it('ne luit pas sans acteur, sans investiture ou pour un autre type d’acteur', () => {
    expect(shouldGlow(null, both)).toBe(false);
    expect(shouldGlow(undefined, both)).toBe(false);
    expect(shouldGlow({ type: 'character', investiture: undefined }, both)).toBe(false);
    expect(shouldGlow({ type: 'autre', investiture: 3 }, both)).toBe(false);
  });
});

describe('à quelle intensité', () => {
  const intensities = { invested: 10, empowered: 30 };

  it('prend le réglage de l’investiture, ou celui d’Empowered', () => {
    expect(glowIntensity(false, intensities)).toBeCloseTo(0.1);
    expect(glowIntensity(true, intensities)).toBeCloseTo(0.3);
  });
});
