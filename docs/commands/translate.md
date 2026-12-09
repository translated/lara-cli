# Translate Command

The `translate` command processes internationalization files specified in your `lara.yaml` configuration and translates them from the source locale to the target locales.

## Usage

```bash
lara-cli translate [options]
```

## Options

| Option | Description |
|--------|-------------|
| `-t, --target <locales>` | Comma-separated list of target locales to translate to |
| `-p, --paths <paths>` | Comma-separated list of specific file paths to translate (overrides config) |
| `-f, --force` | Force retranslation of all content, even if unchanged |
| `--reasoning` | Use Lara Think; defaults to high effort |
| `--no-reasoning` | Disable Think, overriding project configuration |
| `--reasoning-effort <level>` | Think effort: `low`, `medium`, or `high`; requires Think to be enabled |
| `--no-trace` | Prevent server-side storage of translated content |
| `--orphan-keys <mode>` | `keep` or `delete`. What to do with keys that exist only in target files. Overrides `translation.orphanKeys` in `lara.yaml` for this run. Cannot be combined with `--file` or `--text` |
| `-h, --help` | Display help information |

## Examples

### Translate All Configured Locales

```bash
lara-cli translate
```

Translates content to all target locales specified in your `lara.yaml` configuration file.

### Translate Specific Locales

```bash
lara-cli translate --target "es, fr"
```

### Force Retranslation of All Content

```bash
lara-cli translate --force
```

### Force Translation of a Specific Locale

```bash
lara-cli translate --target "es" --force
```

### Translate Specific Files

```bash
lara-cli translate --paths "src/i18n/[locale]/common.json"
```

### Translate Multiple Specific Files

```bash
lara-cli translate --paths "src/i18n/[locale]/common.json, src/i18n/[locale]/errors.json"
```

### Combine Specific Files and Locales

```bash
lara-cli translate --paths "src/i18n/[locale]/common.json" --target "es, fr"
```

## Prerequisites

Before using the translate command:

1. Initialize your project with `lara-cli init`
2. Configure API credentials in a `.env` file:

   ```
   LARA_ACCESS_KEY_ID=your_access_key_id
   LARA_ACCESS_KEY_SECRET=your_access_key_secret
   ```

3. Create source locale files with content to translate

## Specifying Files to Translate

You can control which files are translated in two ways:

### 1. Configuration File (Default)

By default, the `translate` command processes all files defined in your `lara.yaml` configuration file:

```yaml
files:
  json:
    include:
      - "src/i18n/[locale]/common.json"
      - "src/i18n/[locale]/pages.json"
      - "src/i18n/[locale]/errors.json"
```

### 2. Command-Line Override

Use the `--paths` option to translate specific files, overriding the configuration file:

```bash
lara-cli translate --paths "src/i18n/[locale]/common.json"
```

**Important**: Paths must include the `[locale]` placeholder, just like in the configuration file. They must also be relative to the project root and stay inside it: a path that starts with `/` or `./`, or contains a `..` segment, is rejected.

**Benefits**:

- Translate only the files you're currently working on
- Faster iteration during development
- Reduced API costs by translating only what's needed

## Change Detection

Lara CLI uses checksums to determine what content needs translation:

- **First run**: All content is translated
- **Subsequent runs**: Only changed or new keys are translated
- **Force mode** (`--force`): Retranslates all content, ignoring checksums

When you modify source locale files, the tool automatically detects changes and translates only the updated content. This saves time and API costs by avoiding unnecessary retranslations.

### Keys Only Present in a Target File

Keys that exist in a target locale file but not in the source (for example, translations added manually or entries specific to one locale) are called **orphan keys**. By default they are **preserved** and kept at their original position — never overwritten or removed by translation. A key is only removed from a target when it was previously translated from the source and is then deleted from the source file.

You can change this with `translation.orphanKeys` in `lara.yaml`, or per run with the `--orphan-keys` flag:

```yaml
translation:
  orphanKeys: delete    # keep (default) | delete
```

```bash
lara-cli translate --orphan-keys delete
```

With `delete`, orphan keys are removed so each target file mirrors the source exactly. Keys deleted from the source are still removed in both modes, and non-translatable entries (Android `translatable="false"`, `.xcstrings` `shouldTranslate: false`) are never deleted. See [Orphan Keys](../config/structure.md#orphan-keys) for the full behaviour.

> Notes: for Gettext PO, orphan messages are preserved but their exact interleaving with source messages is approximate. For Xcode `.stringsdict`, an orphan plural entry keeps its full original structure.

### Malformed Files

If a file cannot be parsed (e.g. invalid JSON in a Vue `<i18n>` block, a `.ts`/`.xcstrings` file with a syntax error, or a malformed `.po`), the CLI reports the error and **leaves that file completely unchanged**, then continues with the other files and exits non-zero. It never overwrites or empties a file it could not parse.

### Untranslatable Items

If the translation service cannot translate a single item (for example a bare URL), that one item does **not** abort the whole file. Its original text is kept, every other key is still translated and written, the kept items are listed in the output, and the run exits non-zero. Re-run with `--force` to retry the kept items.

### Plan / Quota Exhausted

If your Lara plan has no translation characters left (or the API key is not allowed to translate), the CLI stops immediately with a clear message telling you to top up your plan or check your usage, rather than retrying or silently leaving files untranslated.

### When to Use Force Mode

Use `--force` when you need to:

- Retranslate content after updating instructions
- Apply new Translation Memories or Glossaries to existing content
- Fix translation errors by regenerating all translations
- Reset translations after configuration changes

## Lara Think

By default, translations use Lara Base. Enable Lara Think for project, text, or file translations:

```bash
lara-cli translate --reasoning --reasoning-effort medium
lara-cli translate --text "Hello" --source en --target it --reasoning
lara-cli translate --file messages.json --source en --target it --reasoning --reasoning-effort low
```

For project translations, save the settings in the existing `translation` section of `lara.yaml`:

```yaml
translation:
  reasoning: true
  reasoningEffort: high
```

- Effort accepts lowercase `low`, `medium`, or `high`. Think defaults to `high` when no effort is specified.
- Explicit CLI flags override project settings. `--no-reasoning` disables Think and discards the inherited effort. An explicitly supplied effort requires Think to be enabled, either with `--reasoning` or in project configuration; `--no-reasoning --reasoning-effort low` is an error.
- Direct `--text` and `--file` modes ignore project translation settings: enable Think with CLI flags.
- Model or effort changes do not invalidate existing translations. Use `--force` to retranslate existing project entries.
- Each Think API request has a 300-second timeout; Base requests retain 30 seconds. Files and target locales use separate requests, and a file may need multiple batches. Each retry has its own timeout, so total run time can be longer. The timeout is automatic and cannot be configured in YAML.
- If the server reports that Think was not applied, the CLI retains the returned translation and prints a warning to stderr without changing stdout or file formats. This alone does not trigger a retry or fail the command.
- When [usage metrics](../../README.md#usage-metrics) are enabled, command metadata records `reasoning`, the requested `reasoningEffort`, and `reasoningFallback: true` if a fallback was reported, without translation content.

See [Lara Think configuration](../config/structure.md#lara-think) for configuration defaults and overrides.

## No-Trace Mode

Use `--no-trace` to prevent the translation API from storing or logging your content server-side. This is useful when translating sensitive or confidential content. A no-trace run is also left out of the CLI's [usage metrics](../../README.md#usage-metrics) entirely.

### Per-Invocation

Pass `--no-trace` to any translate command:

```bash
lara-cli translate --no-trace
lara-cli translate --text "Sensitive data" --source en --target fr --no-trace
lara-cli translate --file "confidential.json" --source en --target de --no-trace
```

### Permanent Configuration

To enable no-trace for all translations in a project, either:

1. Initialize with `--no-trace`:

   ```bash
   lara-cli init --no-trace
   ```

2. Or add it manually to `lara.yaml`:

   ```yaml
   noTrace: true
   ```

When set in the config, all `lara-cli translate` runs will use no-trace mode automatically, and every command run in that project is left out of usage metrics. The `--no-trace` CLI flag always takes precedence over the config value.

## Direct Translation

In addition to config-based translation, the `translate` command supports direct file and text translation. This mode is designed for CI/CD pipelines, scripting, and one-off translations — no `lara.yaml` configuration file is needed.

### Direct Text Translation

Translate a text string directly:

```bash
lara-cli translate --text "Hello, world!" --source en-US --target fr-FR
```

The translated text is printed to stdout, making it easy to pipe into other commands:

```bash
lara-cli translate --text "Welcome" --source en --target es | pbcopy
```

### Direct File Translation

Translate a file directly:

```bash
lara-cli translate --file "/path/to/file.txt" --source en-US --target fr-FR
```

By default, the translated content is printed to stdout. Use `--output` to write to a file:

```bash
lara-cli translate --file "messages.json" --source en --target fr --output "messages-fr.json"
```

#### Structured vs Plain Text Files

Only [supported file formats](../config/formats.md) are accepted (JSON, PO, XML, Markdown, TXT, etc.). Each format is parsed and translated preserving file structure, formatting, and non-string values. For `.txt` files, each non-empty line is translated independently while empty lines are preserved. Unsupported file types (e.g., `.png`, `.csv`) are rejected with an error.

### Direct Translation Options

| Option | Description |
|--------|-------------|
| `--file <path>` | Path to a file to translate directly |
| `--text <string>` | Text string to translate directly |
| `-s, --source <locale>` | Source locale (required with `--file` or `--text`) |
| `-o, --output <path>` | Output file path (only with `--file`) |
| `-m, --translation-memories <ids>` | Translation Memory IDs (comma-separated) |
| `-g, --glossaries <ids>` | Glossary IDs (comma-separated) |
| `--reasoning` | Use Lara Think; defaults to high effort |
| `--no-reasoning` | Disable Lara Think |
| `--reasoning-effort <level>` | `low`, `medium`, or `high`; requires `--reasoning` in direct mode |
| `--no-trace` | Prevent server-side storage of translated content |

### Using Translation Memories & Glossaries

You can use Translation Memories and Glossaries in direct mode by passing their IDs:

```bash
lara-cli translate --text "Hello" --source en --target fr -m "mem_abc123"
lara-cli translate --file "messages.json" --source en --target fr -m "mem_abc,mem_def" -g "gls_xyz"
```

Use `lara-cli memory` and `lara-cli glossary` to list available IDs.

### Differences from Config-Based Mode

| Feature | Config Mode | Direct Mode |
|---------|-------------|-------------|
| Requires `lara.yaml` | Yes | No |
| Change detection (checksums) | Yes | No |
| Locked/ignored keys | Yes | No |
| Translation instructions | Yes | No |
| Multiple target locales per invocation | Yes | No (one at a time) |
| Translation Memories & Glossaries | Yes | Yes |
| Lara Think | CLI flags or `translation` settings in YAML | CLI flags only |

### Prerequisites

Direct translation only requires API credentials. No `lara-cli init` is needed:

```
LARA_ACCESS_KEY_ID=your_access_key_id
LARA_ACCESS_KEY_SECRET=your_access_key_secret
```

Set these as environment variables or in a `.env` file in your working directory.

## Related

- [Configuration Reference](../config/README.md) - Detailed configuration options
