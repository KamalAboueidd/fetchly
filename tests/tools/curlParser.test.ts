import { describe, it, expect } from 'vitest';
import { parseCurlCommand, generateCodeFromCurl } from '../../src/components/tools/curlParser';

describe('curlParser', () => {
  it('parses GET cURL with headers', () => {
    const res = parseCurlCommand(
      `curl -X GET "https://api.open-meteo.com/v1/forecast?lat=31.2" -H "Accept: application/json"`
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.method).toBe('GET');
      expect(res.data.url).toBe('https://api.open-meteo.com/v1/forecast?lat=31.2');
      expect(res.data.headers.Accept).toBe('application/json');
      expect(res.data.body).toBeNull();
    }
  });

  it('infers POST when -d payload is present and handles line continuations', () => {
    const res = parseCurlCommand(
      `curl "https://jsonplaceholder.typicode.com/posts" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"Fetchly"}'`
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.method).toBe('POST');
      expect(res.data.body).toBe('{"title":"Fetchly"}');
      expect(res.data.headers['Content-Type']).toBe('application/json');
    }
  });

  it('generates JavaScript, React, Flutter, and Python code from parsed cURL', () => {
    const parsed = parseCurlCommand('curl "https://api.github.com/users/octocat" -H "Accept: application/json"');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(generateCodeFromCurl(parsed.data, 'javascript')).toContain('await fetch("https://api.github.com/users/octocat"');
    expect(generateCodeFromCurl(parsed.data, 'react')).toContain('export function useApiData');
    expect(generateCodeFromCurl(parsed.data, 'flutter')).toContain("package:http/http.dart");
    expect(generateCodeFromCurl(parsed.data, 'python')).toContain('requests.get');
  });

  it('returns clear error when URL is missing', () => {
    const res = parseCurlCommand('curl -X GET');
    expect(res.ok).toBe(false);
  });
});
