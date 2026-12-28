import { MODULE_ID } from './constants';
import type { GlowSettings } from './glow';

declare module '@league-of-foundry-developers/foundry-vtt-types/configuration' {
  interface SettingConfig {
    'cosmere-visual-effects.glowCharacters': boolean;
    'cosmere-visual-effects.glowAdversaries': boolean;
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
}

export const glowSettings = (): GlowSettings => ({
  characters: game.settings!.get(MODULE_ID, 'glowCharacters'),
  adversaries: game.settings!.get(MODULE_ID, 'glowAdversaries'),
});
