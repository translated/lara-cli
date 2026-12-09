import { Command, Option } from 'commander';
import Ora from 'ora';
import { readFile, writeFile } from 'fs/promises';

import {
  COMMA_AND_SPACE_REGEX,
  SEARCHABLE_EXTENSIONS,
  SUPPORTED_FILE_TYPES,
} from '#modules/common/common.const.js';
import { LocalesEnum } from '#modules/common/common.types.js';
import { ConfigProvider } from '#modules/config/config.provider.js';
import { ConfigType, ORPHAN_KEYS_MODES, OrphanKeysMode } from '#modules/config/config.types.js';
import { TranslationEngine } from '#modules/translation/translation.engine.js';
import { TranslationService, TextBlock } from '#modules/translation/translation.service.js';
import { runSafely } from '../common/command.js';
import {
  searchLocalePathsByPattern,
  ensureDirectoryExists,
  getFileType,
  isRelative,
} from '#utils/path.js';
import { detectFormatting } from '#utils/formatting.js';
import picomatch from 'picomatch';
import {
  handleLaraApiError,
  isQuotaError,
  getErrorMessage,
  HandledExitError,
} from '#utils/error.js';
import { LaraApiError, TranslateOptions as LaraTranslateOptions } from '@translated/lara';
import { progressWithOra } from '#utils/progressWithOra.js';
import { Messages } from '#messages/messages.js';
import { displaySummaryBox } from '#utils/display.js';
import * as metrics from '#modules/metrics/metrics.js';
import { ParserFactory } from '../../../parsers/parser.factory.js';

type TranslateOptions = {
  reasoning?: boolean;
  reasoningEffort?: 'low' | 'medium' | 'high';
  target: string[];
  paths: string[];
  force: boolean;
  parallel: boolean;
  trace: boolean;
  // Direct translation options
  file?: string;
  text?: string;
  source?: string;
  output?: string;
  translationMemories?: string[];
  glossaries?: string[];
  // Undefined means "use the config file value".
  orphanKeys?: OrphanKeysMode;
};

type TranslateMode = 'text' | 'file' | 'config';

export default new Command()
  .command('translate')
  .description('Translate all files specified in the config file')
  .addOption(
    new Option(
      '-t, --target <locales>',
      'The locale to translate to (separated by a comma, a space or a combination of both)'
    )
      .argParser((value) => {
        const locales = value.split(COMMA_AND_SPACE_REGEX);

        for (const locale of locales) {
          const parsed = LocalesEnum.safeParse(locale);

          if (!parsed.success) {
            Ora({ text: Messages.errors.invalidLocale(locale), color: 'red' }).fail();
            process.exit(1);
          }
        }

        return locales.map((locale) => LocalesEnum.parse(locale));
      })
      .default('')
  )
  .addOption(
    new Option(
      '-p, --paths <paths>',
      'Specific file paths to translate (separated by a comma, a space or a combination of both). Must include [locale] placeholder.'
    )
      .argParser((value) => {
        return value.split(COMMA_AND_SPACE_REGEX).map((path) => path.trim());
      })
      .default([])
  )
  .addOption(
    new Option('-f, --force', 'Force translation even if the files have not changed').default(false)
  )
  .addOption(new Option('--file <path>', 'Path to a file to translate directly (bypasses config)'))
  .addOption(new Option('--text <string>', 'Text string to translate directly'))
  .addOption(
    new Option('-s, --source <locale>', 'Source locale (required with --file or --text)').argParser(
      (value) => {
        const parsed = LocalesEnum.safeParse(value);
        if (!parsed.success) {
          Ora({ text: Messages.errors.invalidLocale(value), color: 'red' }).fail();
          process.exit(1);
        }
        return LocalesEnum.parse(value);
      }
    )
  )
  .addOption(new Option('-o, --output <path>', 'Output file path (only with --file)'))
  .addOption(
    new Option(
      '-m, --translation-memories <ids>',
      'Translation Memory IDs to use (separated by a comma, a space or a combination of both). Only with --file or --text.'
    ).argParser((value) => value.split(COMMA_AND_SPACE_REGEX))
  )
  .addOption(
    new Option(
      '-g, --glossaries <ids>',
      'Glossary IDs to use (separated by a comma, a space or a combination of both). Only with --file or --text.'
    ).argParser((value) => value.split(COMMA_AND_SPACE_REGEX))
  )
  .addOption(new Option('--reasoning', 'Use Lara Think (default effort: high)').default(undefined))
  .addOption(new Option('--no-reasoning', 'Disable Lara Think, overriding project configuration'))
  .addOption(
    new Option('--reasoning-effort <level>', 'Lara Think reasoning level; requires Think').choices([
      'low',
      'medium',
      'high',
    ])
  )
  .addOption(new Option('--no-trace', 'Prevent server-side storage of translated content'))
  .addOption(
    new Option(
      '--orphan-keys <mode>',
      'How to handle keys that exist only in target files: keep or delete them. Overrides the config file. Cannot be used with --file or --text.'
    ).choices([...ORPHAN_KEYS_MODES])
  )
  .action(async (options: TranslateOptions) => {
    // runSafely opens and closes the usage-metrics window and turns any failure
    // into a reported, non-zero exit — see src/cli/cmd/common/command.ts.
    await runSafely(() => runTranslate(options), 'translate', !options.trace);
  });

async function runTranslate(options: TranslateOptions): Promise<void> {
  const mode = validateAndDetectMode(options);
  // A single known language pair only exists in the direct modes; config mode
  // fans out to N targets, so the pair is left off those events.
  metrics.setContext({
    mode,
    // How many resources were in play, never which ones. Config mode overwrites
    // these below, once the config has been read.
    memories: options.translationMemories?.length ?? 0,
    glossaries: options.glossaries?.length ?? 0,
    ...(mode === 'config' ? {} : { sourceLang: options.source, targetLang: options.target[0] }),
  });

  if (mode === 'text') {
    return handleTextMode(options);
  }

  if (mode === 'file') {
    return handleFileMode(options);
  }

  // Existing config-based flow
  const config = ConfigProvider.getInstance().getConfig();
  const reasoning = options.reasoning ?? config.translation.reasoning;
  const reasoningEffort =
    options.reasoningEffort ??
    (options.reasoning === false ? undefined : config.translation.reasoningEffort);
  Object.assign(options, resolveReasoningOptions(reasoning, reasoningEffort));

  if (options.target.includes(config.locales.source)) {
    throw new Error(Messages.errors.sourceLocaleInTarget);
  }

  // --paths replaces the config's include list without going through the config
  // schema, so it needs the same check that keeps paths inside the project.
  const unsafePath = options.paths.find((path) => !isRelative(path));
  if (unsafePath !== undefined) {
    throw new Error(
      Messages.errors.invalidPathsOption(unsafePath, Messages.errors.pathNotRelative)
    );
  }

  const spinner = Ora({ text: Messages.info.calculatingWork, color: 'yellow' }).start();
  const { totalElements } = await calculateTotalWork(options, config);
  spinner.succeed(Messages.success.foundFileCombinations(totalElements));
  metrics.setContext({
    elements: totalElements,
    locales: getTargetLocales(options, config).length,
    // The keys of `files` are the config's own file types, a closed enum.
    fileTypes: Object.keys(config.files),
    // Config mode takes its resources from the config, not from the flags.
    memories: config.memories.length,
    glossaries: config.glossaries.length,
  });

  progressWithOra.start({ message: Messages.info.translatingFiles, total: totalElements });

  let hasErrors = false;
  for (const fileType of Object.keys(config.files)) {
    hasErrors = hasErrors || (await handleFileType(fileType, options, config));
  }

  // Before either exit: the closing flush can take up to two seconds, and a
  // progress bar still animating over it leaves the terminal mid-redraw.
  progressWithOra.stop();

  if (hasErrors) {
    // Every failure has already been reported per file.
    throw new HandledExitError(Messages.errors.someFilesFailed);
  }

  const totalTargetLocales = getTargetLocales(options, config).length;

  displaySummaryBox({
    title: Messages.summary.title,
    items: [
      [Messages.summary.filesLabel, Messages.summary.filesLocalized(totalElements)],
      [Messages.summary.targetLocalesLabel, Messages.summary.targetLocales(totalTargetLocales)],
    ],
    footer: Messages.summary.allDone,
  });
}

function validateAndDetectMode(options: TranslateOptions): TranslateMode {
  const isDirectMode = !!(options.file || options.text);

  if (options.file && options.text) {
    throw new Error(Messages.errors.fileAndTextMutuallyExclusive);
  }

  if (!isDirectMode) {
    if (options.source) {
      throw new Error(Messages.errors.sourceOnlyWithDirect);
    }
    if (options.output) {
      throw new Error(Messages.errors.outputOnlyWithFile);
    }
    if (options.translationMemories || options.glossaries) {
      throw new Error(Messages.errors.memoriesGlossariesOnlyWithDirect);
    }
    return 'config';
  }

  // Direct mode validations
  if (!options.source) {
    throw new Error(Messages.errors.sourceRequiredForDirect);
  }

  if (!options.target || options.target.length === 0) {
    throw new Error(Messages.errors.targetRequiredForDirect);
  }

  if (options.target.length > 1) {
    throw new Error(Messages.errors.directModeSingleTarget);
  }

  if (options.target.includes(options.source)) {
    throw new Error(Messages.errors.sourceEqualsTarget);
  }

  if (options.force) {
    throw new Error(Messages.errors.forceNotAllowedWithDirect);
  }

  if (options.paths && options.paths.length > 0) {
    throw new Error(Messages.errors.pathsNotAllowedWithDirect);
  }

  if (options.orphanKeys) {
    throw new Error(Messages.errors.orphanKeysNotAllowedWithDirect);
  }

  if (options.output && !options.file) {
    throw new Error(Messages.errors.outputOnlyWithFile);
  }

  return options.text ? 'text' : 'file';
}

export function resolveReasoningOptions(
  reasoning?: boolean,
  reasoningEffort?: 'low' | 'medium' | 'high'
): LaraTranslateOptions {
  if (reasoningEffort !== undefined && reasoning !== true) {
    throw new Error('reasoning effort requires reasoning: true (use --reasoning)');
  }
  return { reasoning, reasoningEffort: reasoning ? (reasoningEffort ?? 'high') : undefined };
}

function buildTranslateOptions(options: TranslateOptions): LaraTranslateOptions {
  return {
    ...resolveReasoningOptions(options.reasoning, options.reasoningEffort),
    adaptTo: options.translationMemories ?? [],
    glossaries:
      options.glossaries && options.glossaries.length > 0 ? options.glossaries : undefined,
    noTrace: !options.trace || undefined,
  };
}

async function handleTextMode(options: TranslateOptions): Promise<void> {
  const text = options.text!;
  const source = options.source!;
  const target = options.target[0]!;

  if (text.trim() === '') {
    throw new Error(Messages.errors.emptyText);
  }

  const spinner = Ora({ text: Messages.info.translatingText, color: 'yellow' }).start();

  try {
    const translationService = TranslationService.getInstance();
    const translateOptions = buildTranslateOptions(options);
    const textBlocks: TextBlock[] = [{ text, translatable: true }];
    const translations = await translationService.translate(
      textBlocks,
      source,
      target,
      translateOptions
    );
    const translatedText = translations[0]?.text ?? '';

    spinner.succeed();
    process.stdout.write(translatedText + '\n');
  } catch (error) {
    spinner.fail();
    if (error instanceof LaraApiError) {
      handleLaraApiError(error, Messages.info.translatingText, spinner);
    }
    throw error;
  }
}

async function handleFileMode(options: TranslateOptions): Promise<void> {
  const filePath = options.file!;
  const source = options.source!;
  const target = options.target[0]!;

  const fileType = getFileType(filePath);
  if (!SUPPORTED_FILE_TYPES.includes(fileType)) {
    throw new Error(
      Messages.errors.unsupportedFileType(fileType, SEARCHABLE_EXTENSIONS.join(', '))
    );
  }
  // Only past the check: an unsupported extension is whatever the user named
  // their file, and that is not something to report.
  metrics.setContext({ fileTypes: [fileType] });

  let content: string;
  try {
    content = await readFile(filePath, 'utf8');
  } catch {
    throw new Error(Messages.errors.fileNotFound(filePath));
  }

  const spinner = Ora({
    text: Messages.info.translatingDirectFile(filePath),
    color: 'yellow',
  }).start();

  try {
    const translationService = TranslationService.getInstance();
    const translateOptions = buildTranslateOptions(options);

    const parser = new ParserFactory(filePath);
    const parsed = parser.parse(content, { targetLocale: target, originalContent: content });
    const translatedData: Record<string, unknown> = { ...parsed };

    const translatableEntries: [string, string][] = [];
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value.trim() !== '') {
        translatableEntries.push([key, value]);
      }
    }

    if (translatableEntries.length > 0) {
      const textBlocks: TextBlock[] = translatableEntries.map(([, v]) => ({
        text: v,
        translatable: true,
      }));
      const translations = await translationService.translate(
        textBlocks,
        source,
        target,
        translateOptions
      );
      for (let i = 0; i < translatableEntries.length; i++) {
        translatedData[translatableEntries[i]![0]] =
          translations[i]?.text ?? translatableEntries[i]![1];
      }
    }

    const formatting = detectFormatting(content);
    const result = parser.serialize(translatedData, {
      ...formatting,
      targetLocale: target,
      originalContent: content,
    }) as string;

    spinner.succeed();

    if (options.output) {
      await ensureDirectoryExists(options.output);
      await writeFile(options.output, result);
    } else {
      process.stdout.write(result);
    }
  } catch (error) {
    spinner.fail();
    if (error instanceof LaraApiError) {
      handleLaraApiError(error, Messages.info.translatingDirectFile(filePath), spinner);
    }
    throw error;
  }
}

async function handleFileType(
  fileType: string,
  options: TranslateOptions,
  config: ConfigType
): Promise<boolean> {
  const fileConfig = config.files[fileType]!;
  const sourceLocale = config.locales.source;
  const targetLocales = getTargetLocales(options, config);

  const inputPathsArray = await getInputPaths(fileType, config, options.paths);
  let hasErrors = false;

  for (const inputPath of inputPathsArray) {
    const fileInstructionConfig = fileConfig.fileInstructions.find((fc) => fc.path === inputPath);

    const translationEngine = new TranslationEngine({
      reasoning: options.reasoning,
      reasoningEffort: options.reasoningEffort,
      sourceLocale,
      targetLocales,
      inputPath,
      forceTranslation: options.force,
      lockedKeys: fileConfig.lockedKeys,
      ignoredKeys: fileConfig.ignoredKeys,
      includeKeys: fileConfig.includeKeys,
      projectInstruction: config.project?.instruction,
      fileInstruction: fileInstructionConfig?.instruction,
      fileKeyInstructions: fileInstructionConfig?.keyInstructions || [],
      globalKeyInstructions: fileConfig.keyInstructions,
      translationMemoryIds: config.memories,
      glossaryIds: config.glossaries,
      noTrace: !options.trace || config.noTrace,
      batchSize: config.translation.batchSize,
      // `??`, not `||`: the flag is absent (undefined) or a valid mode, and an
      // explicit --orphan-keys keep must win over a config set to delete.
      orphanKeys: options.orphanKeys ?? config.translation.orphanKeys,
    });

    try {
      await translationEngine.translate();
    } catch (error) {
      // Every branch below either continues with the next file or unwinds with
      // a generic "some files failed", so this is the last place that still
      // holds what actually broke.
      metrics.recordError(error);

      if (error instanceof LaraApiError) {
        // Fatal errors (401, 402/403, quota, 5xx) unwind from here; if this
        // returns, the error was not fatal and the remaining files still run.
        handleLaraApiError(
          error,
          Messages.errors.errorTranslatingFile(inputPath),
          progressWithOra.spinner
        );
        hasErrors = true;
        continue;
      }

      // Plan out of characters delivered as a non-LaraApiError: still show the
      // clean, single-line quota message and stop.
      if (isQuotaError(error)) {
        const quotaMessage = Messages.errors.apiQuotaExceeded(
          Messages.errors.errorTranslatingFile(inputPath),
          getErrorMessage(error)
        );
        progressWithOra.stop(quotaMessage, 'fail');
        throw new HandledExitError(quotaMessage, error);
      }

      const message = getErrorMessage(error);
      const errorMessage = Messages.errors.translatingFile(inputPath, message);
      console.error(errorMessage);
      progressWithOra.stop(errorMessage, 'fail');
      // For non-API errors (including parsing errors), continue processing other files
      // but mark as having errors so the overall result reflects the failure
      hasErrors = true;
      continue;
    }
  }

  return hasErrors;
}

function getTargetLocales(options: TranslateOptions, config: ConfigType): string[] {
  const targetLocales = options.target.length > 0 ? options.target : config.locales.target;

  if (targetLocales.length === 0) {
    throw new Error(Messages.errors.noTargetLocales);
  }

  return targetLocales;
}

async function getInputPaths(
  fileType: string,
  config: ConfigType,
  customPaths?: string[]
): Promise<string[]> {
  const fileConfig = config.files[fileType]!;
  const excludePatterns = fileConfig.exclude.map((key) => picomatch(key));
  const inputPaths: Set<string> = new Set();

  // Use custom paths if provided, otherwise use config paths
  const pathsToProcess = customPaths && customPaths.length > 0 ? customPaths : fileConfig.include;

  for (const includePath of pathsToProcess) {
    // Static path, no need to search for files
    if (!includePath.includes('*')) {
      inputPaths.add(includePath);
      continue;
    }

    // Dynamic path, search for files
    const files = await searchLocalePathsByPattern(includePath);

    files.forEach((file) => {
      if (excludePatterns.some((pattern) => pattern(file))) {
        return;
      }

      inputPaths.add(file);
    });
  }
  return Array.from(inputPaths);
}

async function calculateTotalWork(
  options: TranslateOptions,
  config: ConfigType
): Promise<{ totalElements: number }> {
  const targetLocales = getTargetLocales(options, config);
  let totalElements = 0;

  for (const fileType of Object.keys(config.files)) {
    const inputPaths = await getInputPaths(fileType, config, options.paths);
    totalElements += inputPaths.length * targetLocales.length;
  }

  return { totalElements };
}
