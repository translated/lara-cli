import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdir, writeFile, readFile, rm } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import yaml from 'yaml';

import { executeCommand, mockTranslate, mockTranslateBatchWithFallback } from './test-helpers.js';
import initCommand from '../../cli/cmd/init/init.js';
import translateCommand from '../../cli/cmd/translate/translate.js';
import { ConfigProvider } from '#modules/config/config.provider.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * A path that looks like an ordinary locale path but walks out of the project
 * after the `[locale]` segment. Before the fix the CLI read the file it points
 * to, sent its text to the API and overwrote it with the translation.
 */
const TRAVERSAL = 'locales/[locale]/../../../outside/secret.json';
const SECRET = JSON.stringify({ private_key: 'SECRET-OUTSIDE-PROJECT' });

describe('Path traversal Integration Tests', () => {
  let root: string;
  let project: string;
  let secretPath: string;
  let originalCwd: string;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(async () => {
    originalCwd = process.cwd();
    originalEnv = { ...process.env };

    // root/project is the working directory; root/outside sits next to it.
    root = path.join(
      __dirname,
      '..',
      '..',
      '..',
      'tmp',
      `test-traversal-${Date.now()}-${Math.random().toString(36).substring(7)}`
    );
    project = path.join(root, 'project');
    secretPath = path.join(root, 'outside', 'secret.json');

    await mkdir(path.join(project, 'locales', 'en'), { recursive: true });
    await mkdir(path.join(root, 'outside'), { recursive: true });
    await writeFile(path.join(project, 'locales', 'en', 'app.json'), '{"hello":"Hello"}');
    await writeFile(secretPath, SECRET);

    process.chdir(project);
    process.env.LARA_ACCESS_KEY_ID = 'test-key-id';
    process.env.LARA_ACCESS_KEY_SECRET = 'test-key-secret';
    (ConfigProvider as any).instance = null;

    await executeCommand(initCommand, [
      '--non-interactive',
      '--source',
      'en',
      '--target',
      'it',
      '--paths',
      'locales/[locale]/app.json',
    ]);
    (ConfigProvider as any).instance = null;

    mockTranslate.mockClear();
    mockTranslateBatchWithFallback.mockClear();
  });

  afterEach(async () => {
    process.chdir(originalCwd);
    process.env = originalEnv;
    if (existsSync(root)) {
      await rm(root, { recursive: true, force: true });
    }
    (ConfigProvider as any).instance = null;
  });

  async function setInclude(include: string): Promise<void> {
    const config = yaml.parse(await readFile('lara.yaml', 'utf-8'));
    config.files.json.include = [include];
    await writeFile('lara.yaml', yaml.stringify(config));
    (ConfigProvider as any).instance = null;
  }

  async function expectNothingLeftTheProject(): Promise<void> {
    expect(mockTranslate).not.toHaveBeenCalled();
    expect(mockTranslateBatchWithFallback).not.toHaveBeenCalled();
    expect(await readFile(secretPath, 'utf-8')).toBe(SECRET);
    // The target locale directory used to be created as a side effect of the write.
    expect(existsSync(path.join(project, 'locales', 'it'))).toBe(false);
  }

  it('translates an ordinary path inside the project', async () => {
    await executeCommand(translateCommand, []);

    const translated = JSON.parse(
      await readFile(path.join(project, 'locales', 'it', 'app.json'), 'utf-8')
    );
    expect(translated.hello).toBe('[it] Hello');
    expect(await readFile(secretPath, 'utf-8')).toBe(SECRET);
  });

  it('rejects a lara.yaml include path that leaves the project', async () => {
    await setInclude(TRAVERSAL);

    await expect(executeCommand(translateCommand, [])).rejects.toThrow();

    await expectNothingLeftTheProject();
  });

  it('rejects a lara.yaml include path that leaves the project through two placeholders', async () => {
    await writeFile(path.join(root, 'outside', 'en.json'), '{"k":"OUTSIDE-EN"}');
    await setInclude('locales/[locale]/../../../outside/[locale].json');

    await expect(executeCommand(translateCommand, [])).rejects.toThrow();

    await expectNothingLeftTheProject();
    expect(existsSync(path.join(root, 'outside', 'it.json'))).toBe(false);
  });

  it('rejects a --paths value that leaves the project', async () => {
    await expect(executeCommand(translateCommand, ['--paths', TRAVERSAL])).rejects.toThrow();

    await expectNothingLeftTheProject();
  });

  it('rejects absolute and ../ --paths values', async () => {
    for (const unsafe of [secretPath, '../outside/secret.json']) {
      await expect(executeCommand(translateCommand, ['--paths', unsafe])).rejects.toThrow();
    }

    await expectNothingLeftTheProject();
  });

  it('still accepts a --paths value inside the project', async () => {
    await executeCommand(translateCommand, ['--paths', 'locales/[locale]/app.json']);

    const translated = JSON.parse(
      await readFile(path.join(project, 'locales', 'it', 'app.json'), 'utf-8')
    );
    expect(translated.hello).toBe('[it] Hello');
  });
});
