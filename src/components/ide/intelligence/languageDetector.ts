import type { SupportedLanguage } from '../types';

export interface LanguageInfo {
  id: SupportedLanguage;
  name: string;
  extensions: string[];
  monacoId: string;
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { id: 'javascript', name: 'JavaScript', extensions: ['js', 'mjs', 'cjs'], monacoId: 'javascript' },
  { id: 'typescript', name: 'TypeScript', extensions: ['ts', 'tsx'], monacoId: 'typescript' },
  { id: 'html', name: 'HTML', extensions: ['html', 'htm'], monacoId: 'html' },
  { id: 'css', name: 'CSS', extensions: ['css'], monacoId: 'css' },
  { id: 'json', name: 'JSON', extensions: ['json'], monacoId: 'json' },
  { id: 'python', name: 'Python', extensions: ['py', 'pyw'], monacoId: 'python' },
  { id: 'cpp', name: 'C++', extensions: ['cpp', 'cc', 'cxx', 'hpp', 'h', 'hh'], monacoId: 'cpp' },
  { id: 'c', name: 'C', extensions: ['c'], monacoId: 'c' },
  { id: 'java', name: 'Java', extensions: ['java'], monacoId: 'java' },
  { id: 'csharp', name: 'C#', extensions: ['cs'], monacoId: 'csharp' },
  { id: 'go', name: 'Go', extensions: ['go'], monacoId: 'go' },
  { id: 'rust', name: 'Rust', extensions: ['rs'], monacoId: 'rust' },
  { id: 'dart', name: 'Dart', extensions: ['dart'], monacoId: 'dart' },
  { id: 'php', name: 'PHP', extensions: ['php', 'phtml'], monacoId: 'php' },
  { id: 'ruby', name: 'Ruby', extensions: ['rb'], monacoId: 'ruby' },
  { id: 'plaintext', name: 'Plain Text', extensions: ['txt'], monacoId: 'plaintext' },
];

export function detectLanguageFromFilename(filename: string): SupportedLanguage {
  const parts = filename.split('.');
  if (parts.length > 1) {
    const ext = parts.pop()?.toLowerCase();
    for (const lang of SUPPORTED_LANGUAGES) {
      if (lang.extensions.includes(ext || '')) {
        return lang.id;
      }
    }
  }
  return 'plaintext';
}

export function detectLanguageFromContent(content: string): SupportedLanguage {
  const trimmed = content.trim();
  if (trimmed.startsWith('#!/usr/bin/env python') || trimmed.startsWith('#!/bin/python')) return 'python';
  if (trimmed.startsWith('#!/usr/bin/env node') || trimmed.startsWith('#!/bin/node')) return 'javascript';
  if (trimmed.startsWith('#!/usr/bin/env ruby')) return 'ruby';
  if (trimmed.startsWith('#!/usr/bin/env php') || trimmed.startsWith('<?php')) return 'php';

  if (trimmed.startsWith('<!DOCTYPE html') || trimmed.startsWith('<html')) return 'html';
  if (/^(\s*#include\s+<iostream>|\s*using\s+namespace\s+std;)/m.test(trimmed)) return 'cpp';
  if (/^(\s*#include\s+<stdio\.h>|\s*int\s+main\s*\()/m.test(trimmed)) return 'c';
  if (/^(\s*public\s+class\s+|\s*package\s+[a-z0-9_.]+;)/m.test(trimmed)) return 'java';
  if (/^(\s*using\s+System;|\s*namespace\s+[A-Za-z0-9_.]+)/m.test(trimmed)) return 'csharp';
  if (/^(\s*package\s+main\b|\s*func\s+main\s*\()/m.test(trimmed)) return 'go';
  if (/^(\s*fn\s+main\s*\(|\s*use\s+std::)/m.test(trimmed)) return 'rust';
  if (/^(\s*void\s+main\s*\(|\s*import\s+'package:)/m.test(trimmed)) return 'dart';
  if (/^(\s*def\s+[a-zA-Z0-9_]+\s*\(|\s*import\s+[a-zA-Z0-9_]+|\s*from\s+[a-zA-Z0-9_]+\s+import)/m.test(trimmed)) return 'python';

  return 'plaintext';
}
