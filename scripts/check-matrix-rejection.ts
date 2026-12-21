import { strictEqual, ok } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function checkCopy(cwd: string, copy: string, text: string, expected: 0 | 1): void {
  writeFileSync(copy, text);
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/build-coverage-matrix.ts', '--check', copy],
    { cwd, encoding: 'utf8', timeout: 60000 }
  );
  const reason = expected ? 'ожидался отказ на неполной матрице' : 'отказ на точной копии';
  strictEqual(result.status, expected, `${cwd}: ${reason}: ${result.stderr}`);
  if (expected) ok(result.stderr.includes(`coverage:check: ${copy}`), `${cwd}: ${result.stderr}`);
  ok(readFileSync(copy, 'utf8') === text, `${cwd}: --check изменил файл`);
}

// Один путь в обеих пробах: отказ читать внешнюю копию не должен выглядеть
// как обнаруженное расхождение.
function checkRejection(cwd: string): void {
  const matrix = readFileSync(join(cwd, 'tests/COVERAGE_MATRIX.md'), 'utf8');
  const rows = matrix.split('\n');
  const index = rows.findIndex((line) => /^\| `[a-z0-9_-]+` \|/.test(line));
  ok(index >= 0, `${cwd}: в матрице нет строк инструментов`);
  rows.splice(index, 1);
  const stale = rows.join('\n');
  const dir = mkdtempSync(join(tmpdir(), 'coverage-check-'));
  try {
    const copy = join(dir, 'COVERAGE_MATRIX.md');
    checkCopy(cwd, copy, matrix, 0);
    checkCopy(cwd, copy, stale, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

for (const name of readdirSync('packages/servers')) {
  const cwd = join('packages/servers', name);
  if (existsSync(join(cwd, 'tests/COVERAGE_MATRIX.md'))) checkRejection(cwd);
}
