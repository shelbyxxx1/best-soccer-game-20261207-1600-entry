import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

for (const protectedDirectory of [root, join(root, 'game'), join(root, 'screenshots'), join(root, 'vendor')]) {
  const relation = relative(protectedDirectory, output);
  if (relation === '' || (protectedDirectory !== root && !relation.startsWith('..') && !isAbsolute(relation))) {
    throw new Error('The output directory must not overwrite entry sources.');
  }
}
const expectedDossier = buildDossier(root, caps);
mkdirSync(output, { recursive: true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(root, directory), join(output, directory), { recursive: true, force: true });
}
const dossier = buildDossier(output, caps);
if (!Buffer.from(dossier).equals(Buffer.from(expectedDossier))) {
  throw new Error('Output contains stale game or screenshot files; use an empty output destination.');
}
writeFileSync(join(output, 'dossier.json'), dossier);
console.log('SENJA CUP: playable game, four match moments, and canonical dossier ready.');
