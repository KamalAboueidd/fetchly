import { createHighlighter } from 'shiki';
import apisRaw from '../data/fetchly-apis.json';
import { ApisListSchema, type ApiEntry } from '../types/api';

// Validate APIs list at build time
const apis = ApisListSchema.parse(apisRaw);
const featuredApi = apis.find((api) => api.id === 'open-meteo') ?? apis[0];

export interface CodeSnippet {
  id: 'curl' | 'javascript' | 'react' | 'flutter';
  label: string;
  lang: string;
  code: string;
  highlightedHtml: string;
}

export interface FeaturedCodeData {
  api: ApiEntry;
  snippets: CodeSnippet[];
  responseSample: {
    status: number;
    statusText: string;
    responseTimeMs: number;
    rawJson: string;
    highlightedHtml: string;
  };
}

function generateCurl(api: ApiEntry): string {
  return `curl -X GET "${api.test_url}" \\
  -H "Accept: application/json"`;
}

function generateJavaScript(api: ApiEntry): string {
  return `const res = await fetch("${api.test_url}", {
  headers: { "Accept": "application/json" }
});
const data = await res.json();
console.log(data);`;
}

function generateReact(api: ApiEntry): string {
  return `import { useState, useEffect } from 'react';
export function Weather() {
  const [data, setData] = useState(null);
  useEffect(() => {
    fetch("${api.test_url}")
      .then((res) => res.json())
      .then(setData);
  }, []);
  return <pre>{JSON.stringify(data, null, 2)}</pre>;
}`;
}

function generateFlutter(api: ApiEntry): string {
  return `import 'dart:convert';
import 'package:http/http.dart' as http;
Future<Map<String, dynamic>> fetchForecast() async {
  final url = Uri.parse("${api.test_url}");
  final res = await http.get(url);
  return jsonDecode(res.body);
}`;
}

// TODO: replace with sample from verify-report.json
const responseSampleRaw = JSON.stringify(
  {
    latitude: 52.52,
    longitude: 13.41,
    generationtime_ms: 0.12,
    current_weather: {
      temperature: 18.4,
      windspeed: 12.1,
      weathercode: 1,
      time: "2026-11-05T07:00"
    }
  },
  null,
  2
);

export async function getFeaturedCodeData(): Promise<FeaturedCodeData> {
  const highlighter = await createHighlighter({
    themes: ['vitesse-dark'],
    langs: ['bash', 'javascript', 'tsx', 'dart', 'json'],
  });

  const rawSnippets: { id: CodeSnippet['id']; label: string; lang: string; code: string }[] = [
    { id: 'curl', label: 'cURL', lang: 'bash', code: generateCurl(featuredApi) },
    { id: 'javascript', label: 'JavaScript', lang: 'javascript', code: generateJavaScript(featuredApi) },
    { id: 'react', label: 'React', lang: 'tsx', code: generateReact(featuredApi) },
    { id: 'flutter', label: 'Flutter', lang: 'dart', code: generateFlutter(featuredApi) },
  ];

  const snippets: CodeSnippet[] = rawSnippets.map((s) => ({
    ...s,
    highlightedHtml: highlighter.codeToHtml(s.code, {
      lang: s.lang,
      theme: 'vitesse-dark',
      structure: 'classic',
    }),
  }));

  const responseHighlightedHtml = highlighter.codeToHtml(responseSampleRaw, {
    lang: 'json',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  return {
    api: featuredApi,
    snippets,
    responseSample: {
      status: 200,
      statusText: 'OK',
      responseTimeMs: 142,
      rawJson: responseSampleRaw,
      highlightedHtml: responseHighlightedHtml,
    },
  };
}

