import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { toTypeScript, toDart, toZod, toPascalCase } from '../../../lib/models/index.ts';

export async function getStaticPaths() {
  const samplesDir = path.resolve('src/data/samples');
  const manifestPath = path.resolve('src/data/models-passed.json');

  if (!fs.existsSync(samplesDir) || !fs.existsSync(manifestPath)) {
    return [];
  }

  const passedIds: string[] = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  return passedIds.map((id) => {
    const sampleFile = path.join(samplesDir, `${id}.json`);
    const sample = JSON.parse(fs.readFileSync(sampleFile, 'utf8'));
    const rootName = toPascalCase(id) + 'Response';

    const ts = toTypeScript(sample.data, rootName);
    const dart = toDart(sample.data, rootName);
    const zod = toZod(sample.data, rootName);

    return {
      params: { id },
      props: {
        id,
        trimmed: sample.trimmed ?? false,
        sample_source: sample.source ?? 'github-actions',
        fetched_at: sample.fetched_at ?? new Date().toISOString(),
        sample: JSON.stringify(sample.data, null, 2),
        ts,
        dart,
        zod,
      },
    };
  });
}

export const GET: APIRoute = async ({ props }) => {
  return new Response(JSON.stringify(props, null, 2), {
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

