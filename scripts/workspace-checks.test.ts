import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkWorkspace } from './workspace-checks.js';

test('кеш обоих режимов lint учитывает тесты, типы и сборки зависимостей', () => {
  const { tasks } = JSON.parse(readFileSync('turbo.json', 'utf8')) as {
    tasks: Record<string, { inputs: string[]; dependsOn: string[] }>;
  };
  for (const mode of ['lint', 'lint:quiet']) {
    assert.ok(tasks[mode]?.inputs.includes('tests/**/*.ts'));
    assert.ok(tasks[mode]?.inputs.includes('tsconfig*.json'));
    assert.ok(tasks[mode]?.dependsOn.includes('^build'));
  }
});

test('кеш проверки документации пакетов учитывает общий валидатор', () => {
  const { tasks } = JSON.parse(readFileSync('turbo.json', 'utf8')) as {
    tasks: Record<string, { cache?: boolean; inputs?: string[] }>;
  };
  const docs = tasks['validate:docs'];
  assert.ok(docs);
  if (docs.cache !== false) {
    assert.ok(docs.inputs?.includes('$TURBO_ROOT$/scripts/validate-docs-size.ts'));
  }
});

function fixture(): Parameters<typeof checkWorkspace> {
  const selected =
    'build typecheck typecheck:tests typecheck:scripts test:coverage depcruise validate:docs test:smoke test:smoke:server test:raw-wire validate:tools coverage:check lint:quiet cpd:quiet'.split(
      ' '
    );
  const scripts: Record<string, string> = Object.fromEntries(
    [...selected, 'lint', 'cpd'].map((key) => [key, key])
  );
  scripts['test:coverage'] = 'vitest run --coverage';
  scripts['coverage:check'] = 'tsx scripts/build-coverage-matrix.ts --check';
  return [
    {
      path: 'packages/servers/third',
      scripts,
      hasScripts: true,
      hasMatrix: true,
      hasGenerator: true,
      config: {
        test: {
          coverage: {
            provider: 'v8',
            include: ['src/**/*.ts'],
            thresholds: { lines: 80, branches: 75, statements: 80, functions: 80 },
          },
        },
      },
    },
    {
      workspaces: ['packages/servers/*'],
      tasks: Object.fromEntries(Object.keys(scripts).map((key) => [key, {}])),
      selected,
      quiet: true,
    },
  ];
}

test('новый сервер: проверяем команды и фактический выбор Turbo', () => {
  const [pkg, pipeline] = fixture();
  checkWorkspace(pkg, pipeline);
  assert.throws(() => checkWorkspace(pkg, { ...pipeline, workspaces: [] }), /third: .*workspaces/);
  assert.throws(() => checkWorkspace(pkg, { ...pipeline, tasks: {} }), /build: .*turbo/);
  assert.throws(
    () => checkWorkspace(pkg, { ...pipeline, selected: pipeline.selected.slice(0, -1) }),
    /cpd:quiet/
  );
  assert.throws(() => checkWorkspace(pkg, { ...pipeline, quiet: false }), /lint:/);
  pkg.scripts['test:raw-wire'] = ' ';
  assert.throws(() => checkWorkspace(pkg, pipeline), /test:raw-wire/);
});

test('исключение ограничено Wiki без матрицы', () => {
  const [pkg, pipeline] = fixture();
  delete pkg.scripts['coverage:check'];
  pkg.hasMatrix = false;
  pkg.hasGenerator = false;
  assert.throws(() => checkWorkspace(pkg, pipeline), /coverage:check/);
  pkg.path = 'packages/servers/yandex-wiki';
  checkWorkspace(pkg, pipeline);
  pkg.hasMatrix = true;
  assert.throws(() => checkWorkspace(pkg, pipeline), /coverage:check/);
});

test('успешная заглушка или ослабленная проверка покрытия запрещены', () => {
  const [pkg, pipeline] = fixture();
  const coverage = pkg.config.test?.coverage;
  assert.ok(coverage);
  assert.throws(
    () =>
      checkWorkspace(
        { ...pkg, config: { test: { coverage: { ...coverage, exclude: ['src/tools/**'] } } } },
        pipeline
      ),
    /exclude/
  );
  assert.throws(
    () =>
      checkWorkspace(
        { ...pkg, config: { test: { coverage: { ...coverage, include: [] } } } },
        pipeline
      ),
    /include/
  );
  for (const thresholds of [{}, { lines: 79 }]) {
    assert.throws(
      () =>
        checkWorkspace(
          { ...pkg, config: { test: { coverage: { provider: 'v8', thresholds } } } },
          pipeline
        ),
      /lines/
    );
  }
  for (const [key, value] of Object.entries({
    'test:coverage': 'vitest run',
    'coverage:check': 'true',
  })) {
    assert.throws(
      () => checkWorkspace({ ...pkg, scripts: { ...pkg.scripts, [key]: value } }, pipeline),
      new RegExp(key)
    );
  }
});
