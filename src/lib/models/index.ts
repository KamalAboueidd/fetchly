// Deterministic Model Generator for TypeScript, Dart, and Zod
// Pure functions without LLM / network dependencies.

export interface FieldInfo {
  originalKey: string;
  tsKey: string;
  dartField: string;
  type: InferredType;
  optional: boolean;
  nullable: boolean;
}

export type InferredType =
  | { kind: 'string' }
  | { kind: 'number'; isInteger: boolean; isDouble: boolean }
  | { kind: 'boolean' }
  | { kind: 'null' }
  | { kind: 'unknown' }
  | { kind: 'array'; elementType: InferredType }
  | { kind: 'object'; className: string; fields: Record<string, FieldInfo> };

export function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

export function toCamelCase(str: string): string {
  const p = toPascalCase(str);
  if (!p) return 'field';
  return p.charAt(0).toLowerCase() + p.slice(1);
}

export function isValidIdentifier(str: string): boolean {
  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(str);
}

export function sanitizeDartIdentifier(str: string): string {
  let c = toCamelCase(str);
  if (/^[0-9]/.test(c)) c = 'v' + c;
  const dartReserved = new Set([
    'assert', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
    'do', 'else', 'enum', 'extends', 'false', 'final', 'finally', 'for', 'if',
    'in', 'is', 'new', 'null', 'rethrow', 'return', 'super', 'switch', 'this',
    'throw', 'true', 'try', 'var', 'void', 'while', 'with', 'dynamic'
  ]);
  if (dartReserved.has(c)) {
    c = c + 'Value';
  }
  return c;
}

interface Context {
  usedNames: Set<string>;
  models: Map<string, InferredType & { kind: 'object' }>;
}

function getUniqueClassName(baseName: string, ctx: Context): string {
  let name = toPascalCase(baseName);
  if (!name) name = 'Item';
  if (/^[0-9]/.test(name)) name = 'Item' + name;
  let candidate = name;
  let counter = 2;
  while (ctx.usedNames.has(candidate)) {
    candidate = `${name}${counter}`;
    counter++;
  }
  ctx.usedNames.add(candidate);
  return candidate;
}

function mergeTypes(t1: InferredType, t2: InferredType, ctx: Context): InferredType {
  if (t1.kind === 'null') return t2;
  if (t2.kind === 'null') return t1;
  if (t1.kind === 'unknown' || t2.kind === 'unknown') return { kind: 'unknown' };

  if (t1.kind === 'number' && t2.kind === 'number') {
    const isInteger = t1.isInteger && t2.isInteger;
    const isDouble = t1.isDouble && t2.isDouble;
    return { kind: 'number', isInteger, isDouble };
  }

  if (t1.kind === 'string' && t2.kind === 'string') return t1;
  if (t1.kind === 'boolean' && t2.kind === 'boolean') return t1;

  if (t1.kind === 'array' && t2.kind === 'array') {
    return {
      kind: 'array',
      elementType: mergeTypes(t1.elementType, t2.elementType, ctx),
    };
  }

  if (t1.kind === 'object' && t2.kind === 'object') {
    const mergedFields: Record<string, FieldInfo> = { ...t1.fields };

    for (const [key, f2] of Object.entries(t2.fields)) {
      if (mergedFields[key]) {
        const f1 = mergedFields[key];
        f1.type = mergeTypes(f1.type, f2.type, ctx);
        f1.optional = f1.optional || f2.optional;
        f1.nullable = f1.nullable || f2.nullable;
      } else {
        mergedFields[key] = { ...f2, optional: true };
      }
    }

    for (const key of Object.keys(t1.fields)) {
      if (!t2.fields[key]) {
        mergedFields[key].optional = true;
      }
    }

    t1.fields = mergedFields;
    return t1;
  }

  return { kind: 'unknown' };
}

function inferType(val: any, path: string[], ctx: Context): InferredType {
  if (val === null || val === undefined) {
    return { kind: 'null' };
  }

  if (typeof val === 'string') {
    return { kind: 'string' };
  }

  if (typeof val === 'boolean') {
    return { kind: 'boolean' };
  }

  if (typeof val === 'number') {
    const isInteger = Number.isInteger(val);
    return { kind: 'number', isInteger, isDouble: !isInteger };
  }

  if (Array.isArray(val)) {
    if (val.length === 0) {
      return { kind: 'array', elementType: { kind: 'unknown' } };
    }
    const elemPath = [...path, 'item'];
    let elemType = inferType(val[0], elemPath, ctx);
    for (let i = 1; i < val.length; i++) {
      elemType = mergeTypes(elemType, inferType(val[i], elemPath, ctx), ctx);
    }
    return { kind: 'array', elementType: elemType };
  }

  if (typeof val === 'object') {
    const rawName = path.length > 0 ? path.join(' ') : 'Root';
    const className = getUniqueClassName(rawName, ctx);
    const fields: Record<string, FieldInfo> = {};

    for (const [key, childVal] of Object.entries(val)) {
      const childType = inferType(childVal, [...path, key], ctx);
      const isNull = childVal === null || childType.kind === 'null';
      const tsKey = isValidIdentifier(key) ? key : JSON.stringify(key);
      const dartField = sanitizeDartIdentifier(key);

      fields[key] = {
        originalKey: key,
        tsKey,
        dartField,
        type: childType,
        optional: false,
        nullable: isNull,
      };
    }

    const objType: InferredType & { kind: 'object' } = {
      kind: 'object',
      className,
      fields,
    };
    ctx.models.set(className, objType);
    return objType;
  }

  return { kind: 'unknown' };
}

function buildModelContext(json: any, rootName: string): { rootType: InferredType; models: Array<InferredType & { kind: 'object' }> } {
  const ctx: Context = {
    usedNames: new Set([rootName]),
    models: new Map(),
  };

  let rootType: InferredType;
  if (typeof json === 'object' && json !== null && !Array.isArray(json)) {
    const fields: Record<string, FieldInfo> = {};
    for (const [key, childVal] of Object.entries(json)) {
      const childType = inferType(childVal, [key], ctx);
      const isNull = childVal === null || childType.kind === 'null';
      const tsKey = isValidIdentifier(key) ? key : JSON.stringify(key);
      const dartField = sanitizeDartIdentifier(key);

      fields[key] = {
        originalKey: key,
        tsKey,
        dartField,
        type: childType,
        optional: false,
        nullable: isNull,
      };
    }
    rootType = {
      kind: 'object',
      className: rootName,
      fields,
    };
    ctx.models.set(rootName, rootType as any);
  } else if (Array.isArray(json)) {
    rootType = inferType(json, ['item'], ctx);
  } else {
    rootType = inferType(json, ['root'], ctx);
  }

  // Topological / ordered models list
  const models = Array.from(ctx.models.values());
  return { rootType, models };
}

// ----------------------------------------------------
// TypeScript Generator
// ----------------------------------------------------
function typeToTs(t: InferredType, nullable: boolean, optional: boolean): string {
  let base = 'unknown';
  if (t.kind === 'string') base = 'string';
  else if (t.kind === 'number') base = 'number';
  else if (t.kind === 'boolean') base = 'boolean';
  else if (t.kind === 'null') base = 'null';
  else if (t.kind === 'unknown') base = 'unknown';
  else if (t.kind === 'array') base = `${typeToTs(t.elementType, false, false)}[]`;
  else if (t.kind === 'object') base = t.className;

  if (nullable && base !== 'null' && base !== 'unknown') {
    base = `${base} | null`;
  }
  return base;
}

export function toTypeScript(json: any, rootName: string): string {
  const { rootType, models } = buildModelContext(json, rootName);

  if (models.length === 0) {
    return `export type ${rootName} = ${typeToTs(rootType, false, false)};\n`;
  }

  const out: string[] = [];

  // If root was an array, emit type alias
  if (rootType.kind === 'array') {
    out.push(`export type ${rootName} = ${typeToTs(rootType, false, false)};\n`);
  }

  for (const m of models) {
    out.push(`export interface ${m.className} {`);
    for (const f of Object.values(m.fields)) {
      const opt = f.optional ? '?' : '';
      const typeStr = typeToTs(f.type, f.nullable, f.optional);
      out.push(`  ${f.tsKey}${opt}: ${typeStr};`);
    }
    out.push('}\n');
  }

  return out.join('\n');
}

// ----------------------------------------------------
// Zod Generator
// ----------------------------------------------------
function typeToZod(t: InferredType, nullable: boolean, optional: boolean): string {
  let base = 'z.unknown()';
  if (t.kind === 'string') base = 'z.string()';
  else if (t.kind === 'number') base = 'z.number()';
  else if (t.kind === 'boolean') base = 'z.boolean()';
  else if (t.kind === 'null') base = 'z.null()';
  else if (t.kind === 'unknown') base = 'z.unknown()';
  else if (t.kind === 'array') base = `z.array(${typeToZod(t.elementType, false, false)})`;
  else if (t.kind === 'object') base = `${t.className}Schema`;

  if (nullable) base = `${base}.nullable()`;
  if (optional) base = `${base}.optional()`;
  return base;
}

export function toZod(json: any, rootName: string): string {
  const { rootType, models } = buildModelContext(json, rootName);

  const out: string[] = ['import { z } from "zod";\n'];

  // Root is non-object (e.g. array)
  if (rootType.kind !== 'object') {
    // Generate sub-models first
    for (const m of models) {
      out.push(`export const ${m.className}Schema = z.object({`);
      for (const f of Object.values(m.fields)) {
        const zodField = typeToZod(f.type, f.nullable, f.optional);
        out.push(`  ${f.tsKey}: ${zodField},`);
      }
      out.push('});\n');
      out.push(`export type ${m.className} = z.infer<typeof ${m.className}Schema>;\n`);
    }

    const rootZod = typeToZod(rootType, false, false);
    out.push(`export const ${rootName}Schema = ${rootZod};\n`);
    out.push(`export type ${rootName} = z.infer<typeof ${rootName}Schema>;\n`);
    return out.join('\n');
  }

  // Children models first, then root model
  const subModels = models.filter((m) => m.className !== rootName);
  for (const m of subModels) {
    out.push(`export const ${m.className}Schema = z.object({`);
    for (const f of Object.values(m.fields)) {
      const zodField = typeToZod(f.type, f.nullable, f.optional);
      out.push(`  ${f.tsKey}: ${zodField},`);
    }
    out.push('});\n');
    out.push(`export type ${m.className} = z.infer<typeof ${m.className}Schema>;\n`);
  }

  const rootModel = models.find((m) => m.className === rootName);
  if (rootModel) {
    out.push(`export const ${rootName}Schema = z.object({`);
    for (const f of Object.values(rootModel.fields)) {
      const zodField = typeToZod(f.type, f.nullable, f.optional);
      out.push(`  ${f.tsKey}: ${zodField},`);
    }
    out.push('});\n');
    out.push(`export type ${rootName} = z.infer<typeof ${rootName}Schema>;\n`);
  }

  return out.join('\n');
}

// ----------------------------------------------------
// Dart Generator
// ----------------------------------------------------
function typeToDart(t: InferredType): string {
  if (t.kind === 'string') return 'String';
  if (t.kind === 'number') {
    if (t.isInteger) return 'int';
    if (t.isDouble) return 'double';
    return 'num';
  }
  if (t.kind === 'boolean') return 'bool';
  if (t.kind === 'array') return `List<${typeToDart(t.elementType)}>`;
  if (t.kind === 'object') return t.className;
  return 'dynamic';
}

function dartFromJsonExpr(f: FieldInfo): string {
  const t = f.type;
  const access = `json['${f.originalKey}']`;

  if (t.kind === 'string') {
    return `${access} as String?`;
  }
  if (t.kind === 'number') {
    if (t.isInteger) return `(${access} as num?)?.toInt()`;
    if (t.isDouble) return `(${access} as num?)?.toDouble()`;
    return `${access} as num?`;
  }
  if (t.kind === 'boolean') {
    return `${access} as bool?`;
  }
  if (t.kind === 'array') {
    const elemType = typeToDart(t.elementType);
    if (t.elementType.kind === 'object') {
      return `(${access} as List<dynamic>?)?.map((e) => ${t.elementType.className}.fromJson(e as Map<String, dynamic>)).toList()`;
    }
    return `(${access} as List<dynamic>?)?.map((e) => e as ${elemType}).toList()`;
  }
  if (t.kind === 'object') {
    return `${access} != null ? ${t.className}.fromJson(${access} as Map<String, dynamic>) : null`;
  }
  return access;
}

export function toDart(json: any, rootName: string): string {
  const { rootType, models } = buildModelContext(json, rootName);

  if (models.length === 0) {
    return `// Simple primitive response\ntypedef ${rootName} = ${typeToDart(rootType)};\n`;
  }

  const out: string[] = [];

  for (const m of models) {
    const fields = Object.values(m.fields);
    out.push(`class ${m.className} {`);

    // Fields
    for (const f of fields) {
      const typeStr = typeToDart(f.type);
      const nullable = typeStr === 'dynamic' ? '' : '?';
      out.push(`  final ${typeStr}${nullable} ${f.dartField};`);
    }
    out.push('');

    // Constructor
    out.push(`  ${m.className}({`);
    for (const f of fields) {
      out.push(`    this.${f.dartField},`);
    }
    out.push('  });');
    out.push('');

    // fromJson
    out.push(`  factory ${m.className}.fromJson(Map<String, dynamic> json) {`);
    out.push(`    return ${m.className}(`);
    for (const f of fields) {
      out.push(`      ${f.dartField}: ${dartFromJsonExpr(f)},`);
    }
    out.push('    );');
    out.push('  }');
    out.push('}\n');
  }

  return out.join('\n');
}

