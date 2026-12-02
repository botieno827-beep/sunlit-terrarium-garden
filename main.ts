import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const DOSSIER_JSON_MAX_BYTES = 1_572_864;

/**
 * Copy a directory tree creating fresh 0644 files and 0755 directories
 * because /bot in the sandbox is mounted read-only (0444/0555).
 */
function copyTreeWritable(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true, mode: 0o755 });
  chmodSync(dstDir, 0o755);
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeWritable(srcPath, dstPath);
    } else if (statSync(srcPath).isFile()) {
      writeFileSync(dstPath, readFileSync(srcPath), { mode: 0o644 });
      chmodSync(dstPath, 0o644);
    }
  }
}

/**
 * Verify gate requirements for index.html and screenshots before writing dossier.json.
 */
function validateOutputTree(outDir: string): void {
  const indexPath = join(outDir, 'game', 'index.html');
  if (!existsSync(indexPath)) {
    throw new Error('Missing game/index.html');
  }
  const indexSize = statSync(indexPath).size;
  if (indexSize > INDEX_HTML_MAX_BYTES) {
    throw new Error(`game/index.html exceeds ${INDEX_HTML_MAX_BYTES} bytes (${indexSize})`);
  }

  const shotsDir = join(outDir, 'screenshots');
  const shotFiles = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`Expected 3..4 screenshots, found ${shotFiles.length}`);
  }
  for (const name of shotFiles) {
    const size = statSync(join(shotsDir, name)).size;
    if (size <= 0 || size > DOSSIER_MAX_BYTES) {
      throw new Error(`Screenshot ${name} size ${size} violates cap (1..${DOSSIER_MAX_BYTES})`);
    }
  }
}

mkdirSync(out, { recursive: true, mode: 0o755 });
copyTreeWritable(join(here, 'game'), join(out, 'game'));
copyTreeWritable(join(here, 'screenshots'), join(out, 'screenshots'));
validateOutputTree(out);

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossier = buildDossier(out, caps);
if (Buffer.byteLength(dossier, 'utf8') > DOSSIER_JSON_MAX_BYTES) {
  throw new Error('dossier.json exceeds 1.5 MiB cap');
}
const dossierPath = join(out, 'dossier.json');
writeFileSync(dossierPath, dossier, { mode: 0o644 });
chmodSync(dossierPath, 0o644);
