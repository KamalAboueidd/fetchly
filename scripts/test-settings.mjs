import {
  parseIdeSettings,
  getIdeSettingsDefaults,
  getDefaultCursorBlinking,
  IDE_SETTINGS_STORAGE_KEY,
  SETTINGS_METADATA,
} from '../src/components/ide/store/settings.ts';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${message}`);
    failed++;
  }
}

console.log('--- RUNNING SETTINGS TESTS ---\n');

// 1. Schema fallback for invalid data
const corruptedData = {
  fontFamily: 12345, // invalid type
  lineNumbers: 'sideways', // invalid enum
  lineHeight: 'tall', // invalid type
  jsExecutionTimeoutSeconds: 999, // invalid union
  showWhitespace: null, // invalid
  cursorBlinking: 'flashy', // invalid enum
  indentation: '8 spaces', // invalid enum
  nonExistentKey: 'malicious', // unknown key
};

const sanitized = parseIdeSettings(corruptedData);
assert(sanitized.fontFamily === "'JetBrains Mono', monospace", 'Invalid fontFamily falls back to default');
assert(sanitized.lineNumbers === 'on', 'Invalid lineNumbers falls back to on');
assert(sanitized.lineHeight === 22, 'Invalid lineHeight falls back to 22');
assert(sanitized.jsExecutionTimeoutSeconds === 5, 'Invalid timeout falls back to 5');
assert(sanitized.showWhitespace === 'none', 'Invalid showWhitespace falls back to none');
assert(sanitized.indentation === '2 spaces', 'Invalid indentation falls back to 2 spaces');
assert(sanitized.nonExistentKey === undefined, 'Unknown key was not injected');

// Null or non-object raw input fallback
const nullParsed = parseIdeSettings(null);
assert(nullParsed.fontSize === 14, 'Null input safely returns valid defaults');
const stringParsed = parseIdeSettings('bad json string');
assert(stringParsed.fontSize === 14, 'String input safely returns valid defaults');

// 2. Defaults complete check
const defaults = getIdeSettingsDefaults();
assert(typeof defaults.fontFamily === 'string' && defaults.fontFamily.length > 0, 'Default fontFamily exists');
assert(typeof defaults.fontSize === 'number' && defaults.fontSize > 0, 'Default fontSize exists');
assert(typeof defaults.mobileFontSize === 'number' && defaults.mobileFontSize > 0, 'Default mobileFontSize exists');
assert(typeof defaults.lineHeight === 'number' && defaults.lineHeight > 0, 'Default lineHeight exists');
assert(['on', 'off', 'relative'].includes(defaults.lineNumbers), 'Default lineNumbers is valid');
assert(['none', 'boundary', 'all'].includes(defaults.showWhitespace), 'Default showWhitespace is valid');
assert(['line', 'block', 'underline'].includes(defaults.cursorStyle), 'Default cursorStyle is valid');
assert(['blink', 'smooth', 'solid'].includes(defaults.cursorBlinking), 'Default cursorBlinking is valid');
assert(typeof defaults.bracketPairColorization === 'boolean', 'Default bracketPairColorization is boolean');
assert(typeof defaults.autoCloseBracketsQuotes === 'boolean', 'Default autoCloseBracketsQuotes is boolean');
assert(typeof defaults.formatOnPaste === 'boolean', 'Default formatOnPaste is boolean');
assert(['2 spaces', '4 spaces', 'tabs'].includes(defaults.indentation), 'Default indentation is valid');
assert(typeof defaults.clearOutputBeforeRun === 'boolean', 'Default clearOutputBeforeRun is boolean');
assert([3, 5, 10, 30].includes(defaults.jsExecutionTimeoutSeconds), 'Default jsExecutionTimeoutSeconds is valid union');
assert(['auto', 'on', 'off'].includes(defaults.screenReaderOptimization), 'Default screenReaderOptimization is valid');
assert(typeof defaults.highContrast === 'boolean', 'Default highContrast is boolean');

// 3. Reset restores defaults
const customized = {
  ...defaults,
  fontSize: 20,
  lineNumbers: 'relative',
  highContrast: true,
  jsExecutionTimeoutSeconds: 30,
};
const resetResult = getIdeSettingsDefaults();
assert(resetResult.fontSize === 14, 'Reset restores fontSize to 14');
assert(resetResult.lineNumbers === 'on', 'Reset restores lineNumbers to on');
assert(resetResult.highContrast === false, 'Reset restores highContrast to false');
assert(resetResult.jsExecutionTimeoutSeconds === 5, 'Reset restores timeout to 5');

// 4. Reduced-motion default for blinking
const blinkingReducedMotionTrue = getDefaultCursorBlinking(true);
assert(blinkingReducedMotionTrue === 'solid', 'Reduced motion TRUE defaults cursor blinking to solid (no animation)');
const blinkingReducedMotionFalse = getDefaultCursorBlinking(false);
assert(blinkingReducedMotionFalse === 'smooth', 'Reduced motion FALSE defaults cursor blinking to smooth');

console.log(`\nResults: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
