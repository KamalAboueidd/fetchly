import { describe, it, expect } from 'vitest';
import { analyzeExpectedStdin } from '../../src/components/ide/runtimes/stdinAnalyzer';

describe('IDE Stdin Analyzer (C++ / C / Java / Python)', () => {
  it('detects multiple chained C++ cin inputs and extracts variable names', () => {
    const code = `
      #include <iostream>
      using namespace std;
      int main() {
        int k, s;
        cin >> k >> s;
        return 0;
      }
    `;
    const res = analyzeExpectedStdin(code, 'cpp');
    expect(res.required).toBe(true);
    expect(res.expectedCount).toBe(2);
    expect(res.minCount).toBe(2);
    expect(res.labels).toEqual(['k', 's']);
    expect(res.hasLoopInput).toBe(false);
  });

  it('detects C scanf format specifiers and variable names', () => {
    const code = `
      #include <stdio.h>
      int main() {
        int a, b;
        scanf("%d %d", &a, &b);
        return 0;
      }
    `;
    const res = analyzeExpectedStdin(code, 'c');
    expect(res.required).toBe(true);
    expect(res.expectedCount).toBe(2);
    expect(res.labels).toEqual(['a', 'b']);
  });

  it('detects Java Scanner calls', () => {
    const code = `
      import java.util.Scanner;
      public class Main {
        public static void main(String[] args) {
          Scanner sc = new Scanner(System.in);
          int x = sc.nextInt();
          int y = sc.nextInt();
        }
      }
    `;
    const res = analyzeExpectedStdin(code, 'java');
    expect(res.required).toBe(true);
    expect(res.expectedCount).toBe(2);
    expect(res.labels).toEqual(['x', 'y']);
  });

  it('detects Python input().split() unpacking', () => {
    const code = `
a, b = map(int, input().split())
print(a + b)
`;
    const res = analyzeExpectedStdin(code, 'python');
    expect(res.required).toBe(true);
    expect(res.expectedCount).toBe(2);
    expect(res.labels).toEqual(['a', 'b']);
  });

  it('recognizes loop inputs and keeps minCount at 1 to avoid false blocking', () => {
    const code = `
      int main() {
        int x;
        while (cin >> x) {
          cout << x;
        }
      }
    `;
    const res = analyzeExpectedStdin(code, 'cpp');
    expect(res.required).toBe(true);
    expect(res.minCount).toBe(1);
  });
});
