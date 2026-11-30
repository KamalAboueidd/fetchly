import { describe, it, expect } from 'vitest';
import {
  toTypeScript,
  toZod,
  toDart,
  sanitizeDartIdentifier,
} from '../../src/lib/models/index';

describe('Explorer Deterministic Model Generators (TS / Zod / Dart)', () => {
  const samplePayload = {
    id: 42,
    city_name: 'Alexandria',
    temperature: 26.5,
    is_active: true,
    tags: ['coastal', 'mediterranean'],
    meta: {
      timezone: 'Africa/Cairo',
    },
  };

  it('generates valid TypeScript interfaces for nested JSON', () => {
    const ts = toTypeScript(samplePayload, 'WeatherResponse');
    expect(ts).toContain('export interface WeatherResponse');
    expect(ts).toContain('city_name: string;');
    expect(ts).toContain('temperature: number;');
    expect(ts).toContain('is_active: boolean;');
    expect(ts).toContain('tags: string[];');
  });

  it('generates Zod schemas with nested objects and arrays', () => {
    const zodCode = toZod(samplePayload, 'WeatherResponse');
    expect(zodCode).toContain('import { z } from "zod";');
    expect(zodCode).toContain('export const WeatherResponseSchema = z.object(');
    expect(zodCode).toContain('z.string()');
    expect(zodCode).toContain('z.number()');
    expect(zodCode).toContain('z.boolean()');
  });

  it('generates Dart classes with fromJson factory and safe identifiers', () => {
    expect(sanitizeDartIdentifier('class')).toBe('classValue');
    expect(sanitizeDartIdentifier('city_name')).toBe('cityName');

    const dart = toDart(samplePayload, 'WeatherResponse');
    expect(dart).toContain('class WeatherResponse');
    expect(dart).toContain('factory WeatherResponse.fromJson(Map<String, dynamic> json)');
    expect(dart).toContain('final String? cityName;');
    expect(dart).toContain('final double? temperature;');
  });
});
