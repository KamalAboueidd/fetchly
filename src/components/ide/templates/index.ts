import type { ProjectTemplate } from '../types';

export const IDE_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'javascript-core',
    name: 'JavaScript',
    description: 'Pure JavaScript ES6+ execution environment',
    category: 'Web',
    mainLanguage: 'javascript',
    defaultEntryFile: 'index.js',
    files: [
      {
        id: 'file-index-js',
        name: 'index.js',
        path: '/index.js',
        language: 'javascript',
        content: `console.log("Hello in Fetchly App");`,
      },
    ],
  },
  {
    id: 'web-starter',
    name: 'Web (HTML/CSS/JS)',
    description: 'HTML5, CSS3 & JavaScript live viewport sandbox',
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
  <title>Fetchly App</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <h1>Hello from Fetchly App</h1>
  <script src="script.js"></script>
</body>
</html>`,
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
  font-family: system-ui, -apple-system, sans-serif;
  background: #080808;
  color: #f4f4f5;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

h1 {
  font-size: 24px;
  font-weight: 700;
  color: #F2481B;
}`,
      },
      {
        id: 'file-script-js',
        name: 'script.js',
        path: '/script.js',
        language: 'javascript',
        content: `console.log("Hello in Fetchly App");`,
      },
    ],
  },
  {
    id: 'python-data',
    name: 'Python',
    description: 'In-browser Python via WebAssembly (Pyodide)',
    category: 'Backend',
    mainLanguage: 'python',
    defaultEntryFile: 'main.py',
    files: [
      {
        id: 'file-main-py',
        name: 'main.py',
        path: '/main.py',
        language: 'python',
        content: `print("Hello in Fetchly App")`,
      },
    ],
  },
  {
    id: 'typescript-core',
    name: 'TypeScript',
    description: 'TypeScript with IntelliSense and diagnostics',
    category: 'Fullstack',
    mainLanguage: 'typescript',
    defaultEntryFile: 'index.ts',
    files: [
      {
        id: 'file-index-ts',
        name: 'index.ts',
        path: '/index.ts',
        language: 'typescript',
        content: `console.log("Hello in Fetchly App");`,
      },
    ],
  },
  {
    id: 'dart-flutter',
    name: 'Dart',
    description: 'Dart language sandbox',
    category: 'Mobile',
    mainLanguage: 'dart',
    defaultEntryFile: 'main.dart',
    files: [
      {
        id: 'file-main-dart',
        name: 'main.dart',
        path: '/main.dart',
        language: 'dart',
        content: `void main() {
  print("Hello in Fetchly App");
}`,
      },
    ],
  },
  {
    id: 'rust-basic',
    name: 'Rust',
    description: 'Rust programming sandbox',
    category: 'Systems',
    mainLanguage: 'rust',
    defaultEntryFile: 'main.rs',
    files: [
      {
        id: 'file-main-rs',
        name: 'main.rs',
        path: '/main.rs',
        language: 'rust',
        content: `fn main() {
    println!("Hello in Fetchly App");
}`,
      },
    ],
  },
  {
    id: 'go-service',
    name: 'Go',
    description: 'Go programming sandbox',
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

import "fmt"

func main() {
	fmt.Println("Hello in Fetchly App")
}`,
      },
    ],
  },
];
