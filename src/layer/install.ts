import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { InputError, IoError } from '../core/errors.js';

const INTEGRATIONS_DIR = fileURLToPath(new URL('../../integrations/', import.meta.url));

export const LAYER_INSTALL_TARGETS = [
  {
    source: 'opencode/phrasix-layer.ts',
    target: '.opencode/plugins/phrasix-layer.ts',
  },
  {
    source: 'kilo/phrasix-layer.ts',
    target: '.kilo/plugin/phrasix-layer.ts',
  },
  {
    source: 'agent-skills/phrasix/SKILL.md',
    target: '.agents/skills/phrasix/SKILL.md',
  },
] as const;

export interface InstallLayerOptions {
  force?: boolean;
}

export interface InstalledLayerFile {
  source: string;
  target: string;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function installLayerFiles(
  cwd: string,
  options: InstallLayerOptions = {},
): Promise<InstalledLayerFile[]> {
  const root = path.resolve(cwd);
  const files = await Promise.all(
    LAYER_INSTALL_TARGETS.map(async (entry) => {
      const source = path.join(INTEGRATIONS_DIR, entry.source);
      const target = path.join(root, entry.target);
      let content: string;
      try {
        content = await readFile(source, 'utf8');
      } catch (error) {
        throw new IoError(`Could not read integration file ${source}: ${errorMessage(error)}`);
      }
      return { source, target, content };
    }),
  );

  if (!options.force) {
    const existing: string[] = [];
    for (const file of files) {
      try {
        await access(file.target);
        existing.push(file.target);
      } catch {
        // Missing target is expected.
      }
    }
    if (existing.length > 0) {
      throw new InputError(
        `Layer integration already exists: ${existing.join(', ')}. Re-run with --force to overwrite.`,
      );
    }
  }

  for (const file of files) {
    try {
      await mkdir(path.dirname(file.target), { recursive: true });
      await writeFile(file.target, file.content, 'utf8');
    } catch (error) {
      throw new IoError(`Could not write ${file.target}: ${errorMessage(error)}`);
    }
  }

  return files.map(({ source, target }) => ({ source, target }));
}

export function canResolvePhrasixLayer(cwd: string): boolean {
  try {
    const require = createRequire(path.join(path.resolve(cwd), 'package.json'));
    require.resolve('phrasix/layer');
    return true;
  } catch {
    return false;
  }
}
