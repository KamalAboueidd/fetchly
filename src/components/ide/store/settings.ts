import { z } from 'zod';

export const IDE_SETTINGS_STORAGE_KEY = 'fetchly-ide-settings-v1';

export type FontFamilyOption =
  | "'JetBrains Mono', monospace"
  | "'Fira Code', monospace"
  | "'Consolas', monospace"
  | "'Courier New', monospace"
  | 'monospace';

export type LineNumbersOption = 'on' | 'off' | 'relative';
export type ShowWhitespaceOption = 'none' | 'boundary' | 'all';
export type CursorStyleOption = 'line' | 'block' | 'underline';
export type CursorBlinkingOption = 'blink' | 'smooth' | 'solid';
export type IndentationOption = '2 spaces' | '4 spaces' | 'tabs';
export type JsTimeoutOption = 3 | 5 | 10 | 30;
export type ScreenReaderOption = 'auto' | 'on' | 'off';

export interface IdeSettings {
  // Appearance
  fontFamily: FontFamilyOption;
  fontSize: number;
  mobileFontSize: number;
  lineHeight: number;
  lineNumbers: LineNumbersOption;
  showWhitespace: ShowWhitespaceOption;
  cursorStyle: CursorStyleOption;
  cursorBlinking: CursorBlinkingOption;
  bracketPairColorization: boolean;

  // Behavior
  autoCloseBracketsQuotes: boolean;
  formatOnPaste: boolean;
  indentation: IndentationOption;

  // Run
  clearOutputBeforeRun: boolean;
  jsExecutionTimeoutSeconds: JsTimeoutOption;

  // Accessibility
  screenReaderOptimization: ScreenReaderOption;
  highContrast: boolean;

  // Compatibility & general
  tabSize: number;
  minimap: boolean;
  wordWrap: 'on' | 'off';
  autoRun: boolean;
  formatOnSave: boolean;
}

export function getDefaultCursorBlinking(prefersReducedMotion?: boolean): CursorBlinkingOption {
  if (typeof prefersReducedMotion === 'boolean') {
    return prefersReducedMotion ? 'solid' : 'smooth';
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'solid' : 'smooth';
    } catch {
      return 'smooth';
    }
  }
  return 'smooth';
}

export function createIdeSettingsSchema(prefersReducedMotion?: boolean) {
  const defaultBlink = getDefaultCursorBlinking(prefersReducedMotion);

  return z.object({
    fontFamily: z
      .enum([
        "'JetBrains Mono', monospace",
        "'Fira Code', monospace",
        "'Consolas', monospace",
        "'Courier New', monospace",
        'monospace',
      ])
      .catch("'JetBrains Mono', monospace"),
    fontSize: z.number().min(10).max(32).catch(14),
    mobileFontSize: z.number().min(10).max(24).catch(12),
    lineHeight: z.number().min(16).max(40).catch(22),
    lineNumbers: z.enum(['on', 'off', 'relative']).catch('on'),
    showWhitespace: z.enum(['none', 'boundary', 'all']).catch('none'),
    cursorStyle: z.enum(['line', 'block', 'underline']).catch('line'),
    cursorBlinking: z.enum(['blink', 'smooth', 'solid']).catch(defaultBlink),
    bracketPairColorization: z.boolean().catch(true),

    autoCloseBracketsQuotes: z.boolean().catch(true),
    formatOnPaste: z.boolean().catch(false),
    indentation: z.enum(['2 spaces', '4 spaces', 'tabs']).catch('2 spaces'),

    clearOutputBeforeRun: z.boolean().catch(true),
    jsExecutionTimeoutSeconds: z.union([z.literal(3), z.literal(5), z.literal(10), z.literal(30)]).catch(5),

    screenReaderOptimization: z.enum(['auto', 'on', 'off']).catch('auto'),
    highContrast: z.boolean().catch(false),

    tabSize: z.number().catch(2),
    minimap: z.boolean().catch(false),
    wordWrap: z.enum(['on', 'off']).catch('on'),
    autoRun: z.boolean().catch(false),
    formatOnSave: z.boolean().catch(true),
  });
}

export function getIdeSettingsDefaults(prefersReducedMotion?: boolean): IdeSettings {
  const defaultBlink = getDefaultCursorBlinking(prefersReducedMotion);
  return {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 14,
    mobileFontSize: 12,
    lineHeight: 22,
    lineNumbers: 'on',
    showWhitespace: 'none',
    cursorStyle: 'line',
    cursorBlinking: defaultBlink,
    bracketPairColorization: true,

    autoCloseBracketsQuotes: true,
    formatOnPaste: false,
    indentation: '2 spaces',

    clearOutputBeforeRun: true,
    jsExecutionTimeoutSeconds: 5,

    screenReaderOptimization: 'auto',
    highContrast: false,

    tabSize: 2,
    minimap: false,
    wordWrap: 'on',
    autoRun: false,
    formatOnSave: true,
  };
}

export function parseIdeSettings(raw: unknown, prefersReducedMotion?: boolean): IdeSettings {
  const schema = createIdeSettingsSchema(prefersReducedMotion);
  const defaults = getIdeSettingsDefaults(prefersReducedMotion);

  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  try {
    const result = schema.parse(raw);
    // sync tabSize from indentation
    const tabSize = result.indentation === '4 spaces' ? 4 : 2;
    return {
      ...result,
      tabSize,
    };
  } catch {
    return defaults;
  }
}

export function loadIdeSettings(): IdeSettings {
  if (typeof window === 'undefined') {
    return getIdeSettingsDefaults();
  }
  try {
    const saved = localStorage.getItem(IDE_SETTINGS_STORAGE_KEY);
    if (!saved) return getIdeSettingsDefaults();
    const parsed = JSON.parse(saved);
    return parseIdeSettings(parsed);
  } catch {
    return getIdeSettingsDefaults();
  }
}

export function saveIdeSettings(settings: IdeSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(IDE_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export interface SettingMetadataItem {
  section: 'Appearance' | 'Behavior' | 'Run' | 'Accessibility';
  key: keyof IdeSettings;
  label: string;
  description: string;
  options: string[];
  default: string;
}

export const SETTINGS_METADATA: SettingMetadataItem[] = [
  // Appearance
  {
    section: 'Appearance',
    key: 'fontFamily',
    label: 'Font family',
    description: 'Monospace typeface used across the code editor (bundled and system fonts)',
    options: ["'JetBrains Mono', monospace", "'Fira Code', monospace", "'Consolas', monospace", "'Courier New', monospace", 'monospace'],
    default: "'JetBrains Mono', monospace",
  },
  {
    section: 'Appearance',
    key: 'lineHeight',
    label: 'Line height',
    description: 'Vertical line height spacing for code lines in pixels',
    options: ['20', '22', '24', '28'],
    default: '22',
  },
  {
    section: 'Appearance',
    key: 'lineNumbers',
    label: 'Line numbers',
    description: 'Display line numbers along the editor gutter',
    options: ['on', 'off', 'relative'],
    default: 'on',
  },
  {
    section: 'Appearance',
    key: 'showWhitespace',
    label: 'Show whitespace',
    description: 'Render visible glyphs for space and tab characters',
    options: ['none', 'boundary', 'all'],
    default: 'none',
  },
  {
    section: 'Appearance',
    key: 'cursorStyle',
    label: 'Cursor style',
    description: 'Visual shape of the editor insertion cursor',
    options: ['line', 'block', 'underline'],
    default: 'line',
  },
  {
    section: 'Appearance',
    key: 'cursorBlinking',
    label: 'Cursor blinking',
    description: 'Animation behavior for the editor cursor (solid when reduced motion is preferred)',
    options: ['blink', 'smooth', 'solid'],
    default: 'smooth (solid if reduced motion)',
  },
  {
    section: 'Appearance',
    key: 'bracketPairColorization',
    label: 'Bracket pair colorization',
    description: 'Colorize matching pairs of brackets with unique colors',
    options: ['true', 'false'],
    default: 'true',
  },

  // Behavior
  {
    section: 'Behavior',
    key: 'autoCloseBracketsQuotes',
    label: 'Auto-close brackets and quotes',
    description: 'Automatically insert closing brackets and quotes when typing',
    options: ['true', 'false'],
    default: 'true',
  },
  {
    section: 'Behavior',
    key: 'formatOnPaste',
    label: 'Format on paste',
    description: 'Automatically format pasted code blocks according to indentation rules',
    options: ['true', 'false'],
    default: 'false',
  },
  {
    section: 'Behavior',
    key: 'indentation',
    label: 'Indentation with tabs',
    description: 'Indentation mode and width for new lines and tab key presses',
    options: ['2 spaces', '4 spaces', 'tabs'],
    default: '2 spaces',
  },
  {
    section: 'Behavior',
    key: 'mobileFontSize',
    label: 'Mobile font size',
    description: 'Editor font size applied on mobile screens under 768px',
    options: ['12', '13', '14', '15', '16'],
    default: '12',
  },

  // Run
  {
    section: 'Run',
    key: 'clearOutputBeforeRun',
    label: 'Clear output before run',
    description: 'Erase previous console output when executing a new program',
    options: ['true', 'false'],
    default: 'true',
  },
  {
    section: 'Run',
    key: 'jsExecutionTimeoutSeconds',
    label: 'JavaScript run timeout',
    description: 'Maximum time in seconds allowed before terminating long-running scripts via watchdog',
    options: ['3', '5', '10', '30'],
    default: '5',
  },

  // Accessibility
  {
    section: 'Accessibility',
    key: 'screenReaderOptimization',
    label: 'Screen reader optimization',
    description: 'Configure editor navigation and focus for assistive technologies',
    options: ['auto', 'on', 'off'],
    default: 'auto',
  },
  {
    section: 'Accessibility',
    key: 'highContrast',
    label: 'High contrast theme',
    description: 'Increase border and text contrast for improved legibility',
    options: ['true', 'false'],
    default: 'false',
  },
];
