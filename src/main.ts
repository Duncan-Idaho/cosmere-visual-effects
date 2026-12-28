import { MODULE_ID } from './constants';
import { syncHalo, type GlowingToken } from './halo/draw';

/** Pour l'instant tout jeton luit : « quand luire » et les réglages sont l'affaire de l'issue #4. */
const update = (token: unknown) => syncHalo(token as GlowingToken, true);

Hooks.once('init', () => {
  console.log(`${MODULE_ID} | init`);
  Hooks.on('drawToken', update);
  Hooks.on('refreshToken', update);
});
