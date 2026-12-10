export type SnippetLang = 'js' | 'curl' | 'python' | 'dart';

export function generateCodeSnippet(
  lang: SnippetLang,
  url: string,
  method: string,
  production = false
): string {
  const cleanMethod = (method || 'GET').toUpperCase();
  const safeUrl = url || 'https://api.example.com';

  if (!production) {
    switch (lang) {
      case 'curl':
        return `curl -X ${cleanMethod} "${safeUrl}"`;
      case 'python':
        return `import requests\n\nresponse = requests.${cleanMethod.toLowerCase()}("${safeUrl}")\ndata = response.json()\nprint(data)`;
      case 'dart':
        return `import 'package:http/http.dart' as http;\nimport 'dart:convert';\n\nfinal res = await http.${cleanMethod.toLowerCase()}(Uri.parse('${safeUrl}'));\nif (res.statusCode == 200) {\n  final data = jsonDecode(res.body);\n  print(data);\n}`;
      case 'js':
      default:
        return `const res = await fetch("${safeUrl}");\nif (!res.ok) {\n  throw new Error(\`HTTP error \${res.status}\`);\n}\nconst data = await res.json();\nconsole.log(data);`;
    }
  }

  // Production-hardened snippets with timeout, exponential backoff retries & typed error handling
  switch (lang) {
    case 'curl':
      return [
        `curl --fail --silent --show-error \\`,
        `  --request ${cleanMethod} \\`,
        `  --max-time 10 \\`,
        `  --retry 3 --retry-delay 1 --retry-all-errors \\`,
        `  -H "Accept: application/json" \\`,
        `  "${safeUrl}"`,
      ].join('\n');

    case 'python':
      return [
        'import time',
        'import requests',
        '',
        `URL = "${safeUrl}"`,
        '',
        'def fetch_with_retry(url: str, retries: int = 3, timeout: int = 10):',
        '    last_err = None',
        '    for attempt in range(retries):',
        '        try:',
        `            res = requests.${cleanMethod.toLowerCase()}(url, headers={"Accept": "application/json"}, timeout=timeout)`,
        '            res.raise_for_status()',
        '            return res.json()',
        '        except requests.RequestException as err:',
        '            last_err = err',
        '            if attempt < retries - 1:',
        '                time.sleep(0.5 * (2 ** attempt))',
        '    raise RuntimeError(f"Request failed after {retries} attempts: {last_err}")',
        '',
        'data = fetch_with_retry(URL)',
        'print(data)',
      ].join('\n');

    case 'dart':
      return [
        "import 'dart:async';",
        "import 'dart:convert';",
        "import 'package:http/http.dart' as http;",
        '',
        'Future<dynamic> fetchWithRetry(String url, {int retries = 3}) async {',
        '  Object? lastError;',
        '  for (var attempt = 0; attempt < retries; attempt++) {',
        '    try {',
        `      final res = await http.${cleanMethod.toLowerCase()}(`,
        '        Uri.parse(url),',
        "        headers: {'Accept': 'application/json'},",
        '      ).timeout(const Duration(seconds: 10));',
        '',
        '      if (res.statusCode >= 200 && res.statusCode < 300) {',
        '        return jsonDecode(res.body);',
        '      }',
        "      throw Exception('HTTP ${res.statusCode}: ${res.reasonPhrase}');",
        '    } catch (err) {',
        '      lastError = err;',
        '      if (attempt < retries - 1) {',
        '        await Future.delayed(Duration(milliseconds: 500 * (1 << attempt)));',
        '      }',
        '    }',
        '  }',
        "  throw Exception('Failed after $retries attempts: $lastError');",
        '}',
        '',
        `final data = await fetchWithRetry('${safeUrl}');`,
      ].join('\n');

    case 'js':
    default:
      return [
        'async function fetchWithRetry(url, { retries = 3, timeoutMs = 10000 } = {}) {',
        '  let lastError;',
        '  for (let attempt = 0; attempt < retries; attempt++) {',
        '    const controller = new AbortController();',
        '    const timer = setTimeout(() => controller.abort(), timeoutMs);',
        '    try {',
        '      const res = await fetch(url, {',
        `        method: '${cleanMethod}',`,
        "        headers: { Accept: 'application/json' },",
        '        signal: controller.signal,',
        '      });',
        '      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);',
        '      return await res.json();',
        '    } catch (err) {',
        '      lastError = err;',
        '      if (attempt < retries - 1) {',
        '        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));',
        '      }',
        '    } finally {',
        '      clearTimeout(timer);',
        '    }',
        '  }',
        '  throw new Error(`Request failed after ${retries} attempts: ${lastError?.message || lastError}`);',
        '}',
        '',
        `const data = await fetchWithRetry("${safeUrl}");`,
        'console.log(data);',
      ].join('\n');
  }
}
