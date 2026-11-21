import type { APIRoute } from 'astro';
import { COLLECTIONS } from '../../data/collections';
import apisRaw from '../../data/fetchly-apis.json';
import type { ApiEntry } from '../../types/api';

const allApis = apisRaw as ApiEntry[];

export async function getStaticPaths() {
  return COLLECTIONS.map((col) => ({
    params: { id: col.id },
    props: { col },
  }));
}

export const GET: APIRoute = async ({ props }) => {
  const { col } = props as { col: { id: string; name: string } };

  // Filter APIs belonging to this collection
  const matchingApis = allApis.filter(
    (api) => Array.isArray(api.collections) && api.collections.includes(col.id)
  );

  // Filter only entries with a test_url and testable !== false
  const validApis = matchingApis.filter(
    (api) => Boolean(api.test_url) && api.testable !== false
  );

  const items = validApis.map((api) => {
    // Plain string URL with {KEY} replaced by {{apiKey}}
    const rawUrl = api.test_url || '';
    const url = rawUrl.replace(/\{KEY\}/g, '{{apiKey}}');

    // Headers array from api.headers
    const headers: Array<{ key: string; value: string; type?: string }> = [];
    if (api.headers && typeof api.headers === 'object') {
      for (const [key, val] of Object.entries(api.headers)) {
        headers.push({
          key,
          value: String(val).replace(/\{KEY\}/g, '{{apiKey}}'),
          type: 'text',
        });
      }
    }

    // For keyed APIs with key_in "header", ensure header exists with {{apiKey}}
    if (api.auth !== 'none' && api.key_in === 'header' && api.key_name) {
      const existing = headers.find(
        (h) => h.key.toLowerCase() === api.key_name!.toLowerCase()
      );
      if (existing) {
        existing.value = existing.value.replace(/\{KEY\}/g, '{{apiKey}}');
      } else {
        headers.push({
          key: api.key_name,
          value: '{{apiKey}}',
          type: 'text',
        });
      }
    }

    // Description from note + docs link + key instructions
    const descParts: string[] = [];
    if (api.note) {
      descParts.push(api.note);
    }
    if (api.docs) {
      descParts.push(`Documentation: ${api.docs}`);
    }
    if (api.auth === 'key') {
      const instructions: string[] = [];
      if (api.key_signup_url) {
        instructions.push(`Get API key: ${api.key_signup_url}`);
      }
      if (api.key_in && api.key_name) {
        instructions.push(`Key placement: ${api.key_in} (${api.key_name})`);
      }
      if (instructions.length > 0) {
        descParts.push(`Key instructions:\n${instructions.join('\n')}`);
      }
    }

    return {
      name: api.name,
      request: {
        method: api.method || 'GET',
        header: headers,
        url,
        description: descParts.join('\n\n'),
      },
      response: [],
    };
  });

  const postmanCollection = {
    info: {
      _postman_id: `fetchly-collection-${col.id}`,
      name: `Fetchly - ${col.name}`,
      description: `Curated public API stack for ${col.name}. Verified and maintained by Fetchly (https://fetchly.dev).`,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    variable: [
      {
        key: 'apiKey',
        value: '',
        type: 'string',
        description: 'API Key for authenticated endpoints in this collection',
      },
    ],
    item: items,
  };

  return new Response(JSON.stringify(postmanCollection, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};

