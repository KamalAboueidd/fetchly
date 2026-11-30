export interface StdinAnalysis {
  required: boolean;
  expectedCount: number;
  minCount: number;
  labels: string[];
  hasLoopInput: boolean;
  promptText: string;
}

function stripComments(code: string, lang: string): string {
  if (lang === 'python') {
    return code.replace(/#.*$/gm, '');
  }
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

/**
 * Analyzes source code across C, C++, Java, and Python to estimate
 * how many stdin inputs the program expects and their variable names.
 */
export function analyzeExpectedStdin(code: string, lang: string): StdinAnalysis {
  const clean = stripComments(code, lang);
  const labels: string[] = [];
  let expectedCount = 0;

  if (lang === 'cpp' || lang === 'c') {
    // 1. C++ cin >> a >> b ...
    const cinStatements = clean.match(/\b(?:std::)?cin\s*(?:>>\s*[^;]+)+;/g) || [];
    for (const stmt of cinStatements) {
      const parts = stmt.split('>>').slice(1);
      for (const rawPart of parts) {
        const cleaned = rawPart.replace(/;/g, '').trim();
        if (cleaned) {
          expectedCount++;
          const varMatch = cleaned.match(/^[A-Za-z_]\w*(?:\[[^\]]+\])?/);
          if (varMatch) labels.push(varMatch[0]);
        }
      }
    }

    // 2. C++ getline(cin, var)
    const getlineMatches = clean.match(/\b(?:std::)?getline\s*\(\s*(?:std::)?cin\s*,\s*([A-Za-z_]\w*)/g) || [];
    for (const gm of getlineMatches) {
      expectedCount++;
      const m = gm.match(/,\s*([A-Za-z_]\w*)/);
      if (m) labels.push(m[1]);
    }

    // 3. C/C++ scanf("...", &a, &b)
    const scanfRegex = /\bscanf\s*\(\s*"((?:[^"\\]|\\.)*)"\s*((?:,\s*[^)]+)*)\)/g;
    let scanfMatch: RegExpExecArray | null;
    while ((scanfMatch = scanfRegex.exec(clean)) !== null) {
      const fmt = scanfMatch[1].replace(/%%/g, '');
      const specifiers = fmt.match(/%(?!\*)[\d.*hlLjzt]*[diuoxXfFeEgGaAcspn\[]/g) || [];
      expectedCount += specifiers.length;
      const argsStr = scanfMatch[2] || '';
      const argVars = argsStr
        .split(',')
        .map((s) => s.trim().replace(/^&/, ''))
        .filter(Boolean);
      for (const v of argVars) {
        const vm = v.match(/^[A-Za-z_]\w*/);
        if (vm) labels.push(vm[0]);
      }
    }

    // 4. C fgets / gets
    const fgetsMatches = clean.match(/\b(?:fgets|gets)\s*\(\s*([A-Za-z_]\w*)/g) || [];
    for (const fm of fgetsMatches) {
      // Only count stdin fgets or gets
      if (fm.startsWith('gets') || clean.includes('stdin')) {
        expectedCount++;
        const m = fm.match(/\(\s*([A-Za-z_]\w*)/);
        if (m) labels.push(m[1]);
      }
    }
  } else if (lang === 'java') {
    const hasScannerOrReader = /\b(Scanner|System\.in|BufferedReader)\b/.test(clean);
    if (!hasScannerOrReader) {
      return { required: false, expectedCount: 0, minCount: 0, labels: [], hasLoopInput: false, promptText: '' };
    }
    const readCalls = clean.match(/\.\s*(?:next(?:Int|Long|Double|Float|Boolean|Byte|Short|Line)?|readLine)\s*\(/g) || [];
    expectedCount = readCalls.length;
    // Also try to capture LHS variable names like `int n = sc.nextInt();`
    const assignRegex = /\b([A-Za-z_]\w*)\s*=\s*[A-Za-z_]\w*\s*\.\s*(?:next(?:Int|Long|Double|Float|Boolean|Byte|Short|Line)?|readLine)\s*\(/g;
    let am: RegExpExecArray | null;
    while ((am = assignRegex.exec(clean)) !== null) {
      labels.push(am[1]);
    }
  } else if (lang === 'python') {
    const lines = clean.split('\n');
    for (const line of lines) {
      if (!/\binput\s*\(/.test(line)) continue;
      // e.g. a, b = map(int, input().split()) or a, b = input().split()
      const multiAssign = line.match(/^\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)+)\s*=.*input\s*\(.*\)\.split\s*\(/);
      if (multiAssign) {
        const vars = multiAssign[1].split(',').map((s) => s.trim()).filter(Boolean);
        expectedCount += vars.length;
        labels.push(...vars);
      } else {
        const singleAssign = line.match(/^\s*([A-Za-z_]\w*)\s*=.*input\s*\(/);
        expectedCount += 1;
        if (singleAssign) labels.push(singleAssign[1]);
      }
    }
  }

  if (expectedCount === 0) {
    const fallbackRequired =
      lang === 'java'
        ? /\b(Scanner|System\.in|BufferedReader)\b/.test(clean)
        : lang === 'python'
        ? /\binput\s*\(/.test(clean)
        : /\b(scanf|cin|getline|gets|fgets)\b/.test(clean);
    if (!fallbackRequired) {
      return { required: false, expectedCount: 0, minCount: 0, labels: [], hasLoopInput: false, promptText: '' };
    }
    expectedCount = 1;
  }

  // Detect whether an input call sits inside a loop (for / while)
  const hasLoopInput =
    lang === 'python'
      ? /(?:for|while)\s+[^\n]*:\s*\n(?:[ \t]+[^\n]*\n)*?[ \t]+[^\n]*\binput\s*\(/.test(clean)
      : /(?:for|while)\s*\([^)]*\)\s*\{[^}]*\b(?:cin|scanf|getline|gets|fgets|next(?:Int|Long|Double|Float|Line)?|readLine)\b/.test(clean);

  const uniqueLabels = labels.slice(0, 6);
  const labelHint = uniqueLabels.length > 0 ? ` (${uniqueLabels.join(', ')})` : '';
  const minCount = hasLoopInput ? 1 : expectedCount;

  let promptText = 'Input:';
  if (hasLoopInput) {
    promptText = `Input (loop detected — enter all values separated by spaces or new lines):`;
  } else if (expectedCount > 1) {
    promptText = `Input (expects ${expectedCount} values${labelHint}, space or newline separated):`;
  } else if (uniqueLabels.length === 1) {
    promptText = `Input (${uniqueLabels[0]}):`;
  }

  return {
    required: true,
    expectedCount,
    minCount,
    labels: uniqueLabels,
    hasLoopInput,
    promptText,
  };
}
