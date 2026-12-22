import { deepStrictEqual, ok, strictEqual, throws } from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { releasePackages } from './release-packages.js';

const version = '1.0.0';
const core = 'packages/framework/core';
const infra = 'packages/framework/infrastructure';
const server = 'packages/servers/new';
const wrapper = 'packages/wrappers/mcp-server-new';
const dev = 'packages/framework/dev-client';
const serverName = '@fractalizer/mcp-server-new';
const infraName = '@fractalizer/mcp-infrastructure';
const config = 'release-please-config.json';
const manifest = '.release-please-manifest.json';

function fixture(t: TestContext) {
  const workspaces = ['packages/framework/*', 'packages/servers/*', 'packages/wrappers/*'];
  const components: string[] = [];
  const packages: Record<string, object> = {};
  const versions: Record<string, string> = {};
  const files: Record<string, object> = {
    'package.json': { version, private: true, workspaces },
    [config]: {
      packages,
      plugins: [{ type: 'node-workspace' }, { type: 'linked-versions', components }],
    },
    [manifest]: versions,
    [`${dev}/package.json`]: { name: '@fractalizer/mcp-dev-client', private: true },
  };
  function add(path: string, component: string, pkg: object): void {
    components.push(component);
    packages[path] = { component, 'skip-github-release': true };
    versions[path] = version;
    if (path !== '.') files[`${path}/package.json`] = { version, ...pkg };
  }
  function addServer(id: string): void {
    const name = `mcp-server-${id}`;
    const path = `packages/servers/${id}`;
    const bin = `dist/${id}.bundle.cjs`;
    add(path, name, {
      name: `@fractalizer/${name}`,
      scripts: { 'build:mcpb': 'build' },
      bin: { [name]: bin },
      dependencies: { '@fractalizer/mcp-core': `^${version}` },
      devDependencies: { '@fractalizer/mcp-dev-client': '*' },
    });
    files[`${path}/manifest.template.json`] = { name: id, server: { entry_point: bin } };
    add(`packages/wrappers/${name}`, `wrapper-${id}`, {
      name,
      bin: { [name]: './cli' },
      dependencies: { [`@fractalizer/${name}`]: `^${version}` },
    });
  }
  add('.', 'root', {});
  packages['.'] = { component: 'root', 'include-component-in-tag': false };
  add(core, 'mcp-core', { name: '@fractalizer/mcp-core', dependencies: { [infraName]: version } });
  add(infra, 'mcp-infrastructure', { name: infraName, private: false });
  addServer('new');
  function run() {
    const root = mkdtempSync(join(tmpdir(), 'release-packages-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    for (const [file, value] of Object.entries(files)) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(value));
    }
    return releasePackages(root);
  }
  return { files, packages, versions, components, workspaces, run, addServer };
}

test('текущий релиз: семь публичных пакетов и два MCPB', () => {
  const result = releasePackages(join(import.meta.dirname, '..'));
  strictEqual(result.length, 7);
  ok(!result.some((pkg) => pkg.path === dev));
  deepStrictEqual(
    result.flatMap((pkg) => pkg.asset ?? []),
    ['mcp-server-yandex-tracker.mcpb', 'mcp-server-yandex-wiki.mcpb']
  );
});

test('новый сервер: сначала зависимости, asset только у сервера', (t) => {
  deepStrictEqual(fixture(t).run(), [
    { name: infraName, version, path: infra },
    { name: '@fractalizer/mcp-core', version, path: core },
    { name: serverName, version, path: server, asset: 'mcp-server-new.mcpb' },
    { name: 'mcp-server-new', version, path: wrapper },
  ]);
});

test('пустой релиз и приватность без явного true', (t) => {
  const { files, run } = fixture(t);
  for (const file of Object.keys(files)) {
    if (file.startsWith('packages/') && !file.startsWith(dev)) delete files[file];
  }
  throws(run, /Нет публичных/);
  files[`${dev}/package.json`] = { name: 'dev', private: 'true' };
  throws(run, /private/);
});

test('публичный пакет за пределами workspace или Release Please', (t) => {
  const { files, workspaces, run } = fixture(t);
  files['packages/other/new/package.json'] = { name: 'other', version };
  throws(run, /вне workspaces/);
  delete files['packages/other/new/package.json'];
  files[`${dev}/package.json`] = { name: '@fractalizer/mcp-dev-client', version };
  throws(run, /Release Please.*dev-client/);
  workspaces.pop();
  throws(run, /workspaces.*wrappers/);
});

test('Release Please, manifest и linked-versions сверяются в обе стороны', (t) => {
  const { components, packages, versions, run } = fixture(t);
  components.push('root');
  throws(run, /linked-versions.*дубликат/);
  components.pop();
  components.pop();
  throws(run, /linked-versions.*wrapper-new/);
  components.push('wrapper-new');
  versions[core] = '2.0.0';
  throws(run, /версия Release manifest/);
  delete versions[core];
  throws(run, /Release manifest.*core/);
  versions[core] = version;
  packages[dev] = { component: 'dev-client' };
  throws(run, /Release Please.*лишний/);
  delete packages[dev];
  packages[core] = { component: 'root' };
  throws(run, /неверный component/);
});

test('дубликаты имён пакетов и шаблонов MCPB', (t) => {
  const { files, addServer, run } = fixture(t);
  files['packages/framework/copy/package.json'] = { name: infraName, version };
  throws(run, /дубликат.*infrastructure/);
  delete files['packages/framework/copy/package.json'];
  addServer('copy');
  files[`${server}/manifest.template.json`] = { name: 'copy' };
  throws(run, /дубликат MCPB/);
});

test('новый сервер без регистрации и неполный набор плагинов', (t) => {
  const { files, packages, components, addServer, run } = fixture(t);
  files[config] = { packages, plugins: [{ type: 'linked-versions', components }] };
  throws(run, /node-workspace/);
  files[config] = { packages, plugins: [{ type: 'node-workspace' }] };
  throws(run, /linked-versions/);
  addServer('extra');
  delete packages['packages/servers/extra'];
  throws(run, /Release Please.*servers\/extra/);
});

test('даже при согласованном удалении wrapper из Release Please он обязателен', (t) => {
  const { files, components, packages, versions, run } = fixture(t);
  delete files[`${wrapper}/package.json`];
  delete packages[wrapper];
  delete versions[wrapper];
  components.pop();
  throws(run, /wrappers.*mcp-server-new/);
});

test('неполный wrapper и MCPB', (t) => {
  const { files, run } = fixture(t);
  files[`${wrapper}/package.json`] = { name: 'mcp-server-new', version };
  throws(run, /нет зависимости/);
  delete files[`${server}/manifest.template.json`];
  throws(run, /manifest.template.json/);
  files[`${server}/manifest.template.json`] = { name: 'new', server: { entry_point: 'bad' } };
  throws(run, /entry_point/);
  files[`${server}/package.json`] = { name: serverName, version };
  throws(run, /build:mcpb/);
});

test('нельзя выпустить цикл, приватную зависимость или разные версии', (t) => {
  const { files, run } = fixture(t);
  const pkg = { name: infraName, version };
  const path = `${infra}/package.json`;
  files[path] = { ...pkg, peerDependencies: { '@fractalizer/mcp-core': version } };
  throws(run, /цикл/);
  files[path] = { ...pkg, optionalDependencies: { '@fractalizer/mcp-dev-client': '*' } };
  throws(run, /приватная зависимость/);
  files[path] = { ...pkg, dependencies: { [serverName]: '^0.9.0' } };
  throws(run, /версия зависимости/);
  files[path] = { ...pkg, version: '2.0.0' };
  throws(run, /версия отличается/);
});
