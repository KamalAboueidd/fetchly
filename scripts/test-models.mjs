import { readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { z } from 'zod';
import { toTypeScript, toDart, toZod, toPascalCase } from '../src/lib/models/index.ts';

const SAMPLES_DIR = 'src/data/samples';
const PASSED_MANIFEST = 'src/data/models-passed.json';

function checkTypeScript(tsCode, rootName, data) {
  const sourceText = `
${tsCode}
const _sampleData: ${rootName} = ${JSON.stringify(data)};
`;
  const fileName = 'test.ts';
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest);
  const defaultHost = ts.createCompilerHost({ noEmit: true, skipLibCheck: true });
  const host = {
    ...defaultHost,
    getSourceFile: (name, ver) => (name === fileName ? sourceFile : defaultHost.getSourceFile(name, ver)),
    writeFile: () => {},
  };
  const program = ts.createProgram([fileName], { noEmit: true, skipLibCheck: true }, host);
  const diags = ts.getPreEmitDiagnostics(program, sourceFile);
  if (diags.length > 0) {
    const errorMsg = diags.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('; ');
    return { ok: false, error: errorMsg };
  }
  return { ok: true };
}

function checkZod(zodCode, rootName, data) {
  try {
    const cleanCode = zodCode
      .replace(/import\s*\{\s*z\s*\}\s*from\s*['"]zod['"];?/g, '')
      .replace(/export type [^;]+;/g, '')
      .replace(/export const /g, 'const ');

    const fn = new Function('z', `
      ${cleanCode}
      return ${rootName}Schema;
    `);
    const schema = fn(z);
    const parseRes = schema.safeParse(data);
    if (!parseRes.success) {
      return { ok: false, error: JSON.stringify(parseRes.error.issues) };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function main() {
  if (!existsSync(SAMPLES_DIR)) {
    console.error(`Samples directory ${SAMPLES_DIR} not found.`);
    process.exit(1);
  }

  const files = (await readdir(SAMPLES_DIR)).filter((f) => f.endsWith('.json'));
  console.log(`Testing models for ${files.length} samples...\n`);

  const passedIds = [];
  const failedIds = [];

  for (const file of files) {
    const id = file.replace(/\.json$/, '');
    const samplePath = join(SAMPLES_DIR, file);
    const sample = JSON.parse(await readFile(samplePath, 'utf8'));
    const data = sample.data;
    const rootName = toPascalCase(id) + 'Response';

    let tsCode = '';
    let zodCode = '';
    let dartCode = '';

    try {
      tsCode = toTypeScript(data, rootName);
      zodCode = toZod(data, rootName);
      dartCode = toDart(data, rootName);
    } catch (genErr) {
      console.log(`[FAIL] ${id}: Model generation error: ${genErr.message}`);
      failedIds.push({ id, error: genErr.message });
      continue;
    }

    // (1) Check TypeScript
    const tsRes = checkTypeScript(tsCode, rootName, data);
    if (!tsRes.ok) {
      console.log(`[FAIL] ${id}: TypeScript validation error: ${tsRes.error.slice(0, 150)}`);
      failedIds.push({ id, error: 'TypeScript error: ' + tsRes.error.slice(0, 150) });
      continue;
    }

    // (2) Check Zod
    const zodRes = checkZod(zodCode, rootName, data);
    if (!zodRes.ok) {
      console.log(`[FAIL] ${id}: Zod validation error: ${zodRes.error.slice(0, 150)}`);
      failedIds.push({ id, error: 'Zod error: ' + zodRes.error.slice(0, 150) });
      continue;
    }

    // (3) Dart is labeled UNVERIFIED
    console.log(`[PASS] ${id}: TypeScript PASS | Zod PASS | Dart UNVERIFIED`);
    passedIds.push(id);
  }

  // Save passed manifest for build-time static endpoints
  await writeFile(PASSED_MANIFEST, JSON.stringify(passedIds, null, 2), 'utf8');

  console.log(`\n========================================`);
  console.log(`Models test completed:`);
  console.log(`  Passed: ${passedIds.length}`);
  console.log(`  Failed: ${failedIds.length}`);
  console.log(`========================================\n`);

  if (failedIds.length > 0) {
    console.log('Failed IDs:');
    for (const f of failedIds) {
      console.log(` - ${f.id}: ${f.error}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
