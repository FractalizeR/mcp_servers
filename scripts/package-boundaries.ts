import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

type Dependencies = Record<string, string>;
interface Manifest {
  name: string;
  dependencies?: Dependencies;
  devDependencies?: Dependencies;
  optionalDependencies?: Dependencies;
  peerDependencies?: Dependencies;
  exports?: Record<string, object | string>;
  imports?: Record<string, object | string>;
}

interface Package {
  dir: string;
  group: string;
  manifest: Manifest;
}

function packages(root: string): Package[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name: group }) => {
      const parent = join(root, group);
      return readdirSync(parent).flatMap((name) => {
        const dir = join(parent, name);
        const file = join(dir, 'package.json');
        if (!existsSync(file)) return [];
        const manifest = JSON.parse(readFileSync(file, 'utf8')) as Manifest;
        return [{ dir, group, manifest }];
      });
    });
}

function internalName(specifier: string): string {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/');
}

function checkDirection(from: Package, to: Package, file: string): void {
  if (from === to) return;
  if (
    to.manifest.name === '@fractalizer/mcp-dev-client' ||
    (from.group === 'framework' &&
      basename(from.dir) !== 'dev-client' &&
      (basename(from.dir) === 'infrastructure' || basename(to.dir) !== 'infrastructure')) ||
    (from.group !== 'wrappers' && to.group !== 'framework')
  ) {
    throw new Error(`${file}: запрещена зависимость ${from.manifest.name} → ${to.manifest.name}`);
  }
}

function checkImport(
  owner: Package,
  file: string,
  specifier: string,
  byName: Map<string, Package>
): void {
  if (specifier.startsWith('.')) {
    const target = resolve(dirname(file), specifier);
    if (relative(owner.dir, target).split(sep)[0] === '..') {
      throw new Error(`${file}: выход за границы пакета: ${specifier}`);
    }
    return;
  }
  const name = internalName(specifier);
  const target = byName.get(name);
  if (!target || target === owner) return;
  checkDirection(owner, target, file);
  const key = `.${specifier.slice(name.length)}`;
  if (key !== '.' && (key.includes('*') || !Object.hasOwn(target.manifest.exports ?? {}, key))) {
    throw new Error(`${file}: внутренний путь ${specifier}`);
  }
}

function checkAliases(value: object | string, owner: Package, byName: Map<string, Package>): void {
  if (typeof value === 'string') {
    checkImport(owner, join(owner.dir, 'package.json'), value, byName);
  } else if (value) {
    for (const target of Object.values(value)) checkAliases(target, owner, byName);
  }
}

function literalImport(node: ts.Node): ts.Node | undefined {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return node.moduleSpecifier;
  if (ts.isExternalModuleReference(node)) return node.expression;
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument))
    return node.argument.literal;
  if (
    ts.isCallExpression(node) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
  )
    return node.arguments[0];
  return undefined;
}

function checkSources(owner: Package, byName: Map<string, Package>): void {
  const src = join(owner.dir, 'src');
  if (!['framework', 'servers'].includes(owner.group) && !existsSync(src)) return;
  const sources = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((file) =>
    /\.[cm]?[jt]sx?$/.test(file)
  );
  if (!sources.length) throw new Error(`${src}: нет исходников`);
  for (const name of sources) {
    const file = join(src, name);
    const visit = (node: ts.Node): void => {
      const entry = literalImport(node);
      if (entry && ts.isStringLiteralLike(entry)) checkImport(owner, file, entry.text, byName);
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest));
  }
}

function checkManifest(owner: Package, byName: Map<string, Package>): Map<string, Package> {
  const { manifest, dir } = owner;
  const names = new Map(byName);
  for (const group of [
    'dependencies',
    'peerDependencies',
    'optionalDependencies',
    'devDependencies',
  ] as const) {
    const deps = manifest[group];
    for (const [name, version] of Object.entries(deps ?? {})) {
      const alias = version.match(/^npm:((?:@[^/]+\/)?[^@]+)/)?.[1];
      const target = byName.get(alias ?? name);
      if (!target) continue;
      if (group !== 'devDependencies') checkDirection(owner, target, join(dir, 'package.json'));
      if (alias) names.set(name, target);
    }
  }
  checkAliases(manifest.imports ?? {}, owner, names);
  return names;
}

// dependency-cruiser видит разрешённые пути. Здесь важен и сам спецификатор:
// wildcard в exports может вести во внутренний модуль даже после успешной сборки.
export function checkBoundaries(root: string): void {
  const all = packages(root);
  const byName = new Map(all.map((pkg) => [pkg.manifest.name, pkg]));
  for (const owner of all) checkSources(owner, checkManifest(owner, byName));
}
