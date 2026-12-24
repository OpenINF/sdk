/**
 * @file Copies the packages into the shape JSR publishes.
 *
 * JSR takes TypeScript source rather than a build, and differs from npm in two
 * ways that the source here does not follow: a relative import names its file,
 * extension included, and a dependency says which registry it comes from. So
 * this writes a copy with both put right, one directory per package, and
 * `deno publish` runs in the copy.
 *
 * Run from the repository's root: `pnpm run jsr:build`. With `--release` it
 * refuses a workspace that is not a release: one with changesets still to be
 * released, or with packages that have different versions. See RELEASING.md.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/build-jsr-packages
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface Manifest {
  name: string;
  version: string;
  license: string;
  dependencies?: Record<string, string>;
}

/** The specifier of any relative `import`, `export … from` or `import()`. */
const RELATIVE_IMPORT =
  /(\bfrom\s+|\bimport\s+|\bimport\(\s*)'(\.{1,2}\/[^']*)'/g;

/**
 * Names the file each relative import means.
 * @param source The TypeScript source.
 * @param directory The directory it is in.
 * @returns The source, with an extension on every relative import.
 */
export function nameImportedFiles(source: string, directory: string): string {
  return source.replace(
    RELATIVE_IMPORT,
    (whole, before: string, specifier: string) => {
      if (specifier.endsWith('.ts')) return whole;
      const file = [`${specifier}.ts`, join(specifier, 'index.ts')].find(
        (candidate) => existsSync(join(directory, candidate))
      );
      if (file === undefined) {
        throw new Error(`No file for '${specifier}' in ${directory}`);
      }
      return `${before}'${file.startsWith('.') ? file : `./${file}`}'`;
    }
  );
}

/**
 * Writes a package's configuration for JSR.
 * @param manifest Its `package.json`.
 * @param versions The version of every package in the workspace.
 * @returns What goes in its `jsr.json`.
 */
export function jsrConfig(
  manifest: Manifest,
  versions: ReadonlyMap<string, string>
) {
  const imports = Object.keys(manifest.dependencies ?? {}).map((name) => {
    const version = versions.get(name);
    if (version === undefined) {
      throw new Error(
        `${manifest.name} depends on ${name}, not published here`
      );
    }
    return [name, `jsr:${name}@^${version}`] as const;
  });
  return {
    name: manifest.name,
    version: manifest.version,
    license: manifest.license,
    exports: './src/index.ts',
    imports: Object.fromEntries(imports),
  };
}

function writeJSON(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Makes sure that what is about to be published is a release.
 * @param versions The version of every package in the workspace.
 * @param changesets The names of the files in `.changeset`.
 * @throws {Error} if it is not.
 */
export function assertRelease(
  versions: ReadonlyMap<string, string>,
  changesets: readonly string[]
): void {
  // The branch has moved on from the last release, or never had one.
  const pending = changesets.filter(
    (file) => file.endsWith('.md') && file !== 'README.md'
  );
  if (pending.length > 0) {
    throw new Error(`Not released yet: ${pending.join(', ')}`);
  }
  if (new Set(versions.values()).size !== 1) {
    throw new Error(
      `The packages have different versions, so none is a release: ${JSON.stringify(
        Object.fromEntries(versions)
      )}`
    );
  }
}

function build(root: string, isRelease: boolean): void {
  const packages = join(root, 'packages');
  const out = join(root, 'dist', 'jsr');
  const names = readdirSync(packages);
  const manifests = new Map(
    names.map((name) => [
      name,
      JSON.parse(
        readFileSync(join(packages, name, 'package.json'), 'utf8')
      ) as Manifest,
    ])
  );
  const versions = new Map(
    [...manifests.values()].map(({ name, version }) => [name, version])
  );

  if (isRelease) assertRelease(versions, readdirSync(join(root, '.changeset')));

  rmSync(out, { recursive: true, force: true });
  for (const [name, manifest] of manifests) {
    const from = join(packages, name);
    const to = join(out, name);
    mkdirSync(to, { recursive: true });
    cpSync(join(from, 'src'), join(to, 'src'), { recursive: true });
    for (const path of globSync('src/**/*.ts', { cwd: to })) {
      const file = join(to, path);
      writeFileSync(
        file,
        nameImportedFiles(readFileSync(file, 'utf8'), dirname(file))
      );
    }
    for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md']) {
      if (existsSync(join(from, file))) {
        copyFileSync(join(from, file), join(to, file));
      }
    }
    writeJSON(join(to, 'jsr.json'), jsrConfig(manifest, versions));
  }
  writeJSON(join(out, 'deno.json'), {
    workspace: names.map((name) => `./${name}`),
  });
  console.log(`Wrote ${names.length} packages to dist/jsr.`);
}

if (import.meta.main) {
  build(
    fileURLToPath(new URL('..', import.meta.url)),
    process.argv.includes('--release')
  );
}
