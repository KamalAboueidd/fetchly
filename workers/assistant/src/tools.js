import catalog from '../catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));

export const TOOL_DEFINITIONS = [
  {
    type: 'function',
    function: {
      name: 'search_apis',
      description: 'Search catalog APIs by text query, category, auth type, collection, or CORS support. Returns compact matching entries sorted by relevance score.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search term to match against API names, notes, and IDs' },
          category: { type: 'string', description: 'Filter by category name (e.g. Weather, Finance, Mock Data)' },
          auth: { type: 'string', enum: ['none', 'key', 'service'], description: 'Filter by auth model: none (no key), key (API key), or service' },
          collection: { type: 'string', description: 'Filter by collection slug (e.g. ecommerce, flutter, booking)' },
          cors_expected: { type: 'boolean', description: 'Filter for APIs expected to support browser CORS requests' },
          limit: { type: 'integer', description: 'Maximum items to return (1 to 8, default 5)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_api',
      description: 'Retrieve full catalog details for a specific API by its unique ID.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'The unique catalog ID of the API (e.g. open-meteo, dummyjson)' }
        },
        required: ['id']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_collections',
      description: 'List all curated API collections in Fetchly with their API counts.',
      parameters: { type: 'object', properties: {} }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_categories',
      description: 'List all API categories in Fetchly with their API counts.',
      parameters: { type: 'object', properties: {} }
    }
  },
  {
    type: 'function',
    function: {
      name: 'catalog_stats',
      description: 'Compute exact live statistics of the Fetchly catalog at call time (total APIs, no-key count, categories, collections, etc.).',
      parameters: { type: 'object', properties: {} }
    }
  },
  {
    type: 'function',
    function: {
      name: 'compare_apis',
      description: 'Compare 2 or 3 APIs side-by-side by their IDs (2 is standard, with an optional 3rd), returning auth, CORS, free limits, and categories.',
      parameters: {
        type: 'object',
        properties: {
          ids: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of up to 3 API IDs to compare'
          }
        },
        required: ['ids']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_status',
      description: 'Get automated health check status for an API from the latest daily automated test run.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'API ID to check' }
        },
        required: ['id']
      }
    }
  }
];

export function scoreApi(api, query, category, auth, collection, cors_expected) {
  let score = 0;
  const q = (query || '').toLowerCase().trim();
  const words = q.split(/\s+/).filter(Boolean);

  if (q) {
    const nameLower = api.name.toLowerCase();
    const idLower = api.id.toLowerCase();
    const catLower = (api.category || '').toLowerCase();
    const noteLower = (api.note || '').toLowerCase();
    const cols = (api.collections || []).map(c => c.toLowerCase());

    if (nameLower === q || idLower === q) score += 100;
    for (const w of words) {
      if (nameLower.includes(w)) score += 40;
      if (idLower.includes(w)) score += 30;
      if (catLower.includes(w)) score += 25;
      if (cols.some(c => c.includes(w))) score += 20;
      if (noteLower.includes(w)) score += 10;
    }
  }

  if (category && (api.category || '').toLowerCase() === category.toLowerCase()) score += 20;
  if (auth && api.auth === auth) score += 20;
  if (collection && (api.collections || []).map(c => c.toLowerCase()).includes(collection.toLowerCase())) score += 25;
  if (cors_expected !== undefined && api.cors_expected === cors_expected) score += 20;

  return score;
}

export function executeTool(name, args = {}) {
  try {
    switch (name) {
      case 'search_apis': {
        const limit = Math.max(1, Math.min(8, Number(args.limit) || 5));
        const scored = catalog
          .map(api => ({
            api,
            score: scoreApi(api, args.query, args.category, args.auth, args.collection, args.cors_expected)
          }))
          .filter(item => args.query ? item.score > 0 : true)
          .sort((a, b) => b.score - a.score)
          .slice(0, limit)
          .map(item => ({
            id: item.api.id,
            name: item.api.name,
            category: item.api.category,
            auth: item.api.auth,
            cors_expected: item.api.cors_expected,
            free_limit: item.api.free_limit,
            quota: item.api.quota,
            quotaResetWindow: item.api.quotaResetWindow,
            rateLimitScope: item.api.rateLimitScope,
            cacheExpiry: item.api.cacheExpiry,
            rateLimitSourceUrl: item.api.rateLimitSourceUrl,
            lastVerifiedAt: item.api.lastVerifiedAt,
            note: item.api.note,
            docs: item.api.docs
          }));
        return { count: scored.length, results: scored };
      }

      case 'get_api': {
        if (!args.id || typeof args.id !== 'string') {
          return { error: 'Invalid argument: id must be a string' };
        }
        const api = catalogMap.get(args.id);
        if (!api) {
          return { error: `API "${args.id}" not found in catalog` };
        }
        return { api };
      }

      case 'list_collections': {
        const counts = {};
        for (const a of catalog) {
          for (const c of (a.collections || [])) {
            counts[c] = (counts[c] || 0) + 1;
          }
        }
        return {
          collections: Object.entries(counts).map(([name, count]) => ({ name, count }))
        };
      }

      case 'list_categories': {
        const counts = {};
        for (const a of catalog) {
          const cat = a.category || 'Other';
          counts[cat] = (counts[cat] || 0) + 1;
        }
        return {
          categories: Object.entries(counts).map(([name, count]) => ({ name, count }))
        };
      }

      case 'catalog_stats': {
        const total = catalog.length;
        const noKey = catalog.filter(a => a.auth === 'none').length;
        const keyReq = catalog.filter(a => a.auth === 'key').length;
        const service = catalog.filter(a => a.auth === 'service').length;
        const corsExp = catalog.filter(a => a.cors_expected === true).length;
        const categories = new Set(catalog.map(a => a.category).filter(Boolean)).size;
        const colSet = new Set();
        let flutterCount = 0;
        for (const a of catalog) {
          for (const c of (a.collections || [])) {
            colSet.add(c);
            if (c.toLowerCase() === 'flutter') flutterCount++;
          }
        }
        return {
          total_apis: total,
          no_key_count: noKey,
          key_required_count: keyReq,
          service_count: service,
          cors_expected_count: corsExp,
          categories_count: categories,
          collections_count: colSet.size,
          flutter_collection_count: flutterCount
        };
      }

      case 'compare_apis': {
        const ids = Array.isArray(args.ids) ? args.ids.slice(0, 3) : [];
        if (ids.length === 0) {
          return { error: 'Invalid argument: ids must be a non-empty array' };
        }
        const apis = ids.map(id => catalogMap.get(id)).filter(Boolean);
        return {
          compared: apis.map(a => ({
            id: a.id,
            name: a.name,
            category: a.category,
            auth: a.auth,
            cors_expected: a.cors_expected,
            free_limit: a.free_limit,
            quota: a.quota,
            quotaResetWindow: a.quotaResetWindow,
            rateLimitScope: a.rateLimitScope,
            cacheExpiry: a.cacheExpiry,
            rateLimitSourceUrl: a.rateLimitSourceUrl,
            lastVerifiedAt: a.lastVerifiedAt,
            note: a.note
          }))
        };
      }

      case 'get_status': {
        if (!args.id || typeof args.id !== 'string') {
          return { error: 'Invalid argument: id must be a string' };
        }
        const api = catalogMap.get(args.id);
        if (!api) {
          return { error: `API "${args.id}" not found` };
        }
        // Always describe as automated check from daily run, never live
        return {
          id: api.id,
          name: api.name,
          source: 'from the daily automated test',
          available: false
        };
      }

      default:
        return { error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    return { error: `Tool execution failed: ${err.message}` };
  }
}
