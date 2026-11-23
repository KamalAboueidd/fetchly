import type { ProjectTemplate } from '../types';

export const IDE_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'web-starter',
    name: 'Vanilla Web Sandbox',
    description: 'HTML5, Modern CSS & ES6 JavaScript live sandbox',
    category: 'Web',
    mainLanguage: 'html',
    defaultEntryFile: 'index.html',
    files: [
      {
        id: 'file-index-html',
        name: 'index.html',
        path: '/index.html',
        language: 'html',
        content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Fetchly Live Sandbox</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <div class="app-container">
    <header class="header">
      <div class="brand">
        <span class="badge">SANDBOX</span>
        <h1>Fetchly Web Sandbox</h1>
      </div>
      <p class="subtitle">Live responsive execution environment with zero setup.</p>
    </header>

    <main class="content">
      <div class="card">
        <h3>Interactive Counter</h3>
        <p>Testing real DOM event listeners and state.</p>
        <div class="counter-box">
          <span id="counter" class="count">0</span>
          <div class="btn-group">
            <button id="decrement-btn">-</button>
            <button id="reset-btn">Reset</button>
            <button id="increment-btn">+</button>
          </div>
        </div>
      </div>

      <div class="card">
        <h3>Public API Integration</h3>
        <p>Triggering live asynchronous fetch queries.</p>
        <button id="fetch-btn" class="primary-btn">Fetch Live Data</button>
        <div id="api-output" class="output-box hidden">Loading...</div>
      </div>
    </main>
  </div>

  <script src="script.js"></script>
</body>
</html>`
      },
      {
        id: 'file-style-css',
        name: 'style.css',
        path: '/style.css',
        language: 'css',
        content: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #080808;
  color: #f4f4f5;
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
}

.app-container {
  width: 100%;
  max-width: 540px;
  background: #111111;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  padding: 28px;
}

.header {
  margin-bottom: 24px;
}

.badge {
  display: inline-block;
  background: rgba(242, 72, 27, 0.14);
  color: #f2481b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  padding: 3px 8px;
  border-radius: 4px;
  margin-bottom: 8px;
}

h1 {
  font-size: 24px;
  font-weight: 700;
  color: #ffffff;
}

.subtitle {
  color: #8b8f9e;
  font-size: 13px;
  margin-top: 4px;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  background: #171717;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 16px;
}

.card h3 {
  font-size: 15px;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 4px;
}

.card p {
  font-size: 12px;
  color: #8b8f9e;
  margin-bottom: 14px;
}

.counter-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.count {
  font-size: 28px;
  font-weight: 700;
  color: #f2481b;
  font-mono: monospace;
}

.btn-group {
  display: flex;
  gap: 8px;
}

button {
  background: #222222;
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}

button:hover {
  background: #2a2a2a;
}

.primary-btn {
  width: 100%;
  background: #f2481b;
  border-color: #f2481b;
  color: #ffffff;
}

.primary-btn:hover {
  background: #d83a12;
}

.output-box {
  margin-top: 12px;
  background: #0a0a0a;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 12px;
  font-family: monospace;
  font-size: 12px;
  color: #a1a1aa;
  max-height: 140px;
  overflow-y: auto;
}

.hidden {
  display: none;
}`
      },
      {
        id: 'file-script-js',
        name: 'script.js',
        path: '/script.js',
        language: 'javascript',
        content: `// Client-side interactions
let count = 0;
const countEl = document.getElementById('counter');

document.getElementById('increment-btn').addEventListener('click', () => {
  count++;
  countEl.textContent = count;
  console.log('[Event] Counter incremented:', count);
});

document.getElementById('decrement-btn').addEventListener('click', () => {
  count--;
  countEl.textContent = count;
  console.log('[Event] Counter decremented:', count);
});

document.getElementById('reset-btn').addEventListener('click', () => {
  count = 0;
  countEl.textContent = count;
  console.log('[Event] Counter reset to 0');
});

// Live API fetching demonstration
document.getElementById('fetch-btn').addEventListener('click', async () => {
  const output = document.getElementById('api-output');
  output.classList.remove('hidden');
  output.textContent = 'Querying Open-Meteo Weather API...';
  console.log('[API] Sending fetch request...');

  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=30.0444&longitude=31.2357&current_weather=true');
    const data = await res.json();
    console.log('[API] Received payload:', data);
    
    const weather = data.current_weather;
    output.innerHTML = \`<strong>Live Cairo Weather:</strong><br/>Temp: \${weather.temperature}°C<br/>Wind: \${weather.windspeed} km/h<br/>Code: \${weather.weathercode}\`;
  } catch (err) {
    console.error('[API] Request failed:', err.message);
    output.textContent = 'Error: ' + err.message;
  }
});

console.info('Fetchly Sandbox script initialized successfully.');`
      }
    ]
  },
  {
    id: 'python-data',
    name: 'Python Data & Logic',
    description: 'Real in-browser Python runtime powered by WebAssembly (Pyodide)',
    category: 'Backend',
    mainLanguage: 'python',
    defaultEntryFile: 'main.py',
    files: [
      {
        id: 'file-main-py',
        name: 'main.py',
        path: '/main.py',
        language: 'python',
        content: `# Python in-browser runtime via WebAssembly
import math
import json

print("=== Fetchly Python Sandbox ===")
print("Executing standard library calculations...")

def calculate_stats(numbers):
    n = len(numbers)
    mean = sum(numbers) / n
    variance = sum((x - mean) ** 2 for x in numbers) / n
    std_dev = math.sqrt(variance)
    return {
        "count": n,
        "mean": round(mean, 2),
        "std_dev": round(std_dev, 2),
        "min": min(numbers),
        "max": max(numbers)
    }

sample_data = [14, 28, 42, 56, 70, 84, 98, 112]
results = calculate_stats(sample_data)

print("\\nStatistical Analysis Output:")
print(json.dumps(results, indent=2))

print("\\nPrime Number Verification:")
def is_prime(num):
    if num < 2:
        return False
    for i in range(2, int(math.isqrt(num)) + 1):
        if num % i == 0:
            return False
    return True

primes = [x for x in range(1, 50) if is_prime(x)]
print(f"Primes up to 50: {primes}")
print("\\nExecution finished with exit code 0.")`
      }
    ]
  },
  {
    id: 'typescript-core',
    name: 'TypeScript Algorithm Engine',
    description: 'Typed TypeScript with full IntelliSense and diagnostics',
    category: 'Fullstack',
    mainLanguage: 'typescript',
    defaultEntryFile: 'index.ts',
    files: [
      {
        id: 'file-index-ts',
        name: 'index.ts',
        path: '/index.ts',
        language: 'typescript',
        content: `// Strict TypeScript Environment
interface EndpointRecord {
  id: string;
  name: string;
  category: string;
  responseTimeMs: number;
  corsVerified: boolean;
}

class ApiHealthMonitor {
  private records: EndpointRecord[] = [];

  public register(endpoint: EndpointRecord): void {
    this.records.push(endpoint);
    console.log(\`[Registry] Added \${endpoint.name} (\${endpoint.category})\`);
  }

  public getSummary(): { total: number; averageLatency: number } {
    const total = this.records.length;
    const latencySum = this.records.reduce((acc, r) => acc + r.responseTimeMs, 0);
    return {
      total,
      averageLatency: total > 0 ? Math.round(latencySum / total) : 0,
    };
  }
}

const monitor = new ApiHealthMonitor();

monitor.register({
  id: 'open-meteo',
  name: 'Open-Meteo Forecast',
  category: 'Weather',
  responseTimeMs: 84,
  corsVerified: true,
});

monitor.register({
  id: 'dummyjson',
  name: 'DummyJSON Storefront',
  category: 'E-Commerce',
  responseTimeMs: 120,
  corsVerified: true,
});

console.log('Health Monitor Stats:', monitor.getSummary());`
      }
    ]
  },
  {
    id: 'dart-flutter',
    name: 'Dart & Flutter Models',
    description: 'Dart data models, serialization, and asynchronous HTTP patterns',
    category: 'Mobile',
    mainLanguage: 'dart',
    defaultEntryFile: 'main.dart',
    files: [
      {
        id: 'file-main-dart',
        name: 'main.dart',
        path: '/main.dart',
        language: 'dart',
        content: `// Flutter Dart Sandbox Model & Service
import 'dart:convert';

class UserProfile {
  final int id;
  final String username;
  final String email;
  final bool isVerified;

  UserProfile({
    required this.id,
    required this.username,
    required this.email,
    required this.isVerified,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: json['id'] as int,
      username: json['username'] as String,
      email: json['email'] as String,
      isVerified: json['isVerified'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'username': username,
    'email': email,
    'isVerified': isVerified,
  };
}

void main() {
  print('=== Dart Flutter Model Testing ===');
  
  final mockPayload = {
    'id': 101,
    'username': 'kamalaboueidd',
    'email': 'developer@fetchly.dev',
    'isVerified': true,
  };

  final user = UserProfile.fromJson(mockPayload);
  print('Decoded User: \${user.username} <\${user.email}>');
  print('Serialization verify: \${jsonEncode(user.toJson())}');
  print('Dart runtime initialized.');
}`
      }
    ]
  },
  {
    id: 'rust-basic',
    name: 'Rust Systems Algorithm',
    description: 'Rust structured code, traits, and memory ownership modeling',
    category: 'Systems',
    mainLanguage: 'rust',
    defaultEntryFile: 'main.rs',
    files: [
      {
        id: 'file-main-rs',
        name: 'main.rs',
        path: '/main.rs',
        language: 'rust',
        content: `// Rust Systems Programming
fn main() {
    println!("=== Fetchly Rust Sandbox ===");
    
    let mut numbers = vec![64, 34, 25, 12, 22, 11, 90];
    println!("Unsorted array: {:?}", numbers);
    
    bubble_sort(&mut numbers);
    println!("Sorted array:   {:?}", numbers);
}

fn bubble_sort<T: Ord>(slice: &mut [T]) {
    let mut len = slice.len();
    loop {
        let mut swapped = false;
        for i in 1..len {
            if slice[i - 1] > slice[i] {
                slice.swap(i - 1, i);
                swapped = true;
            }
        }
        if !swapped {
            break;
        }
        len -= 1;
    }
}`
      }
    ]
  },
  {
    id: 'go-service',
    name: 'Go Microservice Core',
    description: 'Go structs, interfaces, and concurrency patterns',
    category: 'Backend',
    mainLanguage: 'go',
    defaultEntryFile: 'main.go',
    files: [
      {
        id: 'file-main-go',
        name: 'main.go',
        path: '/main.go',
        language: 'go',
        content: `package main

import (
	"fmt"
	"time"
)

type Endpoint struct {
	Name    string
	Host    string
	Latency time.Duration
}

func main() {
	fmt.Println("=== Fetchly Go Microservice Sandbox ===")

	endpoints := []Endpoint{
		{Name: "Open-Meteo", Host: "api.open-meteo.com", Latency: 45 * time.Millisecond},
		{Name: "CoinGecko", Host: "api.coingecko.com", Latency: 82 * time.Millisecond},
	}

	for _, ep := range endpoints {
		fmt.Printf("Health OK: %-12s | Host: %-20s | Ping: %v\\n", ep.Name, ep.Host, ep.Latency)
	}
}`
      }
    ]
  }
];
