import { describe, it, expect } from 'vitest';
import {
  formatJsonPath,
  nodeMatchesQuery,
  countMatches,
  tryParseJson,
} from '../../src/components/explorer/jsonPathUtils';

describe('jsonPathUtils', () => {
  it('formats dot and bracket paths for JS, Python, and Dart', () => {
    expect(formatJsonPath(['current_weather', 'temperature'], 'js')).toBe(
      'data.current_weather.temperature'
    );
    expect(formatJsonPath(['hourly', 'temperature-2m', 0], 'js')).toBe(
      'data.hourly["temperature-2m"][0]'
    );
    expect(formatJsonPath(['hourly', 'temperature', 0], 'python')).toBe(
      'data["hourly"]["temperature"][0]'
    );
    expect(formatJsonPath(['hourly', 'temperature', 0], 'dart')).toBe(
      "data['hourly']['temperature'][0]"
    );
  });

  it('safely parses valid JSON and rejects HTML or invalid strings', () => {
    expect(tryParseJson('{"ok":true}').ok).toBe(true);
    expect(tryParseJson('[1,2,3]').ok).toBe(true);
    expect(tryParseJson('<html><body>404</body></html>').ok).toBe(false);
    expect(tryParseJson('{broken').ok).toBe(false);
  });

  it('matches and counts nested keys and values', () => {
    const sample = {
      city: 'Alexandria',
      weather: { temperature: 24.6, wind: 14 },
      tags: ['coastal', 'mediterranean'],
    };
    expect(nodeMatchesQuery(null, sample, 'alexandria')).toBe(true);
    expect(nodeMatchesQuery(null, sample, 'temperature')).toBe(true);
    expect(nodeMatchesQuery(null, sample, 'nonexistent')).toBe(false);
    expect(countMatches(sample, '24.6')).toBe(1);
    expect(countMatches(sample, 'coastal')).toBe(1);
  });
});
