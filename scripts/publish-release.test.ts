import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { publishRelease, type Delivery } from './publish-release.js';

const version = '1.2.3';
const sha = 'a'.repeat(40);

function archive(file: string): { file: string; integrity: string } {
  return { file, integrity: `sha512-${createHash('sha512').update(file).digest('base64')}` };
}

const base = { name: '@test/base', ...archive('base.tgz') };
const cli = { name: 'cli', ...archive('cli.tgz') };
const assets = [archive('a.mcpb'), archive('b.mcpb')];
const manifest = { version, sha, packages: [base, cli], assets };

function fixture(t: TestContext): {
  directory: string;
  run: (target?: 'npm' | 'mcpb') => Promise<void>;
  delivery: Delivery;
  npm: Map<string, string>;
  github: Map<string, Buffer>;
  writes: string[];
} {
  const directory = mkdtempSync(join(tmpdir(), 'publish-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const json = JSON.stringify(manifest);
  const digest = createHash('sha256').update(json).digest('hex');
  writeFileSync(join(directory, 'release.json'), json);
  for (const { file } of [...manifest.packages, ...assets]) {
    writeFileSync(join(directory, file), file);
  }
  const npm = new Map<string, string>();
  const github = new Map<string, Buffer>();
  const writes: string[] = [];
  const delivery: Delivery = {
    checkTag(tag, commit) {
      assert.equal(tag, `v${version}`);
      assert.equal(commit, sha);
    },
    npmIntegrity(name, requested) {
      assert.equal(requested, version);
      return Promise.resolve(npm.get(name));
    },
    wait: () => Promise.resolve(),
    publish(path) {
      const pkg = manifest.packages.find(({ file }) => join(directory, file) === path);
      assert(pkg && !npm.has(pkg.name));
      writes.push(pkg.file);
      npm.set(pkg.name, pkg.integrity);
    },
    listAssets: () => [...github.keys()],
    download(tag, file) {
      assert.equal(tag, `v${version}`);
      const bytes = github.get(file);
      assert(bytes);
      return bytes;
    },
    upload(tag, path) {
      assert.equal(tag, `v${version}`);
      assert(!github.has(basename(path)));
      writes.push(basename(path));
      github.set(basename(path), readFileSync(path));
    },
  };
  const run = (target: 'npm' | 'mcpb' = 'npm'): Promise<void> =>
    publishRelease({ version, sha, digest, directory, target }, delivery);
  return { directory, run, delivery, npm, github, writes };
}

test('зависимости публикуются первыми, повтор обеих задач ничего не меняет', async (t) => {
  const { run, writes } = fixture(t);
  await run();
  await run('mcpb');
  await run();
  await run('mcpb');
  assert.deepEqual(writes, ['base.tgz', 'cli.tgz', 'a.mcpb', 'b.mcpb']);
});

test('дополняет частичный выпуск после задержки видимости в npm', async (t) => {
  const { run, writes, npm, github, delivery } = fixture(t);
  npm.set(base.name, base.integrity);
  github.set('b.mcpb', Buffer.from('b.mcpb'));
  let waits = 0;
  delivery.wait = () => {
    waits++;
    return Promise.resolve();
  };
  delivery.npmIntegrity = (name) =>
    Promise.resolve(name === cli.name && waits < 3 ? undefined : npm.get(name));
  await run();
  await run('mcpb');
  assert.equal(waits, 3);
  assert.deepEqual(writes, ['cli.tgz', 'a.mcpb']);
});

test('отказ до первой записи при конфликте в конце очереди', async (t) => {
  const { run, npm, github, writes } = fixture(t);
  npm.set(cli.name, 'other');
  await assert.rejects(run(), /npm conflict/);
  npm.clear();
  github.set('b.mcpb', Buffer.from('other'));
  await assert.rejects(run(), /Asset conflict/);
  await assert.rejects(run('mcpb'), /Asset conflict/);
  assert.deepEqual(writes, []);
});

test('при таймауте или неверном integrity после записи останавливается на зависимости', async (t) => {
  for (const result of [undefined, 'wrong']) {
    const { run, delivery, writes } = fixture(t);
    delivery.npmIntegrity = () => Promise.resolve(writes.length ? result : undefined);
    await assert.rejects(run(), result ? /npm conflict/ : /Not visible/);
    assert.deepEqual(writes, ['base.tgz']);
  }
});

test('нет загрузки MCPB при отсутствии пакетов', async (t) => {
  const { run, writes } = fixture(t);
  await assert.rejects(run('mcpb'), /Not visible/);
  assert.deepEqual(writes, []);
});

test('проверяет байты загруженного MCPB', async (t) => {
  const { run, delivery } = fixture(t);
  await run();
  delivery.download = () => Buffer.from('changed');
  await assert.rejects(run('mcpb'), /Asset conflict/);
});

test('сдвиг тега после предварительной проверки останавливает запись', async (t) => {
  const { run, delivery, writes } = fixture(t);
  let checks = 0;
  delivery.checkTag = () => {
    if (++checks > 1) throw new Error('Tag moved');
  };
  await assert.rejects(run(), /Tag moved/);
  assert.deepEqual(writes, []);
});

test('артефакт другого коммита или версии отклоняется даже при совпадении дайджеста', async (t) => {
  const { directory, delivery, writes } = fixture(t);
  const digest = createHash('sha256').update(JSON.stringify(manifest)).digest('hex');
  for (const identity of [
    { version: '2.0.0', sha },
    { version, sha: 'b'.repeat(40) },
  ]) {
    await assert.rejects(
      publishRelease({ ...identity, digest, directory, target: 'npm' }, delivery),
      /Unexpected release (SHA|version)/
    );
  }
  assert.deepEqual(writes, []);
});

test('неполный, подменённый или дополненный артефакт отклоняется до запросов', async (t) => {
  const { directory, run, delivery } = fixture(t);
  let calls = 0;
  delivery.checkTag = () => {
    calls++;
  };
  const extra = join(directory, 'extra.tgz');
  writeFileSync(extra, 'extra');
  await assert.rejects(run(), /Unexpected release contents/);
  rmSync(extra);
  const asset = join(directory, 'b.mcpb');
  writeFileSync(asset, 'changed');
  await assert.rejects(run(), /Invalid digest/);
  rmSync(asset);
  await assert.rejects(run(), /ENOENT/);
  writeFileSync(join(directory, 'release.json'), JSON.stringify({ ...manifest, assets: [] }));
  await assert.rejects(run(), /Invalid release.json/);
  assert.equal(calls, 0);
});
