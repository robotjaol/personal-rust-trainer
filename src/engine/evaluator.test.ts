import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeRustSnippet,
  checkDelimiterBalance,
  evaluateRustRules,
} from './evaluator';

test('checkDelimiterBalance detects unclosed and mismatched braces while ignoring strings and comments', () => {
  assert.equal(checkDelimiterBalance('fn main() { let s = "({["; // }\n}'), null);
  const unclosed = checkDelimiterBalance('fn main() { let x = (1 + 2;');
  assert.ok(unclosed);
  assert.equal(unclosed.severity, 'error');
  assert.equal(unclosed.line, 1);

  const mismatched = checkDelimiterBalance('fn main() { let x = [1, 2); }');
  assert.ok(mismatched);
  assert.equal(mismatched.severity, 'error');
});

test('evaluateRustRules validates passing and failing rules deterministically', () => {
  const rules = [
    {
      id: 'mut-bind',
      label: 'Declare mutable binding with let mut',
      pattern: 'let\\s+mut\\s+count',
      mustMatch: true,
      diagnostic: 'Missing `mut` keyword on `count`.',
      category: 'compiler' as const,
    },
    {
      id: 'no-unwrap',
      label: 'Avoid `.unwrap()`',
      pattern: '\\.unwrap\\s*\\(',
      mustMatch: false,
      diagnostic: 'Replace `.unwrap()` with safer handling.',
      category: 'runtime' as const,
    },
  ];

  const bad = evaluateRustRules('fn main() { let count = 0; x.unwrap(); }', rules);
  assert.equal(bad.passed, false);
  assert.equal(bad.passedChecks, 0);

  const good = evaluateRustRules('fn main() { let mut count = 0; count += 1; }', rules);
  assert.equal(good.passed, true);
  assert.equal(good.score, 100);
});

test('analyzeRustSnippet flags println missing bang and unwrap usage', () => {
  const res = analyzeRustSnippet('fn main() {\n  let x = opt.unwrap();\n  println("hi");\n}');
  assert.equal(res.passed, false);
  assert.ok(res.diagnostics.some((d) => d.message.includes('unwrap')));
  assert.ok(res.diagnostics.some((d) => d.message.includes('Missing `!`')));
});
