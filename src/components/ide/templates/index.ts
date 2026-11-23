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
  {
    id: 'cpp-core',
    name: 'C++',
    description: 'C++ programming environment',
    category: 'Systems',
    mainLanguage: 'cpp',
    defaultEntryFile: 'main.cpp',
    files: [
      {
        id: 'file-main-cpp',
        name: 'main.cpp',
        path: '/main.cpp',
        language: 'cpp',
        content: `#include <iostream>

int main() {
    std::cout << "Hello in Fetchly App" << std::endl;
    return 0;
}`,
      },
    ],
  },
  {
    id: 'c-core',
    name: 'C',
    description: 'C standard execution environment',
    category: 'Systems',
    mainLanguage: 'c',
    defaultEntryFile: 'main.c',
    files: [
      {
        id: 'file-main-c',
        name: 'main.c',
        path: '/main.c',
        language: 'c',
        content: `#include <stdio.h>

int main() {
    printf("Hello in Fetchly App\\n");
    return 0;
}`,
      },
    ],
  },
  {
    id: 'java-core',
    name: 'Java',
    description: 'Java execution environment',
    category: 'Backend',
    mainLanguage: 'java',
    defaultEntryFile: 'Main.java',
    files: [
      {
        id: 'file-main-java',
        name: 'Main.java',
        path: '/Main.java',
        language: 'java',
        content: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello in Fetchly App");
    }
}`,
      },
    ],
  },
  {
    id: 'csharp-core',
    name: 'C#',
    description: 'C# .NET execution environment',
    category: 'Backend',
    mainLanguage: 'csharp',
    defaultEntryFile: 'Program.cs',
    files: [
      {
        id: 'file-program-cs',
        name: 'Program.cs',
        path: '/Program.cs',
        language: 'csharp',
        content: `using System;

class Program {
    static void Main() {
        Console.WriteLine("Hello in Fetchly App");
    }
}`,
      },
    ],
  },
  {
    id: 'php-core',
    name: 'PHP',
    description: 'PHP execution environment',
    category: 'Backend',
    mainLanguage: 'php',
    defaultEntryFile: 'index.php',
    files: [
      {
        id: 'file-index-php',
        name: 'index.php',
        path: '/index.php',
        language: 'php',
        content: `<?php

echo "Hello in Fetchly App\\n";
`,
      },
    ],
  },
  {
    id: 'ruby-core',
    name: 'Ruby',
    description: 'Ruby execution environment',
    category: 'Backend',
    mainLanguage: 'ruby',
    defaultEntryFile: 'main.rb',
    files: [
      {
        id: 'file-main-rb',
        name: 'main.rb',
        path: '/main.rb',
        language: 'ruby',
        content: `puts "Hello in Fetchly App"`,
      },
    ],
  },
];
