import { describe, it, expect } from 'vitest';

import { Config } from '#modules/config/config.types.js';
import { Messages } from '#messages/messages.js';

/**
 * Schema-level coverage for the rule that every path in `files` stays inside the
 * project. A `..` segment used to be rejected only at the start of the path, so
 * `locales/[locale]/../../../file.json` passed validation and was read and
 * written outside the project. The end-to-end behaviour is covered in
 * `integration/path-traversal.integration.test.ts`.
 */
const TRAVERSAL = 'locales/[locale]/../../../outside/secret.json';

function configWith(json: Record<string, unknown>) {
  return {
    version: '1.0.0',
    locales: { source: 'en', target: ['it'] },
    files: { json: { include: ['locales/[locale]/app.json'], ...json } },
  };
}

function issuesOf(config: unknown): string {
  const result = Config.safeParse(config);
  expect(result.success).toBe(false);
  return JSON.stringify(result.error?.issues);
}

describe('config schema: file paths stay inside the project', () => {
  it('accepts an ordinary include path', () => {
    expect(Config.safeParse(configWith({})).success).toBe(true);
  });

  it('rejects an include path with a .. segment after the start', () => {
    expect(issuesOf(configWith({ include: [TRAVERSAL] }))).toContain(
      Messages.errors.pathNotRelative
    );
  });

  it('rejects an include path that leaves the project through two placeholders', () => {
    expect(
      issuesOf(configWith({ include: ['locales/[locale]/../../../outside/[locale].json'] }))
    ).toContain(Messages.errors.pathNotRelative);
  });

  it('still rejects include paths starting with /, ./ or ../', () => {
    for (const include of ['/abs/[locale].json', './src/[locale].json', '../src/[locale].json']) {
      expect(issuesOf(configWith({ include: [include] }))).toContain(
        Messages.errors.pathNotRelative
      );
    }
  });

  it('rejects an exclude path with a .. segment', () => {
    expect(issuesOf(configWith({ exclude: ['locales/[locale]/../../other/*.json'] }))).toContain(
      Messages.errors.pathNotRelative
    );
  });

  it('rejects a fileInstructions path with a .. segment', () => {
    expect(
      issuesOf(configWith({ fileInstructions: [{ path: TRAVERSAL, instruction: 'Be formal' }] }))
    ).toContain(Messages.errors.pathNotRelative);
  });
});
