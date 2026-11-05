import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { createHighlighter } from 'shiki';
import apisRaw from '../data/fetchly-apis.json';

const OpenMeteoEntrySchema = z.object({
  id: z.literal('open-meteo'),
  category: z.string().min(1, 'Missing category'),
  auth: z.string().min(1, 'Missing auth'),
  cors_expected: z.boolean({ required_error: 'Missing cors_expected' }),
  free_limit: z.string().min(1, 'Missing free_limit'),
  note: z.string().min(1, 'Missing note'),
  test_url: z.string().url('Missing test_url'),
});

export interface StepperCodeCard {
  step: number;
  comment: string;
  codeHtml: string;
}

export interface StepperData {
  cards: StepperCodeCard[];
}

export async function getStepperData(): Promise<StepperData> {
  const openMeteoRaw = (apisRaw as any[]).find((a) => a.id === 'open-meteo');
  if (!openMeteoRaw) {
    throw new Error('Build failed: open-meteo entry is missing from fetchly-apis.json');
  }

  const parsed = OpenMeteoEntrySchema.safeParse(openMeteoRaw);
  if (!parsed.success) {
    const errorDetails = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ');
    throw new Error(`Build failed: Open-Meteo entry missing required field: ${errorDetails}`);
  }

  const api = parsed.data;

  // Check verify-report.json for step 5
  let verifyStatus = 'unverified';
  let verifyLastChecked: string | null = null;

  const verifyReportPath = path.resolve(process.cwd(), 'src/data/verify-report.json');
  if (fs.existsSync(verifyReportPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(verifyReportPath, 'utf-8'));
      const entry = raw['open-meteo'] ?? raw;
      if (entry && typeof entry.status === 'string') {
        verifyStatus = entry.status;
        verifyLastChecked = entry.last_checked ?? null;
      }
    } catch {
      // Fallback per spec
    }
  }

  const highlighter = await createHighlighter({
    themes: ['vitesse-dark'],
    langs: ['yaml', 'bash', 'javascript'],
  });

  // Card 1: id, category, auth
  const code1 = `id: "${api.id}"\ncategory: "${api.category}"\nauth: "${api.auth}"`;
  const codeHtml1 = highlighter.codeToHtml(code1, {
    lang: 'yaml',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  // Card 2: cors_expected, free_limit, note
  const code2 = `cors_expected: ${api.cors_expected}\nfree_limit: "${api.free_limit}"\nnote: "${api.note}"`;
  const codeHtml2 = highlighter.codeToHtml(code2, {
    lang: 'yaml',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  // Card 3: cURL request from test_url
  const code3 = `curl -X GET "${api.test_url}" \\\n  -H "Accept: application/json"`;
  const codeHtml3 = highlighter.codeToHtml(code3, {
    lang: 'bash',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  // Card 4: JavaScript fetch snippet
  const code4 = `const res = await fetch("${api.test_url}");\nconst data = await res.json();\nconsole.log(data);`;
  const codeHtml4 = highlighter.codeToHtml(code4, {
    lang: 'javascript',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  // Card 5: status and last_checked
  const code5 = `status: "${verifyStatus}"\nlast_checked: ${verifyLastChecked ? `"${verifyLastChecked}"` : 'null'}`;
  const codeHtml5 = highlighter.codeToHtml(code5, {
    lang: 'yaml',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  return {
    cards: [
      { step: 1, comment: '# 1. Search', codeHtml: codeHtml1 },
      { step: 2, comment: '# 2. Read the notes', codeHtml: codeHtml2 },
      { step: 3, comment: '# 3. Try it', codeHtml: codeHtml3 },
      { step: 4, comment: '# 4. Copy code', codeHtml: codeHtml4 },
      { step: 5, comment: '# 5. Stay current', codeHtml: codeHtml5 },
    ],
  };
}

