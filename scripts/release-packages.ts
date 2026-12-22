import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

export interface ReleasePackage {
  name: string;
  version: string;
  path: string;
  asset?: string;
}

type Strings = Record<string, string>;
interface Workspace extends Omit<ReleasePackage, 'asset'> {
  private?: boolean;
  dependencies?: Strings;
  optionalDependencies?: Strings;
  peerDependencies?: Strings;
  scripts?: Strings;
  bin?: Strings;
}

interface ReleaseConfig {
  packages: Record<
    string,
    {
      component: string;
      'skip-github-release'?: boolean;
      'include-component-in-tag'?: boolean;
    }
  >;
  plugins: { type: string; components?: string[] }[];
}

function read<T>(root: string, file: string): T {
  return JSON.parse(readFileSync(join(root, file), 'utf8')) as T;
}

function check(ok: boolean, message: string): void {
  if (!ok) throw new Error(message);
}

function sameMembers(label: string, actual: string[], expected: string[]): void {
  const found = new Set(actual);
  check(found.size === actual.length, `${label}: дубликат`);
  for (const key of expected) check(found.has(key), `${label}: отсутствует ${key}`);
  for (const key of found) check(expected.includes(key), `${label}: лишний ${key}`);
}

function discover(root: string): Map<string, Workspace> {
  const all = new Map<string, Workspace>();
  const files = globSync('packages/*/*/package.json', { cwd: root }).sort();
  for (const file of files) {
    const path = dirname(file).replaceAll('\\', '/');
    const pkg = read<Workspace>(root, file);
    check(typeof pkg.name === 'string' && !!pkg.name.trim(), `${path}: нет имени`);
    check(!all.has(pkg.name), `${path}: дубликат ${pkg.name}`);
    check(!('private' in pkg) || typeof pkg.private === 'boolean', `${path}: неверный private`);
    all.set(pkg.name, { ...pkg, path });
  }
  return all;
}

function component(pkg: Workspace): string {
  const dir = basename(pkg.path);
  if (pkg.path.startsWith('packages/wrappers/')) {
    check(pkg.name === dir && dir.startsWith('mcp-server-'), `${pkg.path}: неверный wrapper`);
    return dir.replace(/^mcp-server-/, 'wrapper-');
  }
  const id = pkg.path.startsWith('packages/servers/') ? `mcp-server-${dir}` : `mcp-${dir}`;
  check(pkg.name === `@fractalizer/${id}`, `${pkg.path}: ожидался @fractalizer/${id}`);
  return id;
}

function checkRelease(root: string, packages: Workspace[], version: string): void {
  const config = read<ReleaseConfig>(root, 'release-please-config.json');
  const versions = read<Strings>(root, '.release-please-manifest.json');
  const paths = ['.', ...packages.map((pkg) => pkg.path)];
  sameMembers('Release Please', Object.keys(config.packages), paths);
  sameMembers('Release manifest', Object.keys(versions), paths);
  const components = ['root', ...packages.map(component)];
  check(
    config.plugins.filter((plugin) => plugin.type === 'node-workspace').length === 1,
    'Release Please: нужен один плагин node-workspace'
  );
  const linked = config.plugins.filter((plugin) => plugin.type === 'linked-versions');
  check(linked.length === 1, 'Нужна одна группа linked-versions');
  sameMembers('linked-versions', linked[0]?.components ?? [], components);
  for (const [i, path] of paths.entries()) {
    const entry = config.packages[path];
    check(entry?.component === components[i], `${path}: неверный component`);
    check(versions[path] === version, `${path}: неверная версия Release manifest`);
    if (path === '.') {
      check(entry?.['include-component-in-tag'] === false, 'root: нужен тег без компонента');
      check(!entry?.['skip-github-release'], 'root: отключён GitHub Release');
    } else {
      check(entry?.['skip-github-release'] === true, `${path}: нужен skip-github-release`);
    }
  }
}

function checkServers(root: string, packages: Workspace[]): void {
  const servers = packages.filter((pkg) => pkg.path.startsWith('packages/servers/'));
  const wrappers = packages.filter((pkg) => pkg.path.startsWith('packages/wrappers/'));
  check(servers.length > 0, 'Нет публичных серверов MCPB');
  const names = servers.map((pkg) => basename(pkg.name));
  sameMembers(
    'wrappers',
    wrappers.map((pkg) => pkg.name),
    names
  );
  const extensions = new Set<string>();
  for (const pkg of servers) {
    check(!!pkg.scripts?.['build:mcpb']?.trim(), `${pkg.path}: нет build:mcpb`);
    const template = read<{ name: string; server: { entry_point: string } }>(
      root,
      `${pkg.path}/manifest.template.json`
    );
    const name = template.name;
    check(typeof name === 'string' && /^[a-z0-9_-]+$/.test(name), `${pkg.path}: имя MCPB`);
    check(!extensions.has(name), `${pkg.path}: дубликат MCPB ${name}`);
    extensions.add(name);
    const bin = pkg.bin?.[basename(pkg.name)];
    check(!!bin && template.server.entry_point === bin, `${pkg.path}: неверный entry_point MCPB`);
  }
  for (const pkg of wrappers) {
    const server = `@fractalizer/${pkg.name}`;
    check(!!pkg.dependencies?.[server], `${pkg.path}: нет зависимости ${server}`);
    check(!!pkg.bin?.[pkg.name], `${pkg.path}: нет bin wrapper`);
  }
}

function dependencies(pkg: Workspace, all: Map<string, Workspace>): Workspace[] {
  const result: Workspace[] = [];
  for (const group of [pkg.dependencies, pkg.optionalDependencies, pkg.peerDependencies]) {
    for (const [name, range] of Object.entries(group ?? {})) {
      const target = all.get(name);
      if (!target) {
        check(!name.startsWith('@fractalizer/mcp-'), `${pkg.path}: отсутствует ${name}`);
        continue;
      }
      check(!target.private, `${pkg.path}: приватная зависимость ${name}`);
      check(
        range === target.version || range === `^${target.version}`,
        `${pkg.path}: неверная версия зависимости ${name}@${range}`
      );
      result.push(target);
    }
  }
  return result;
}

function ordered(packages: Workspace[], all: Map<string, Workspace>): ReleasePackage[] {
  const result: ReleasePackage[] = [];
  const active = new Set<string>();
  const done = new Set<string>();
  function visit(pkg: Workspace): void {
    const { name, version, path } = pkg;
    if (done.has(name)) return;
    check(!active.has(name), `${path}: цикл зависимостей`);
    active.add(name);
    for (const target of dependencies(pkg, all)) visit(target);
    active.delete(name);
    done.add(name);
    const item: ReleasePackage = { name, version, path };
    if (path.startsWith('packages/servers/')) item.asset = `${basename(name)}.mcpb`;
    result.push(item);
  }
  for (const pkg of packages) visit(pkg);
  return result;
}

export function releasePackages(root: string): ReleasePackage[] {
  const manifest = read<{ private: boolean; workspaces: string[]; version: string }>(
    root,
    'package.json'
  );
  check(manifest.private === true, 'Корневой пакет должен быть приватным');
  check(typeof manifest.version === 'string' && !!manifest.version.trim(), 'Нет версии root');
  // Сканируем независимо от npm: удаление workspace из списка не должно скрывать пакет.
  sameMembers('workspaces', manifest.workspaces, [
    'packages/framework/*',
    'packages/servers/*',
    'packages/wrappers/*',
  ]);
  const all = discover(root);
  const packages = [...all.values()].filter((pkg) => pkg.private !== true);
  check(packages.length > 0, 'Нет публичных пакетов');
  for (const pkg of packages) {
    check(manifest.workspaces.includes(`${dirname(pkg.path)}/*`), `${pkg.path}: вне workspaces`);
    check(pkg.version === manifest.version, `${pkg.path}: версия отличается от root`);
  }
  checkRelease(root, packages, manifest.version);
  checkServers(root, packages);
  return ordered(packages, all);
}
