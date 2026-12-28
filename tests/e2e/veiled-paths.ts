// La release de Cosmere Veiled Paths que le banc lie, téléchargée avant la réservation : version et somme fixées, dans un
// dossier ignoré de git. Elle n'est activée que par les essais du voile.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const VEILED_PATHS = 'cosmere-veiled-paths';
const VERSION = '0.1.6';
const SHA256 = 'cbde59efdc3489a7fba4b891c1c22c2a9f4abed0e3712033e6e35ca54644caee';
export const VEILED_PATHS_DIR = join('.cache', VEILED_PATHS, VERSION);

export async function fetchVeiledPaths(): Promise<void> {
  if (existsSync(join(VEILED_PATHS_DIR, 'module.json'))) return;
  const url = `https://github.com/Duncan-Idaho/${VEILED_PATHS}/releases/download/v${VERSION}/module.zip`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} : ${response.status}`);
  const zip = Buffer.from(await response.arrayBuffer());
  const sum = createHash('sha256').update(zip).digest('hex');
  if (sum !== SHA256) throw new Error(`somme de ${url} inattendue : ${sum}`);
  const archive = join('.cache', `${VEILED_PATHS}-${VERSION}.zip`);
  rmSync(VEILED_PATHS_DIR, { recursive: true, force: true });
  mkdirSync(VEILED_PATHS_DIR, { recursive: true });
  writeFileSync(archive, zip);
  // Le `tar` de Windows lit les zip ; celui de Git Bash, trouvé avant lui dans le PATH, non.
  if (process.platform === 'win32') {
    const tar = join(process.env.SystemRoot!, 'System32', 'tar.exe');
    execFileSync(tar, ['-xf', archive, '-C', VEILED_PATHS_DIR]);
  } else execFileSync('unzip', ['-q', archive, '-d', VEILED_PATHS_DIR]);
}
