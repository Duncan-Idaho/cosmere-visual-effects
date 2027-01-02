import { MODULE_ID } from './constants';
import type { GlowIntensities, GlowSettings } from './glow';

declare module '@league-of-foundry-developers/foundry-vtt-types/configuration' {
  interface SettingConfig {
    'cosmere-visual-effects.glowCharacters': boolean;
    'cosmere-visual-effects.glowAdversaries': boolean;
    'cosmere-visual-effects.intensityInvested': number;
    'cosmere-visual-effects.intensityEmpowered': number;
  }
}

export function registerSettings(onChange: () => void): void {
  const register = (key: 'glowCharacters' | 'glowAdversaries', name: string, initial: boolean) =>
    game.settings!.register(MODULE_ID, key, {
      name: `CVE.Settings.${name}.Name`,
      hint: `CVE.Settings.${name}.Hint`,
      scope: 'world',
      config: true,
      type: Boolean,
      default: initial,
      onChange,
    });
  register('glowCharacters', 'GlowCharacters', true);
  register('glowAdversaries', 'GlowAdversaries', false);

  const intensity = (
    key: 'intensityInvested' | 'intensityEmpowered',
    name: string,
    initial: number,
  ) =>
    game.settings!.register(MODULE_ID, key, {
      name: `CVE.Settings.${name}.Name`,
      hint: `CVE.Settings.${name}.Hint`,
      scope: 'world',
      config: true,
      type: Number,
      range: { min: 0, max: 100, step: 5 },
      default: initial,
      onChange,
    });
  intensity('intensityInvested', 'IntensityInvested', 10);
  intensity('intensityEmpowered', 'IntensityEmpowered', 30);
}

export const glowSettings = (): GlowSettings => ({
  characters: game.settings!.get(MODULE_ID, 'glowCharacters'),
  adversaries: game.settings!.get(MODULE_ID, 'glowAdversaries'),
});

export const glowIntensities = (): GlowIntensities => ({
  invested: game.settings!.get(MODULE_ID, 'intensityInvested'),
  empowered: game.settings!.get(MODULE_ID, 'intensityEmpowered'),
});
