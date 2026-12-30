import type { ErrorCategory, ExerciseEvaluationRule } from '../types/learning';

export interface StaticDiagnostic {
  line: number;
  severity: 'error' | 'warning' | 'info' | 'pass';
  category: ErrorCategory | 'check';
  message: string;
  suggestion?: string;
}

export interface EvaluationResult {
  passed: boolean;
  score: number; // 0..100
  mode: 'static-analysis';
  summary: string;
  diagnostics: StaticDiagnostic[];
  passedChecks: number;
  totalChecks: number;
}

function findLineNumber(code: string, pattern: RegExp): number {
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (pattern.test(lines[i])) return i + 1;
  }
  return 1;
}

/**
 * Checks bracket/brace/paren balance using a simple stack, ignoring string literals and line comments.
 */
export function checkDelimiterBalance(code: string): StaticDiagnostic | null {
  const stack: { ch: string; line: number }[] = [];
  const pairs: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  let inString = false;
  let line = 1;

  for (let i = 0; i < code.length; i += 1) {
    const ch = code[i];
    const next = code[i + 1];

    if (ch === '\n') {
      line += 1;
      continue;
    }
    if (!inString && ch === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i += 1;
      line += 1;
      continue;
    }
    if (ch === '"' && code[i - 1] !== '\\') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push({ ch, line });
    } else if (ch === ')' || ch === '}' || ch === ']') {
      const top = stack.pop();
      if (!top || top.ch !== pairs[ch]) {
        return {
          line,
          severity: 'error',
          category: 'compiler',
          message: `Unmatched closing delimiter '${ch}'.`,
          suggestion: top
            ? `Expected closing match for '${top.ch}' opened on line ${top.line}.`
            : 'Remove the extra closing delimiter or add its matching opening symbol.',
        };
      }
    }
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return {
      line: unclosed.line,
      severity: 'error',
      category: 'compiler',
      message: `Unclosed delimiter '${unclosed.ch}'.`,
      suggestion: `Add the corresponding closing delimiter before the end of the file.`,
    };
  }
  return null;
}

/**
 * Deterministic client-side static analysis for educational Rust exercises.
 * Explicitly never claims to execute rustc or produce genuine compiler binaries.
 */
export function evaluateRustRules(
  code: string,
  rules: ExerciseEvaluationRule[]
): EvaluationResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      passed: false,
      score: 0,
      mode: 'static-analysis',
      summary: 'No code submitted. Enter your solution before running evaluation.',
      diagnostics: [
        {
          line: 1,
          severity: 'error',
          category: 'compiler',
          message: 'Empty editor buffer.',
        },
      ],
      passedChecks: 0,
      totalChecks: Math.max(1, rules.length),
    };
  }

  const diagnostics: StaticDiagnostic[] = [];
  const delimErr = checkDelimiterBalance(code);
  if (delimErr) {
    diagnostics.push(delimErr);
  }

  let passedChecks = 0;
  for (const rule of rules) {
    const regex = new RegExp(rule.pattern, 'm');
    const matched = regex.test(code);
    const ok = rule.mustMatch ? matched : !matched;
    if (ok) {
      passedChecks += 1;
      diagnostics.push({
        line: rule.mustMatch ? findLineNumber(code, regex) : 1,
        severity: 'pass',
        category: 'check',
        message: `Passed: ${rule.label}`,
      });
    } else {
      diagnostics.push({
        line: matched ? findLineNumber(code, regex) : 1,
        severity: 'error',
        category: rule.category,
        message: rule.diagnostic,
        suggestion: rule.label,
      });
    }
  }

  const totalChecks = rules.length;
  const passed = !delimErr && passedChecks === totalChecks;
  const score =
    totalChecks === 0
      ? delimErr
        ? 0
        : 100
      : Math.max(0, Math.round(((passedChecks - (delimErr ? 1 : 0)) / totalChecks) * 100));

  return {
    passed,
    score,
    mode: 'static-analysis',
    summary: passed
      ? `All ${totalChecks} deterministic checks passed.`
      : `${passedChecks} of ${totalChecks} deterministic checks passed. Review the diagnostics below.`,
    diagnostics,
    passedChecks,
    totalChecks,
  };
}

/**
 * General exploratory static analysis for the free-form Code Laboratory.
 */
export function analyzeRustSnippet(code: string): EvaluationResult {
  const diagnostics: StaticDiagnostic[] = [];
  const delim = checkDelimiterBalance(code);
  if (delim) diagnostics.push(delim);

  if (/\bunwrap\s*\(/.test(code)) {
    diagnostics.push({
      line: findLineNumber(code, /\bunwrap\s*\(/),
      severity: 'warning',
      category: 'runtime',
      message: 'Unchecked `.unwrap()` detected.',
      suggestion: 'Consider using `?`, `match`, `unwrap_or`, or `expect("context")` to avoid silent panics.',
    });
  }

  if (/\bunsafe\s*\{/.test(code)) {
    diagnostics.push({
      line: findLineNumber(code, /\bunsafe\s*\{/),
      severity: 'info',
      category: 'compiler',
      message: '`unsafe` block present.',
      suggestion: 'Document a `// SAFETY:` comment explaining the invariants upheld inside this block.',
    });
  }

  if (/\bprintln\s*\(/.test(code) && !/\bprintln!\s*\(/.test(code)) {
    diagnostics.push({
      line: findLineNumber(code, /\bprintln\s*\(/),
      severity: 'error',
      category: 'compiler',
      message: 'Missing `!` on macro invocation `println`.',
      suggestion: 'In Rust, `println!` is a declarative macro and requires an exclamation mark.',
    });
  }

  if (/let\s+\w+\s*=/.test(code) && /;\s*$/.test(code.trim()) === false) {
    diagnostics.push({
      line: code.split('\n').length,
      severity: 'info',
      category: 'logical',
      message: 'Last line has no trailing semicolon.',
      suggestion: 'In Rust this acts as an implicit return expression if inside a function body.',
    });
  }

  if (diagnostics.length === 0) {
    diagnostics.push({
      line: 1,
      severity: 'pass',
      category: 'check',
      message: 'No static structural issues detected in this snippet.',
    });
  }

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  return {
    passed: errorCount === 0,
    score: errorCount === 0 ? 100 : Math.max(20, 100 - errorCount * 35),
    mode: 'static-analysis',
    summary:
      errorCount === 0
        ? `Static inspection completed with ${diagnostics.length} note${diagnostics.length === 1 ? '' : 's'}.`
        : `Static inspection found ${errorCount} structural error${errorCount === 1 ? '' : 's'}.`,
    diagnostics,
    passedChecks: errorCount === 0 ? 1 : 0,
    totalChecks: 1,
  };
}
