import { describe, it, expect } from 'vitest';
import { generateCodeSnippet } from '../../src/components/explorer/snippetGenerator';

describe('snippetGenerator', () => {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=31.2&longitude=29.9';

  it('generates minimal snippets in simple mode', () => {
    expect(generateCodeSnippet('js', url, 'GET', false)).toContain('await fetch(');
    expect(generateCodeSnippet('js', url, 'GET', false)).not.toContain('AbortController');
    expect(generateCodeSnippet('curl', url, 'GET', false)).toBe(`curl -X GET "${url}"`);
    expect(generateCodeSnippet('python', url, 'GET', false)).toContain('requests.get');
    expect(generateCodeSnippet('dart', url, 'GET', false)).toContain('http.get');
  });

  it('generates timeout and retry logic in production mode for all languages', () => {
    const js = generateCodeSnippet('js', url, 'GET', true);
    expect(js).toContain('AbortController');
    expect(js).toContain('retries = 3');

    const curl = generateCodeSnippet('curl', url, 'GET', true);
    expect(curl).toContain('--max-time 10');
    expect(curl).toContain('--retry 3');

    const py = generateCodeSnippet('python', url, 'GET', true);
    expect(py).toContain('fetch_with_retry');
    expect(py).toContain('raise_for_status');

    const dart = generateCodeSnippet('dart', url, 'GET', true);
    expect(dart).toContain('.timeout(const Duration(seconds: 10))');
    expect(dart).toContain('fetchWithRetry');
  });
});
