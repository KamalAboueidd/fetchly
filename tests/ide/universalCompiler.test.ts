import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateSourceSyntax, executeUniversalLanguage } from '../../src/components/ide/runtimes/universalCompiler';
import type { ExecutionContext } from '../../src/components/ide/runtimes/types';

describe('IDE Universal Compiler (C / C++ / Java)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('allows valid C++ code with else, inline apostrophe comments, and multi-line statements', () => {
    const validCpp = `
      #include <iostream>
      using namespace std;
      int main() {
        // don't reject apostrophes in comments
        int x = 5;
        if (x > 2) {
          cout << "ok" << "\\n";
        }
        else
          cout << "no";
        return 0;
      }
    `;
    expect(validateSourceSyntax(validCpp, 'main.cpp', 'cpp')).toBeNull();
  });

  it('rejects C/C++ missing main() and stray Arabic tokens outside strings', () => {
    expect(validateSourceSyntax('int foo() { return 1; }', 'main.cpp', 'cpp')?.message).toContain('main');
    expect(validateSourceSyntax('int main() { خطأ; return 0; }', 'main.cpp', 'cpp')?.message).toContain('syntax error');
  });

  it('executes C++ via mocked Compiler Explorer API and logs stdout', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          code: 0,
          stdout: [{ text: '   *' }, { text: '  ***' }],
          stderr: [],
          buildResult: { code: 0, stderr: [] },
        }),
      })
    );

    const logs: string[] = [];
    const ctx: ExecutionContext = {
      entryFile: {
        id: 'f1',
        name: 'main.cpp',
        language: 'cpp',
        content: '#include <iostream>\nint main() { std::cout << "hi"; return 0; }',
      },
      files: [],
      onLog: (_lvl, msg) => logs.push(msg),
      onStatusChange: vi.fn(),
    };

    const result = await executeUniversalLanguage(ctx);
    expect(result.success).toBe(true);
    expect(logs).toEqual(['   *', '  ***']);
  });
});
