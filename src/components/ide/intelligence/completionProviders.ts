import type { ProjectFile } from '../types';

let providersRegistered = false;

// Common snippets and keywords for each language
const LANGUAGE_DEFINITIONS: Record<string, {
  keywords: string[];
  builtins: { label: string; detail: string; doc: string; insertText?: string; kind?: number }[];
  snippets: { label: string; detail: string; insertText: string }[];
}> = {
  python: {
    keywords: ['def', 'class', 'import', 'from', 'as', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'with', 'lambda', 'yield', 'pass', 'break', 'continue', 'and', 'or', 'not', 'is', 'in', 'None', 'True', 'False', 'async', 'await', 'raise'],
    builtins: [
      { label: 'print', detail: 'print(*values, sep=" ", end="\\n")', doc: 'Prints values to stdout with optional separator and ending.', insertText: 'print(${1:value})' },
      { label: 'input', detail: 'input(prompt="") -> str', doc: 'Reads a line from stdin as a string.', insertText: 'input("${1:prompt}: ")' },
      { label: 'len', detail: 'len(obj) -> int', doc: 'Returns the number of items in a container.', insertText: 'len(${1:obj})' },
      { label: 'range', detail: 'range(stop) or range(start, stop, step)', doc: 'Generates a sequence of numbers over a range.', insertText: 'range(${1:stop})' },
      { label: 'enumerate', detail: 'enumerate(iterable, start=0)', doc: 'Returns an enumerate object yielding (index, value) pairs.', insertText: 'enumerate(${1:iterable})' },
      { label: 'zip', detail: 'zip(*iterables)', doc: 'Iterates over several iterables in parallel.', insertText: 'zip(${1:a}, ${2:b})' },
      { label: 'isinstance', detail: 'isinstance(object, classinfo) -> bool', doc: 'Checks if object is an instance of a class or tuple of classes.', insertText: 'isinstance(${1:obj}, ${2:type})' },
      { label: 'math.sqrt', detail: 'math.sqrt(x) -> float', doc: 'Return the square root of x.', insertText: 'math.sqrt(${1:x})' },
      { label: 'json.dumps', detail: 'json.dumps(obj, indent=None) -> str', doc: 'Serialize obj to a JSON formatted string.', insertText: 'json.dumps(${1:data}, indent=2)' },
      { label: 'json.loads', detail: 'json.loads(s) -> dict/list', doc: 'Deserialize s (a string containing a JSON document) to a Python object.', insertText: 'json.loads(${1:json_str})' },
    ],
    snippets: [
      { label: 'def function', detail: 'Function definition', insertText: 'def ${1:name}(${2:params}):\n    ${3:"""docstring"""}\n    ${4:pass}' },
      { label: 'class Definition', detail: 'Class definition', insertText: 'class ${1:ClassName}:\n    def __init__(self, ${2:params}):\n        ${3:pass}' },
      { label: 'for loop', detail: 'For in range loop', insertText: 'for ${1:i} in range(${2:10}):\n    ${3:pass}' },
      { label: 'try except', detail: 'Try-except error handling block', insertText: 'try:\n    ${1:pass}\nexcept ${2:Exception} as ${3:e}:\n    ${4:print(e)}' },
      { label: 'if __name__', detail: 'Main execution guard', insertText: 'if __name__ == "__main__":\n    ${1:main()}' },
    ],
  },

  go: {
    keywords: ['package', 'import', 'func', 'var', 'const', 'type', 'struct', 'interface', 'return', 'if', 'else', 'for', 'range', 'switch', 'case', 'default', 'defer', 'go', 'select', 'chan', 'make', 'new', 'len', 'cap', 'append', 'nil', 'true', 'false', 'iota'],
    builtins: [
      { label: 'fmt.Println', detail: 'fmt.Println(a ...any) (n int, err error)', doc: 'Formats using default formats and writes to standard output with newline.', insertText: 'fmt.Println(${1:message})' },
      { label: 'fmt.Printf', detail: 'fmt.Printf(format string, a ...any)', doc: 'Formats according to a format specifier and writes to standard output.', insertText: 'fmt.Printf("${1:%v\\n}", ${2:val})' },
      { label: 'fmt.Sprintf', detail: 'fmt.Sprintf(format string, a ...any) string', doc: 'Formats according to a format specifier and returns the resulting string.', insertText: 'fmt.Sprintf("${1:%v}", ${2:val})' },
      { label: 'make', detail: 'make(t Type, size ...IntegerType) Type', doc: 'Allocates and initializes an object of slice, map, or chan.', insertText: 'make(${1:type}, ${2:0})' },
      { label: 'append', detail: 'append(slice []T, elems ...T) []T', doc: 'Appends elements to the end of a slice.', insertText: 'append(${1:slice}, ${2:item})' },
      { label: 'strings.Contains', detail: 'strings.Contains(s, substr string) bool', doc: 'Reports whether substr is within s.', insertText: 'strings.Contains(${1:s}, ${2:substr})' },
      { label: 'time.Now', detail: 'time.Now() time.Time', doc: 'Returns the current local time.', insertText: 'time.Now()' },
      { label: 'time.Sleep', detail: 'time.Sleep(d time.Duration)', doc: 'Pauses the current goroutine for at least duration d.', insertText: 'time.Sleep(${1:time.Second})' },
    ],
    snippets: [
      { label: 'main package', detail: 'Standard Go executable skeleton', insertText: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("${1:Hello World}")\n}' },
      { label: 'func declaration', detail: 'Function with params and return', insertText: 'func ${1:name}(${2:params}) ${3:error} {\n\t${4:return nil}\n}' },
      { label: 'type struct', detail: 'Struct definition', insertText: 'type ${1:Name} struct {\n\t${2:Field} ${3:string}\n}' },
      { label: 'if err != nil', detail: 'Error check idiom', insertText: 'if err != nil {\n\treturn ${1:err}\n}' },
      { label: 'for range', detail: 'Loop over slice or map', insertText: 'for ${1:i}, ${2:item} := range ${3:slice} {\n\t${4:fmt.Println(item)}\n}' },
    ],
  },

  rust: {
    keywords: ['fn', 'let', 'mut', 'const', 'struct', 'enum', 'impl', 'trait', 'pub', 'use', 'mod', 'return', 'if', 'else', 'match', 'while', 'loop', 'for', 'in', 'break', 'continue', 'move', 'async', 'await', 'where', 'as', 'self', 'Self', 'true', 'false'],
    builtins: [
      { label: 'println!', detail: 'println!(format, ...)', doc: 'Prints formatted text to standard output with a trailing newline.', insertText: 'println!("${1:{}", ${2:val});' },
      { label: 'print!', detail: 'print!(format, ...)', doc: 'Prints formatted text to standard output without a newline.', insertText: 'print!("${1:{}", ${2:val});' },
      { label: 'format!', detail: 'format!(format, ...) -> String', doc: 'Creates a String using interpolation of runtime expressions.', insertText: 'format!("${1:{}", ${2:val})' },
      { label: 'vec!', detail: 'vec![...] -> Vec<T>', doc: 'Creates a Vec containing the given arguments.', insertText: 'vec![${1:items}]' },
      { label: 'Some', detail: 'Some(T) -> Option<T>', doc: 'Contains the value of an Option.', insertText: 'Some(${1:val})' },
      { label: 'None', detail: 'None -> Option<T>', doc: 'Represents the absence of value in an Option.', insertText: 'None' },
      { label: 'Ok', detail: 'Ok(T) -> Result<T, E>', doc: 'Contains the success value of a Result.', insertText: 'Ok(${1:val})' },
      { label: 'Err', detail: 'Err(E) -> Result<T, E>', doc: 'Contains the error value of a Result.', insertText: 'Err(${1:err})' },
      { label: 'String::from', detail: 'String::from(&str) -> String', doc: 'Creates a new owned String from a string literal.', insertText: 'String::from("${1:text}")' },
    ],
    snippets: [
      { label: 'fn main', detail: 'Rust entry point function', insertText: 'fn main() {\n    println!("${1:Hello, world!}");\n}' },
      { label: 'fn declaration', detail: 'Function with return type', insertText: 'fn ${1:name}(${2:args}) -> ${3:Result<(), Box<dyn std::error::Error>>} {\n    ${4:Ok(())}\n}' },
      { label: 'struct definition', detail: 'Public struct with fields', insertText: '#[derive(Debug)]\npub struct ${1:Name} {\n    pub ${2:field}: ${3:String},\n}' },
      { label: 'impl block', detail: 'Implementation for struct', insertText: 'impl ${1:Name} {\n    pub fn new(${2:args}) -> Self {\n        Self { ${3} }\n    }\n}' },
      { label: 'match expression', detail: 'Pattern matching on enum/result', insertText: 'match ${1:expr} {\n    Ok(${2:val}) => ${3:println!("{:?}", val)},\n    Err(${4:err}) => ${5:eprintln!("Error: {}", err)},\n}' },
    ],
  },

  cpp: {
    keywords: ['#include', 'int', 'void', 'bool', 'char', 'double', 'float', 'class', 'struct', 'namespace', 'using', 'std', 'return', 'if', 'else', 'for', 'while', 'switch', 'case', 'default', 'public', 'private', 'protected', 'virtual', 'override', 'const', 'auto', 'template', 'typename', 'nullptr', 'try', 'catch', 'throw'],
    builtins: [
      { label: 'std::cout', detail: 'std::cout << val << std::endl', doc: 'Standard character output stream.', insertText: 'std::cout << ${1:value} << std::endl;' },
      { label: 'std::cin', detail: 'std::cin >> var', doc: 'Standard character input stream.', insertText: 'std::cin >> ${1:var};' },
      { label: 'std::vector', detail: 'std::vector<T>', doc: 'Sequential container of variable size.', insertText: 'std::vector<${1:int}> ${2:vec};' },
      { label: 'std::string', detail: 'std::string', doc: 'Standard string class managing byte sequences.', insertText: 'std::string ${1:str} = "${2:text}";' },
      { label: 'std::make_shared', detail: 'std::make_shared<T>(args)', doc: 'Constructs an object of type T and wraps it in a std::shared_ptr.', insertText: 'std::make_shared<${1:Type}>(${2:args})' },
      { label: 'std::endl', detail: 'std::endl', doc: 'Inserts a newline character into the output sequence and flushes it.', insertText: 'std::endl' },
    ],
    snippets: [
      { label: 'main function', detail: 'Standard C++ main template', insertText: '#include <iostream>\n\nint main() {\n    std::cout << "${1:Hello from C++}" << std::endl;\n    return 0;\n}' },
      { label: 'for loop', detail: 'Standard index loop', insertText: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n    ${3}\n}' },
      { label: 'class definition', detail: 'C++ Class with constructor', insertText: 'class ${1:ClassName} {\npublic:\n    ${1:ClassName}(${2}) {\n        ${3}\n    }\nprivate:\n    ${4}\n};' },
    ],
  },

  c: {
    keywords: ['#include', '#define', 'int', 'void', 'char', 'float', 'double', 'struct', 'typedef', 'return', 'if', 'else', 'for', 'while', 'switch', 'case', 'default', 'break', 'continue', 'sizeof', 'static', 'const', 'NULL'],
    builtins: [
      { label: 'printf', detail: 'printf(const char *format, ...)', doc: 'Prints formatted output to stdout.', insertText: 'printf("${1:%s\\n}", ${2:val});' },
      { label: 'scanf', detail: 'scanf(const char *format, ...)', doc: 'Reads formatted input from stdin.', insertText: 'scanf("${1:%d}", &${2:val});' },
      { label: 'malloc', detail: 'malloc(size_t size) -> void*', doc: 'Allocates memory on the heap.', insertText: 'malloc(sizeof(${1:type}))' },
      { label: 'free', detail: 'free(void *ptr)', doc: 'Deallocates memory previously allocated by malloc.', insertText: 'free(${1:ptr});' },
    ],
    snippets: [
      { label: 'main function', detail: 'C entry point skeleton', insertText: '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    printf("${1:Hello, World!}\\n");\n    return 0;\n}' },
    ],
  },

  java: {
    keywords: ['public', 'private', 'protected', 'class', 'interface', 'enum', 'extends', 'implements', 'static', 'final', 'void', 'return', 'int', 'boolean', 'double', 'String', 'new', 'this', 'super', 'if', 'else', 'for', 'while', 'try', 'catch', 'finally', 'throw', 'throws', 'import', 'package', 'null', 'true', 'false'],
    builtins: [
      { label: 'System.out.println', detail: 'System.out.println(String x)', doc: 'Prints a string to stdout and terminates the line.', insertText: 'System.out.println(${1:value});' },
      { label: 'System.out.printf', detail: 'System.out.printf(String format, Object... args)', doc: 'Writes a formatted string to stdout.', insertText: 'System.out.printf("${1:%s%n}", ${2:val});' },
      { label: 'Scanner', detail: 'new Scanner(System.in)', doc: 'Simple text scanner parsing primitive types and strings using regular expressions.', insertText: 'Scanner scanner = new Scanner(System.in);' },
      { label: 'ArrayList', detail: 'List<T> list = new ArrayList<>()', doc: 'Resizable-array implementation of the List interface.', insertText: 'List<${1:String}> ${2:list} = new ArrayList<>();' },
    ],
    snippets: [
      { label: 'public class Main', detail: 'Standard Java class with main method', insertText: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("${1:Hello from Java}");\n    }\n}' },
    ],
  },

  csharp: {
    keywords: ['using', 'namespace', 'class', 'struct', 'interface', 'public', 'private', 'protected', 'internal', 'static', 'void', 'string', 'int', 'bool', 'var', 'async', 'await', 'Task', 'return', 'if', 'else', 'for', 'foreach', 'in', 'while', 'switch', 'case', 'try', 'catch', 'finally', 'new', 'null', 'true', 'false'],
    builtins: [
      { label: 'Console.WriteLine', detail: 'Console.WriteLine(string value)', doc: 'Writes the current line terminator to the standard output stream.', insertText: 'Console.WriteLine(${1:value});' },
      { label: 'Console.ReadLine', detail: 'Console.ReadLine() -> string', doc: 'Reads the next line of characters from the standard input stream.', insertText: 'Console.ReadLine()' },
      { label: 'List<T>', detail: 'new List<T>()', doc: 'Represents a strongly typed list of objects that can be accessed by index.', insertText: 'List<${1:string}> ${2:list} = new List<${1:string}>();' },
    ],
    snippets: [
      { label: 'Program class', detail: 'C# Program skeleton', insertText: 'using System;\n\nclass Program {\n    static void Main(string[] args) {\n        Console.WriteLine("${1:Hello from C#}");\n    }\n}' },
    ],
  },

  dart: {
    keywords: ['void', 'main', 'class', 'extends', 'implements', 'with', 'mixin', 'var', 'final', 'const', 'late', 'dynamic', 'int', 'double', 'String', 'bool', 'List', 'Map', 'Set', 'Future', 'async', 'await', 'return', 'if', 'else', 'for', 'in', 'while', 'try', 'catch', 'rethrow', 'throw', 'import', 'export'],
    builtins: [
      { label: 'print', detail: 'print(Object? object)', doc: 'Prints a string representation of the object to the console.', insertText: 'print(${1:object});' },
      { label: 'Future.delayed', detail: 'Future.delayed(Duration duration, [computation])', doc: 'Creates a future that runs after a delay.', insertText: 'Future.delayed(Duration(seconds: ${1:1}), () {\n  ${2}\n});' },
    ],
    snippets: [
      { label: 'void main', detail: 'Dart entry point function', insertText: 'void main() {\n  print("${1:Hello from Dart}");\n}' },
    ],
  },

  php: {
    keywords: ['<?php', 'function', 'class', 'public', 'private', 'protected', 'static', 'return', 'if', 'else', 'elseif', 'foreach', 'as', 'for', 'while', 'switch', 'case', 'try', 'catch', 'finally', 'throw', 'echo', 'print', 'var_dump', 'die', 'exit', 'null', 'true', 'false'],
    builtins: [
      { label: 'echo', detail: 'echo string ...$expressions', doc: 'Outputs all parameters with no trailing newline.', insertText: 'echo "${1:message}\\n";' },
      { label: 'var_dump', detail: 'var_dump(mixed ...$values)', doc: 'Dumps information about a variable.', insertText: 'var_dump(${1:$var});' },
      { label: 'json_encode', detail: 'json_encode(mixed $value) -> string', doc: 'Returns the JSON representation of a value.', insertText: 'json_encode(${1:$data})' },
    ],
    snippets: [
      { label: 'php script', detail: 'PHP script skeleton', insertText: '<?php\n\necho "${1:Hello from PHP}\\n";\n' },
    ],
  },

  ruby: {
    keywords: ['def', 'end', 'class', 'module', 'return', 'if', 'else', 'elsif', 'unless', 'while', 'until', 'for', 'in', 'do', 'yield', 'begin', 'rescue', 'ensure', 'raise', 'attr_accessor', 'attr_reader', 'nil', 'true', 'false'],
    builtins: [
      { label: 'puts', detail: 'puts(*args)', doc: 'Writes given objects to stdout, separated and followed by a newline.', insertText: 'puts "${1:message}"' },
      { label: 'print', detail: 'print(*args)', doc: 'Writes given objects to stdout without trailing newline.', insertText: 'print "${1:message}"' },
      { label: 'gets', detail: 'gets -> string', doc: 'Returns a line read from standard input.', insertText: 'gets.chomp' },
    ],
    snippets: [
      { label: 'def method', detail: 'Ruby method definition', insertText: 'def ${1:name}(${2:args})\n  ${3}\nend' },
    ],
  },

  javascript: {
    keywords: ['const', 'let', 'var', 'function', 'return', 'async', 'await', 'class', 'import', 'export', 'default', 'from', 'if', 'else', 'for', 'while', 'switch', 'case', 'try', 'catch', 'finally', 'throw', 'new', 'this', 'typeof', 'instanceof', 'true', 'false', 'null', 'undefined'],
    builtins: [
      { label: 'console.log', detail: 'console.log(...data: any[]): void', doc: 'Outputs a message to the web console.', insertText: 'console.log(${1:data});' },
      { label: 'console.error', detail: 'console.error(...data: any[]): void', doc: 'Outputs an error message to the web console.', insertText: 'console.error(${1:error});' },
      { label: 'console.warn', detail: 'console.warn(...data: any[]): void', doc: 'Outputs a warning message to the web console.', insertText: 'console.warn(${1:warning});' },
      { label: 'JSON.stringify', detail: 'JSON.stringify(value: any, replacer?: any, space?: string | number): string', doc: 'Converts a JavaScript value to a JSON string.', insertText: 'JSON.stringify(${1:value}, null, 2)' },
      { label: 'JSON.parse', detail: 'JSON.parse(text: string): any', doc: 'Parses a JSON string, constructing the JavaScript value described by the string.', insertText: 'JSON.parse(${1:jsonString})' },
      { label: 'setTimeout', detail: 'setTimeout(handler: TimerHandler, timeout?: number): number', doc: 'Sets a timer which executes a function once the timer expires.', insertText: 'setTimeout(() => {\n  ${2}\n}, ${1:1000});' },
      { label: 'Promise.all', detail: 'Promise.all(values: Iterable<any>): Promise<any[]>', doc: 'Waits for all promises to be resolved, or for any to be rejected.', insertText: 'Promise.all([${1:promises}])' },
    ],
    snippets: [
      { label: 'function declaration', detail: 'Named JavaScript function', insertText: 'function ${1:name}(${2:params}) {\n  ${3}\n}' },
      { label: 'arrow function', detail: 'Arrow function expression', insertText: 'const ${1:name} = (${2:params}) => {\n  ${3}\n};' },
      { label: 'async function', detail: 'Asynchronous function', insertText: 'async function ${1:name}(${2:params}) {\n  ${3}\n}' },
      { label: 'try catch', detail: 'Try-catch block', insertText: 'try {\n  ${1}\n} catch (err) {\n  console.error(err);\n}' },
    ],
  },

  typescript: {
    keywords: ['type', 'interface', 'enum', 'namespace', 'as', 'any', 'unknown', 'never', 'void', 'readonly', 'const', 'let', 'function', 'class', 'implements', 'extends', 'public', 'private', 'protected', 'return', 'async', 'await', 'import', 'export', 'from', 'if', 'else', 'for', 'while', 'try', 'catch'],
    builtins: [
      { label: 'console.log', detail: 'console.log(...data: any[]): void', doc: 'Outputs a message to the web console.', insertText: 'console.log(${1:data});' },
      { label: 'useState', detail: 'useState<T>(initial: T): [T, Dispatch<SetStateAction<T>>]', doc: 'React useState hook', insertText: 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState<${2:type}>(${3:initial});' },
      { label: 'useEffect', detail: 'useEffect(effect: EffectCallback, deps?: DependencyList): void', doc: 'React useEffect hook', insertText: 'useEffect(() => {\n  ${1}\n}, [${2}]);' },
    ],
    snippets: [
      { label: 'interface declaration', detail: 'TypeScript Interface', insertText: 'interface ${1:Name} {\n  ${2:id}: ${3:string};\n}' },
      { label: 'type alias', detail: 'TypeScript Type Alias', insertText: 'type ${1:Name} = ${2:string};' },
      { label: 'React FC', detail: 'React Functional Component', insertText: 'export const ${1:ComponentName}: React.FC<${2:Props}> = () => {\n  return (\n    <div>${3:Content}</div>\n  );\n};' },
    ],
  },

  html: {
    keywords: ['html', 'head', 'body', 'div', 'span', 'h1', 'h2', 'p', 'a', 'img', 'button', 'input', 'form', 'script', 'style', 'meta', 'link'],
    builtins: [
      { label: 'div', detail: '<div class="..."></div>', doc: 'Division block', insertText: '<div className="${1:class}">\n  ${2}\n</div>' },
      { label: 'button', detail: '<button type="button">...</button>', doc: 'Button element', insertText: '<button type="button" onClick={${1:handleClick}}>\n  ${2:Click me}\n</button>' },
    ],
    snippets: [
      { label: 'html5 skeleton', detail: 'HTML5 Starter Template', insertText: '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${1:Title}</title>\n</head>\n<body>\n  ${2}\n</body>\n</html>' },
    ],
  },

  css: {
    keywords: ['display', 'flex', 'grid', 'margin', 'padding', 'width', 'height', 'color', 'background', 'border', 'font-family', 'font-size', 'font-weight', 'position', 'absolute', 'relative', 'fixed', 'justify-content', 'align-items', 'box-sizing'],
    builtins: [
      { label: 'display: flex', detail: 'display: flex;', doc: 'Flexbox container', insertText: 'display: flex;\njustify-content: ${1:center};\nalign-items: ${2:center};' },
      { label: 'display: grid', detail: 'display: grid;', doc: 'CSS Grid container', insertText: 'display: grid;\ngrid-template-columns: repeat(${1:3}, 1fr);\ngap: ${2:1rem};' },
    ],
    snippets: [
      { label: 'reset css', detail: 'Box sizing border-box reset', insertText: '* {\n  box-sizing: border-box;\n  margin: 0;\n  padding: 0;\n}' },
    ],
  },

  json: {
    keywords: ['true', 'false', 'null'],
    builtins: [],
    snippets: [
      { label: 'package.json skeleton', detail: 'Minimal package.json', insertText: '{\n  "name": "${1:project}",\n  "version": "1.0.0",\n  "main": "index.js"\n}' },
    ],
  },
};

// Extracts declared variable names and function names across project files
export function extractSymbolsFromFiles(files: ProjectFile[]): { label: string; kind: number; detail: string }[] {
  const symbols: { label: string; kind: number; detail: string }[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    const text = file.content;

    // JavaScript / TypeScript symbols
    if (file.language === 'javascript' || file.language === 'typescript') {
      const funcMatches = text.matchAll(/(?:function\s+([a-zA-Z0-9_$]+)|const\s+([a-zA-Z0-9_$]+)\s*=\s*(?:async\s*)?\()/g);
      for (const m of funcMatches) {
        const name = m[1] || m[2];
        if (name && !seen.has(name)) {
          seen.add(name);
          symbols.push({ label: name, kind: 1, detail: `Function (${file.name})` });
        }
      }

      const varMatches = text.matchAll(/(?:const|let|var)\s+([a-zA-Z0-9_$]+)\s*=/g);
      for (const m of varMatches) {
        const name = m[1];
        if (name && !seen.has(name)) {
          seen.add(name);
          symbols.push({ label: name, kind: 5, detail: `Variable (${file.name})` });
        }
      }

      const classMatches = text.matchAll(/class\s+([a-zA-Z0-9_$]+)/g);
      for (const m of classMatches) {
        const name = m[1];
        if (name && !seen.has(name)) {
          seen.add(name);
          symbols.push({ label: name, kind: 6, detail: `Class (${file.name})` });
        }
      }
    }

    // Python symbols
    if (file.language === 'python') {
      const defMatches = text.matchAll(/def\s+([a-zA-Z0-9_]+)\s*\(/g);
      for (const m of defMatches) {
        const name = m[1];
        if (name && !seen.has(name)) {
          seen.add(name);
          symbols.push({ label: name, kind: 1, detail: `Python function (${file.name})` });
        }
      }

      const classMatches = text.matchAll(/class\s+([a-zA-Z0-9_]+)/g);
      for (const m of classMatches) {
        const name = m[1];
        if (name && !seen.has(name)) {
          seen.add(name);
          symbols.push({ label: name, kind: 6, detail: `Python class (${file.name})` });
        }
      }
    }
  }

  return symbols;
}

export function registerMonacoLanguageIntelligence(monaco: any, getProjectFiles: () => ProjectFile[]) {
  if (providersRegistered) return;
  providersRegistered = true;

  // Configure TypeScript & JavaScript defaults
  if (monaco.languages.typescript) {
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
    });

    const compilerOptions = {
      target: monaco.languages.typescript.ScriptTarget.ESNext,
      allowNonTsExtensions: false,
      allowJs: true,
      checkJs: false,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.CommonJS,
      noEmit: true,
      jsx: monaco.languages.typescript.JsxEmit.React,
      jsxFactory: 'React.createElement',
      reactNamespace: 'React',
      typeRoots: ['node_modules/@types'],
    };

    monaco.languages.typescript.javascriptDefaults.setCompilerOptions(compilerOptions);
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions(compilerOptions);

    // Add common React and Fetch type definitions
    monaco.languages.typescript.javascriptDefaults.addExtraLib(
      `
      declare namespace React {
        function createElement(type: any, props?: any, ...children: any[]): any;
        function useState<T>(initial: T): [T, (val: T | ((prev: T) => T)) => void];
        function useEffect(effect: () => void | (() => void), deps?: any[]): void;
        function useRef<T>(initial?: T): { current: T };
      }
      declare function fetch(url: string, init?: any): Promise<any>;
      `,
      'ts:fetchly-react-runtime.d.ts'
    );
  }

  // Register completion providers for all non-TS languages
  for (const [lang, def] of Object.entries(LANGUAGE_DEFINITIONS)) {
    monaco.languages.registerCompletionItemProvider(lang, {
      triggerCharacters: ['.', ':', '>', '"', "'", '/', '@', ' '],
      provideCompletionItems: (model: any, position: any) => {
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };

        const suggestions: any[] = [];

        // 1. Language Keywords
        for (const kw of def.keywords) {
          suggestions.push({
            label: kw,
            kind: monaco.languages.CompletionItemKind.Keyword,
            insertText: kw,
            range,
            detail: 'keyword',
          });
        }

        // 2. Builtin standard library functions / methods
        for (const b of def.builtins) {
          suggestions.push({
            label: b.label,
            kind: b.kind || monaco.languages.CompletionItemKind.Function,
            insertText: b.insertText || b.label,
            insertTextRules: b.insertText?.includes('${')
              ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
              : undefined,
            detail: b.detail,
            documentation: b.doc,
            range,
          });
        }

        // 3. Code Snippets
        for (const s of def.snippets) {
          suggestions.push({
            label: s.label,
            kind: monaco.languages.CompletionItemKind.Snippet,
            insertText: s.insertText,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            detail: s.detail,
            range,
          });
        }

        // 4. Cross-file symbols
        const files = getProjectFiles();
        const symbols = extractSymbolsFromFiles(files);
        for (const sym of symbols) {
          suggestions.push({
            label: sym.label,
            kind: sym.kind,
            insertText: sym.label,
            detail: sym.detail,
            range,
          });
        }

        return { suggestions };
      },
    });

    // Register Hover Provider for quick documentation
    monaco.languages.registerHoverProvider(lang, {
      provideHover: (model: any, position: any) => {
        const word = model.getWordAtPosition(position);
        if (!word) return null;

        const builtin = def.builtins.find((b) => b.label === word.word || b.label.endsWith(`.${word.word}`));
        if (builtin) {
          return {
            range: new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn),
            contents: [
              { value: `**${builtin.label}**` },
              { value: `\`\`\`${lang}\n${builtin.detail}\n\`\`\`` },
              { value: builtin.doc },
            ],
          };
        }
        return null;
      },
    });
  }
}
