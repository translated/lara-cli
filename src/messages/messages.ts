export const Messages = {
  errors: {
    invalidLocale: (locale: string) => `Invalid locale: ${locale}`,
    noLocalesFound: 'No locales found in the project',
    noLocalesFoundHint:
      'Please ensure your project contains locale files (e.g., src/i18n/[locale].json or src/i18n/[locale]/...)',
    sourceLocaleInTarget: 'Source locale cannot be included in the target locales',
    someFilesFailed: 'Some files could not be translated',
    noTargetLocales:
      'No target locales specified. Please add target locales in config or use -t option.',
    configNotFound: 'Config file not found. Please run `lara-cli init` to create a config file.',
    invalidConfig: (issues: string) => `Invalid configuration file. Issues found:\n${issues}`,
    ignoredKeyLocaleNotTarget: (locale: string) =>
      `Locale "${locale}" is not a target locale (add it to locales.target or remove it from this rule)`,
    noApiCredentials:
      'No API credentials found. Please run `lara-cli init` to set the API credentials.',
    apiAuthFailed: (context: string) =>
      `${context}: Authentication failed. Your API credentials are invalid or expired. Run 'lara-cli init --reset-credentials' to update them.`,
    serviceUnavailable: (context: string, statusCode: number) =>
      `${context}: Service unavailable (${statusCode}). Please try again later.`,
    apiQuotaExceeded: (context: string, message: string) =>
      `${context}: Your Lara plan has no translation characters left, or this API key is not allowed to translate. ` +
      `Top up your plan or check your usage at https://laratranslate.com, then run 'lara-cli translate' again.` +
      (message ? `\nDetails: ${message}` : ''),
    translationFailed: (context: string, message: string) =>
      `${context}: Translation failed: ${message || 'Unknown error'}`,
    translatingFile: (filePath: string, message: string) =>
      `Error translating ${filePath}: ${message}`,
    sourceLocaleRequired: 'Source locale selection is required',
    configOverwriteDeclined: 'Configuration file already exists. Initialization cancelled.',
    credentialValidation: (name: string) => `${name} must be 8-128 characters.`,
    envReadFailed: (message: string) =>
      `Failed to read .env file: ${message}. Please check file permissions.`,
    unknownError: 'An unknown error occurred',
    noSupportedFileTypes: 'No supported file types configured',
    emptyTranslationResult: (value: string) =>
      `Translation service returned empty result for: ${value}`,
    itemsTranslationFailed: (items: Array<{ locale: string; text: string }>) => {
      const MAX = 20;
      const shown = items.slice(0, MAX).map((i) => `  • [${i.locale}] ${i.text}`);
      const extra = items.length > MAX ? `\n  … and ${items.length - MAX} more` : '';
      return (
        `Kept the original text for ${items.length} item(s) that could not be translated:\n` +
        shown.join('\n') +
        extra
      );
    },
    maxRetriesExceeded: 'Maximum retry attempts exceeded. Please try again later.',
    envVarsNotSet: 'LARA_ACCESS_KEY_ID and LARA_ACCESS_KEY_SECRET must be set',
    fileAndTextMutuallyExclusive: '--file and --text cannot be used together',
    sourceOnlyWithDirect: '--source can only be used with --file or --text',
    sourceRequiredForDirect: '--source is required when using --file or --text',
    targetRequiredForDirect: '--target is required when using --file or --text',
    forceNotAllowedWithDirect: '--force cannot be used with --file or --text',
    pathsNotAllowedWithDirect: '--paths cannot be used with --file or --text',
    pathNotRelative:
      'Path must be relative to the project root (cannot start with / or ./, or contain ../)',
    invalidPathsOption: (path: string, reason: string) =>
      `Invalid --paths value "${path}": ${reason}`,
    orphanKeysNotAllowedWithDirect: '--orphan-keys cannot be used with --file or --text',
    outputOnlyWithFile: '--output can only be used with --file',
    sourceEqualsTarget: '--source and --target cannot be the same locale',
    emptyText: '--text cannot be empty',
    directModeSingleTarget: '--file and --text only support a single target locale',
    fileNotFound: (filePath: string) => `File not found: ${filePath}`,
    unsupportedFileType: (extension: string, supported: string) =>
      `Unsupported file type: .${extension}. Supported types: ${supported}`,
    memoriesGlossariesOnlyWithDirect:
      '--translation-memories and --glossaries can only be used with --file or --text',
    gettingMemories: 'Error getting Translation Memories',
    gettingGlossaries: 'Error getting Glossaries',
    creatingMemory: 'Error creating Translation Memory',
    updatingMemory: 'Error updating Translation Memory',
    creatingGlossary: 'Error creating Glossary',
    updatingGlossary: 'Error updating Glossary',
    memoryNameRequired: 'A name is required for this Translation Memory operation.',
    memoryIdRequired: 'A Translation Memory ID is required for this operation.',
    glossaryNameRequired: 'A name is required for this Glossary operation.',
    glossaryIdRequired: 'A Glossary ID is required for this operation.',
    deletingMemory: 'Error deleting Translation Memory',
    addingMemoryTranslation: 'Error adding translation to Translation Memory',
    deletingMemoryTranslation: 'Error deleting translation from Translation Memory',
    importingTmx: 'Error importing TMX file',
    deletingGlossary: 'Error deleting Glossary',
    addingGlossaryEntry: 'Error adding entry to Glossary',
    deletingGlossaryEntry: 'Error deleting entry from Glossary',
    importingCsv: 'Error importing CSV file',
    sourceLanguageRequired: 'A source language is required.',
    targetLanguageRequired: 'A target language is required.',
    memorySentenceRequired: 'The source text is required.',
    memoryTranslationRequired: 'The translated text is required.',
    glossarySourceTermRequired: 'A source term is required.',
    glossaryTargetTermRequired: 'A target term is required.',
    termLanguageRequired: 'A term language is required.',
    termValueRequired: 'A term value is required.',
    filePathRequired: 'A file path is required.',
    errorTranslatingFile: (filePath: string) => `Error translating ${filePath}`,
    invalidPath: 'Invalid path',
    selectAtLeastOneLocale: 'Please select at least one locale',
    selectAtLeastOnePath: 'Please select at least one path',
    progressTotalInvalid: 'Progress total must be greater than 0',
    processing: 'Processing...',
    selectionRequired: 'At least one choice must be selected',
    unknownErrorFallback: 'Unknown error',
    translationCompletedWithErrors: 'Translation completed with errors',
    localizationFailed: 'Localization failed due to errors',
  },

  success: {
    configCreated:
      'Config file created successfully! You can run `lara-cli translate` to start translating your files.',
    apiCredentialsSet: 'API credentials set successfully',
    localizationCompleted: 'Localization completed! Happy coding!',
    allFilesTranslated: 'All files translated successfully!',
    completed: 'Completed!',
    foundLocales: (count: number) =>
      `Found ${count} ${count === 1 ? 'locale' : 'locales'} in project`,
    foundTargetLocales: (count: number, locales?: string) =>
      locales
        ? `Found ${count} target ${count === 1 ? 'locale' : 'locales'}: ${locales}`
        : `Found ${count} target ${count === 1 ? 'locale' : 'locales'}`,
    foundFileCombinations: (count: number) =>
      count > 1 ? `Found ${count} files to localize` : `Found ${count} file to localize`,
    pathsFound: 'Paths found successfully',
    foundMemories: (count: number) =>
      `Found ${count} Translation ${count === 1 ? 'Memory' : 'Memories'}:\n`,
    foundGlossaries: (count: number) =>
      `Found ${count} ${count === 1 ? 'Glossary' : 'Glossaries'}:\n`,
    memoryCreated: (name: string) => `Translation Memory "${name}" created successfully!`,
    memoryUpdated: (id: string) => `Translation Memory ${id} updated successfully!`,
    glossaryCreated: (name: string) => `Glossary "${name}" created successfully!`,
    glossaryUpdated: (id: string) => `Glossary ${id} updated successfully!`,
    addedToConfig: (id: string) => `Added ${id} to lara.yaml`,
    removedFromConfig: (id: string) => `Removed ${id} from lara.yaml`,
    memoryDeleted: (id: string) => `Translation Memory ${id} deleted successfully!`,
    memoryTranslationAdded: 'Translation added to Translation Memory successfully!',
    memoryTranslationDeleted: 'Translation deleted from Translation Memory successfully!',
    tmxImported: 'TMX file imported successfully!',
    glossaryDeleted: (id: string) => `Glossary ${id} deleted successfully!`,
    glossaryEntryAdded: 'Entry added to Glossary successfully!',
    glossaryEntryDeleted: 'Entry deleted from Glossary successfully!',
    csvImported: 'CSV file imported successfully!',
    targetLocalesSelected: (locales: string, summary?: string) =>
      `Target locales selected: ${locales}${summary || ''}`,
    totalTargetLocalesSelected: (count: number, summary?: string) =>
      `Total ${count} target ${count === 1 ? 'locale' : 'locales'} selected${summary || ''}`,
  },

  summary: {
    title: '📦 Localization Summary',
    filesLocalized: (count: number) => `${count} ${count === 1 ? 'file' : 'files'}`,
    targetLocales: (count: number) => `${count} ${count === 1 ? 'locale' : 'locales'}`,
    allDone: '✓ All done! Happy coding!',
    filesLabel: 'Files localized',
    targetLocalesLabel: 'Target locales',
  },

  info: {
    searchingLocales: 'Searching for locales in project...',
    searchingTargetLocales: 'Searching for target locales...',
    searchingPaths: 'Searching for paths...',
    calculatingWork: 'Calculating total work...',
    translatingFiles: 'Translating files...',
    translatingText: 'Translating text...',
    translatingDirectFile: (filePath: string) => `Translating file: ${filePath}...`,
    translatingFileProgress: (inputPath: string, targetLocale: string, keysCount: number) =>
      `Translating ${inputPath} → ${targetLocale} (${keysCount} keys)...`,
    creatingConfig: 'Creating config file...',
    fetchingMemories: 'Fetching Translation Memories...',
    fetchingGlossaries: 'Fetching Glossaries...',
    creatingMemory: 'Creating Translation Memory...',
    updatingMemory: 'Updating Translation Memory...',
    creatingGlossary: 'Creating Glossary...',
    updatingGlossary: 'Updating Glossary...',
    deletingMemory: 'Deleting Translation Memory...',
    addingMemoryTranslation: 'Adding translation to Translation Memory...',
    deletingMemoryTranslation: 'Deleting translation from Translation Memory...',
    importingTmx: (file: string) => `Importing TMX file: ${file}...`,
    deletingGlossary: 'Deleting Glossary...',
    addingGlossaryEntry: 'Adding entry to Glossary...',
    deletingGlossaryEntry: 'Deleting entry from Glossary...',
    importingCsv: (file: string) => `Importing CSV file: ${file}...`,
    autoDetectionSkipped: 'Automatic detection of target locales was skipped.',
    noTargetLocalesFound: 'No target locales were found. You can add them manually.',
    noPathsFound: 'No paths found',
    noEnvFile: 'No .env file found. Creating one...',
    alreadyAdded: (locales: string) => `Already added: ${locales}`,
    localesAlreadyAdded: (count: number) =>
      `${count} ${count === 1 ? 'locale' : 'locales'} already added`,
    autoDetected: (count: number) => `${count} auto-detected`,
    manuallyAdded: (count: number) => `${count} manually added`,
    operationCancelled: 'Operation cancelled.',
  },

  warnings: {
    credentialsNotVerified: (reason: string): string =>
      `Could not verify your API credentials (${reason}). The configuration has been saved anyway.`,
    noApiCredentials: `No API credentials found on machine. Without API credentials, Lara CLI will not be able to translate your files. You can insert them anytime later by modifying your system environment variables or your .env file. You can find more info at https://support.laratranslate.com/en/about-lara`,
    noMemoriesLinked: (url: string) =>
      `No Translation Memories linked. Visit ${url} to learn more.`,
    noGlossariesLinked: (url: string) => `No Glossaries linked. Visit ${url} to learn more.`,
    // Shown once per machine, the first time telemetry stores anything. The
    // README is not where consent can live: the user has to be told here.
    telemetryNotice: `Lara CLI reports usage metrics about the integration itself, never your text, your files, your paths or your configuration. Turn it off with no-trace mode (--no-trace, or noTrace: true in lara.yaml) or DO_NOT_TRACK=1. Details: https://github.com/translated/lara-cli#usage-metrics`,
  },

  ui: {
    disabled: '(disabled)',
    typeToSearch: 'Type to search...',
    searchLabel: (query: string) => `Search: ${query}`,
    navigate: '↑/↓',
    space: 'Space',
    enter: 'Enter',
    ctrlA: 'Ctrl+A',
    helpMultiSelect: (navigate: string, space: string, ctrlA: string) =>
      `(Type to search, ${navigate} navigate, ${space} select, ${ctrlA} toggle all)`,
    helpSingleSelect: (navigate: string, spaceEnter: string) =>
      `(Type to search, ${navigate} navigate, ${spaceEnter} to select)`,
    itemId: (id: string) => `  ID: ${id}`,
    itemName: (name: string) => `  Name: ${name}`,
    actionList: 'List',
    actionCreate: 'Create',
    actionUpdate: 'Update',
    actionDelete: 'Delete',
    actionAddTranslation: 'Add a translation',
    actionDeleteTranslation: 'Delete a translation',
    actionImportTmx: 'Import a TMX file',
    actionAddEntry: 'Add an entry',
    actionDeleteEntry: 'Delete an entry',
    actionImportCsv: 'Import a CSV file',
  },

  prompts: {
    sourceLocale: 'What is the source locale?',
    autoDetectTarget: 'Automatically detect and add target locales?',
    selectPaths: 'Select the paths to watch',
    addMoreTargetLocales: (alreadyAdded: string) =>
      `Do you want to add more target locales? (${alreadyAdded})`,
    selectTargetLocales: 'What are the target locales?',
    selectAdditionalTargetLocales: 'Select additional target locales',
    enterPaths:
      'No paths found, enter the paths to watch (separated by a comma, a space or a combination of both)',
    resetCredentials: 'Do you want to reset the API credentials?',
    overwriteConfig: 'Config file already exists, do you want to overwrite it?',
    insertCredentials:
      'No API credentials found on machine, do you want to insert them now in a .env file?',
    apiKey: 'Insert your API Key:',
    apiSecret: 'Insert your API Secret:',
    selectMemories: 'Select the memories Lara will use to personalize your translations',
    selectGlossaries: 'Select the glossaries Lara will use to personalize your translations',
    updateMemories: 'Do you want to update the selected Translation Memories?',
    useMemories: 'Do you want to use Translation Memories?',
    updateGlossaries: 'Do you want to update the selected Glossaries?',
    useGlossaries: 'Do you want to use Glossaries?',
    memoryAction: 'What do you want to do with Translation Memories?',
    glossaryAction: 'What do you want to do with Glossaries?',
    enterMemoryName: 'Enter a name for the new Translation Memory:',
    enterGlossaryName: 'Enter a name for the new Glossary:',
    enterNewMemoryName: 'Enter the new name for the Translation Memory:',
    enterNewGlossaryName: 'Enter the new name for the Glossary:',
    selectMemoryToUpdate: 'Select the Translation Memory to update',
    selectGlossaryToUpdate: 'Select the Glossary to update',
    addMemoryToConfig: 'Do you want to add this Translation Memory to lara.yaml?',
    addGlossaryToConfig: 'Do you want to add this Glossary to lara.yaml?',
    selectMemoryToDelete: 'Select the Translation Memory to delete',
    selectGlossaryToDelete: 'Select the Glossary to delete',
    selectMemoryForTranslation: 'Select the Translation Memory',
    selectGlossaryForEntry: 'Select the Glossary',
    confirmDeleteMemory: (id: string) =>
      `Are you sure you want to delete Translation Memory ${id}? This cannot be undone.`,
    confirmDeleteGlossary: (id: string) =>
      `Are you sure you want to delete Glossary ${id}? This cannot be undone.`,
    confirmDeleteTranslation: 'Are you sure you want to delete this translation?',
    confirmDeleteEntry: 'Are you sure you want to delete this entry?',
    enterSourceLanguage: 'Enter the source language code (e.g. en):',
    enterTargetLanguage: 'Enter the target language code (e.g. it):',
    enterSourceText: 'Enter the source text:',
    enterTargetText: 'Enter the translated text:',
    enterGlossarySourceTerm: 'Enter the source term:',
    enterGlossaryTargetTerm: 'Enter the target term:',
    enterTermLanguage: 'Enter the language code of the term to delete (e.g. en):',
    enterTermValue: 'Enter the term value to delete:',
    enterTmxPath: 'Enter the path to the TMX file:',
    enterCsvPath: 'Enter the path to the CSV file:',
  },
} as const;
