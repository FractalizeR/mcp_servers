import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { resolveConfig } from 'vitest/node';
import type { ViteUserConfig as UserConfig } from 'vitest/config';
import { sharedConfig } from '../vitest.shared.js';

const common = [
  'build',
  'typecheck',
  'typecheck:tests',
  'test:coverage',
  'depcruise',
  'validate:docs',
];
const server = ['test:smoke', 'test:smoke:server', 'test:raw-wire', 'validate:tools'];
const modes = [
  ['lint', 'cpd'],
  ['lint:quiet', 'cpd:quiet'],
];
const minimum = { lines: 80, functions: 80, branches: 75, statements: 80 };
const wiki = 'packages/servers/yandex-wiki';

interface Pipeline {
  workspaces: string[];
  tasks: Record<string, object>;
  selected: string[];
  quiet: boolean;
}

interface Workspace {
  path: string;
  scripts: Record<string, string>;
  hasScripts: boolean;
  hasMatrix: boolean;
  hasGenerator: boolean;
  config: UserConfig;
  allowedExcludes?: ReadonlySet<string>;
}

function requireCheck(ok: boolean, path: string, message: string): void {
  if (!ok) throw new Error(`${path}: ${message}`);
}

function checkCoverage({ config, path, scripts, allowedExcludes }: Workspace): void {
  const coverage = config.test?.coverage;
  const task = 'test:coverage';
  requireCheck(
    scripts[task] === 'vitest run --coverage',
    path,
    `${task}: нужен vitest run --coverage`
  );
  requireCheck(coverage?.provider === 'v8', path, `${task}: нужен V8`);
  for (const [key, limit] of Object.entries(minimum)) {
    const value = coverage?.thresholds?.[key as keyof typeof minimum];
    requireCheck(
      typeof value === 'number' && value >= limit && value <= 100,
      path,
      `${task}: ${key} ≥ ${limit}%`
    );
  }
  requireCheck(
    coverage?.include?.length === 1 && coverage.include[0] === 'src/**/*.ts',
    path,
    `${task}: include src/**/*.ts`
  );
  for (const pattern of coverage?.exclude ?? []) {
    requireCheck(
      allowedExcludes?.has(pattern) === true,
      path,
      `${task}: лишний exclude ${pattern}`
    );
  }
}

function needsMatrix({ path, hasMatrix, hasGenerator, scripts }: Workspace): boolean {
  return (
    path.startsWith('packages/servers/') &&
    (path !== wiki || hasMatrix || hasGenerator || 'coverage:check' in scripts)
  );
}

export function checkWorkspace(pkg: Workspace, pipeline: Pipeline): void {
  const { path, scripts } = pkg;
  const isServer = path.startsWith('packages/servers/');
  const pattern = `${path.slice(0, path.lastIndexOf('/'))}/*`;
  requireCheck(
    pipeline.workspaces.includes(pattern) && !pipeline.workspaces.some((w) => w.startsWith('!')),
    path,
    `проверь workspaces: ${pattern}`
  );
  const required = [...common, ...modes.flat()];
  if (isServer || pkg.hasScripts) required.push('typecheck:scripts');
  if (isServer) required.push(...server);
  const matrix = needsMatrix(pkg);
  if (matrix) required.push('coverage:check');
  const skipped = pipeline.quiet ? modes[0] : modes[1];
  for (const task of required) {
    requireCheck(Boolean(scripts[task]?.trim()), path, `${task}: отсутствует команда`);
    requireCheck(Object.hasOwn(pipeline.tasks, task), path, `${task}: нет в turbo.json`);
    requireCheck(
      Boolean(skipped?.includes(task)) || pipeline.selected.includes(task),
      path,
      `${task}: нет в validate.sh`
    );
  }
  checkCoverage(pkg);
  if (matrix) {
    requireCheck(
      pkg.hasMatrix &&
        pkg.hasGenerator &&
        scripts['coverage:check'] === 'tsx scripts/build-coverage-matrix.ts --check',
      path,
      'coverage:check: нужны матрица и генератор с --check'
    );
  }
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

export async function checkAll(args: string[]): Promise<void> {
  // Vitest добавляет собственные исключения к указанным в конфигурации.
  const defaults = await resolveConfig({
    config: false,
    include: sharedConfig.test?.include ?? [],
    coverage: { ...sharedConfig.test?.coverage, enabled: true },
  });
  const allowedExcludes = new Set(defaults.test.coverage.exclude);
  const { workspaces } = readJson<Pick<Pipeline, 'workspaces'>>('package.json');
  const { tasks } = readJson<Pick<Pipeline, 'tasks'>>('turbo.json');
  const normal = (args[0] ?? '').split(/\s+/);
  const quiet = (args[1] ?? '').split(/\s+/);
  for (const group of ['packages/framework', 'packages/servers']) {
    for (const dir of readdirSync(group, { withFileTypes: true })) {
      if (!dir.isDirectory() || dir.name === 'node_modules') continue;
      const path = `${group}/${dir.name}`;
      if (!existsSync(join(path, 'package.json')) && !existsSync(join(path, 'src'))) continue;
      const { scripts } = readJson<Pick<Workspace, 'scripts'>>(join(path, 'package.json'));
      const config = await resolveConfig({
        root: resolve(path),
        coverage: { enabled: true },
      });
      const pkg = {
        path,
        scripts,
        config: { test: config.test },
        allowedExcludes,
        hasScripts: existsSync(join(path, 'scripts')),
        hasMatrix: existsSync(join(path, 'tests/COVERAGE_MATRIX.md')),
        hasGenerator: existsSync(join(path, 'scripts/build-coverage-matrix.ts')),
      };
      checkWorkspace(pkg, { workspaces, tasks, quiet: false, selected: normal });
      checkWorkspace(pkg, { workspaces, tasks, quiet: true, selected: quiet });
    }
  }
}
