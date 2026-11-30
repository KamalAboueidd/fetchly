import { describe, it, expect, vi } from 'vitest';
import { jsRuntimeAdapter } from '../../src/components/ide/runtimes/jsRuntime';
import { tsRuntimeAdapter } from '../../src/components/ide/runtimes/tsRuntime';
import type { ExecutionContext } from '../../src/components/ide/runtimes/types';

describe('IDE JS & TS Runtimes', () => {
  it('reports JS syntax errors with line number without executing', async () => {
    const logs: string[] = [];
    const ctx: ExecutionContext = {
      entryFile: {
        id: 'js1',
        name: 'app.js',
        language: 'javascript',
        content: 'const x = 1;\nconst y = (;\nconsole.log(x);',
      },
      files: [],
      onLog: (_lvl, msg) => logs.push(msg),
      onStatusChange: vi.fn(),
    };

    const res = await jsRuntimeAdapter.execute(ctx);
    expect(res.success).toBe(false);
    expect(res.error).toContain('SyntaxError');
    expect(logs[0]).toContain('app.js:');
  });

  it('transpiles TypeScript without breaking object literal values like { a: 1, b: true }', async () => {
    const ctx: ExecutionContext = {
      entryFile: {
        id: 'ts1',
        name: 'app.ts',
        language: 'typescript',
        content: `
          import React from 'react';
          const cfg = { a: 1, b: true };
          const greet = (name: string): string => name;
        `,
      },
      files: [],
      onLog: vi.fn(),
      onStatusChange: vi.fn(),
    };

    const res = await tsRuntimeAdapter.execute(ctx);
    expect(res.success).toBe(true);
    expect(res.previewSrcDoc).toContain('const cfg = { a: 1, b: true };');
    expect(res.previewSrcDoc).toContain('const greet = (name)=> name;');
  });
});
