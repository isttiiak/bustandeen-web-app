// Builds dist/ (ESM, CommonJS and types) for the native app's sync. The website does not use dist/: it reads
// src/ through an alias (frontend/coreAlias.ts).
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const run = (...args) =>
  execFileSync(
    process.execPath,
    [tsc, '-p', 'tsconfig.json', '--noEmit', 'false', '--rootDir', 'src', ...args],
    {
      cwd: root,
      stdio: 'inherit',
    }
  );

rmSync(join(root, 'dist'), { recursive: true, force: true });
run('--outDir', 'dist/esm', '--declaration');
run('--outDir', 'dist/cjs', '--module', 'CommonJS');
// The package is ESM by default: this tells Node that dist/cjs is not.
writeFileSync(join(root, 'dist', 'cjs', 'package.json'), '{ "type": "commonjs" }\n');
