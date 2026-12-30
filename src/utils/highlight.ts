export interface SyntaxToken {
  text: string;
  className?: string;
}

const RUST_KEYWORDS = new Set([
  'fn', 'let', 'mut', 'const', 'pub', 'struct', 'enum', 'impl', 'trait', 'for', 'in',
  'if', 'else', 'match', 'return', 'use', 'mod', 'where', 'async', 'await', 'move',
  'ref', 'unsafe', 'as', 'true', 'false', 'self', 'Self', 'super', 'loop', 'while', 'break',
  'continue', 'type', 'dyn', 'static',
]);

const PYTHON_KEYWORDS = new Set([
  'from', 'import', 'def', 'return', 'class', 'if', 'else', 'elif', 'for', 'in',
  'True', 'False', 'None', 'with', 'as', 'try', 'except',
]);

const RUST_TYPES = new Set([
  'i8', 'i16', 'i32', 'i64', 'i128', 'isize',
  'u8', 'u16', 'u32', 'u64', 'u128', 'usize',
  'f32', 'f64', 'bool', 'char', 'str', 'String', 'Vec', 'Option', 'Result',
  'Some', 'None', 'Ok', 'Err', 'Box', 'Rc', 'Arc', 'RefCell', 'Mutex', 'Duration',
  'Instant', 'CmdVel', 'NavState', 'WatchdogState', 'Packet', 'BatteryStats',
]);

/**
 * Pure, safe tokenizer for lightweight client-side syntax highlighting.
 * Renders React spans without dangerouslySetInnerHTML.
 */
export function tokenizeLine(
  line: string,
  language: 'rust' | 'python' | 'yaml' | 'xml' | 'bash' | 'cpp' = 'rust'
): SyntaxToken[] {
  if (!line) return [{ text: ' ' }];
  const tokens: SyntaxToken[] = [];

  if (language === 'bash') {
    if (line.trimStart().startsWith('#')) {
      return [{ text: line, className: 'tok-comment' }];
    }
    const parts = line.split(/(\s+)/);
    parts.forEach((p, idx) => {
      if (idx === 0 && /^(source|cd|colcon|ros2|cargo)$/.test(p)) {
        tokens.push({ text: p, className: 'tok-kw' });
      } else if (p.startsWith('--') || p.startsWith('-')) {
        tokens.push({ text: p, className: 'tok-type' });
      } else if (p.startsWith('/') || p.startsWith('~')) {
        tokens.push({ text: p, className: 'tok-str' });
      } else {
        tokens.push({ text: p });
      }
    });
    return tokens;
  }

  if (language === 'yaml') {
    if (line.trimStart().startsWith('#')) {
      return [{ text: line, className: 'tok-comment' }];
    }
    const kv = line.match(/^(\s*)([A-Za-z0-9_.\-]+)(\s*:\s*)(.*)$/);
    if (kv) {
      tokens.push({ text: kv[1] });
      tokens.push({ text: kv[2], className: 'tok-type' });
      tokens.push({ text: kv[3] });
      const val = kv[4];
      if (/^".*"$/.test(val) || /^'.*'$/.test(val)) {
        tokens.push({ text: val, className: 'tok-str' });
      } else if (/^(true|false|\d+(\.\d+)?)$/.test(val)) {
        tokens.push({ text: val, className: 'tok-num' });
      } else {
        tokens.push({ text: val });
      }
      return tokens;
    }
    if (line.trimStart().startsWith('[')) {
      return [{ text: line, className: 'tok-kw' }];
    }
    return [{ text: line }];
  }

  let i = 0;
  const isPy = language === 'python';
  while (i < line.length) {
    const ch = line[i];
    const next = line[i + 1];

    if ((!isPy && ch === '/' && next === '/') || (isPy && ch === '#')) {
      tokens.push({ text: line.slice(i), className: 'tok-comment' });
      break;
    }

    if (ch === '"' || (isPy && ch === "'")) {
      const quote = ch;
      let j = i + 1;
      while (j < line.length && (line[j] !== quote || line[j - 1] === '\\')) {
        j += 1;
      }
      j = Math.min(line.length, j + 1);
      tokens.push({ text: line.slice(i, j), className: 'tok-str' });
      i = j;
      continue;
    }

    if (!isPy && ch === "'" && /[a-zA-Z_]/.test(next || '')) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j += 1;
      tokens.push({ text: line.slice(i, j), className: 'tok-lifetime' });
      i = j;
      continue;
    }

    if (/\d/.test(ch)) {
      let j = i;
      while (j < line.length && /[0-9._a-zA-Z]/.test(line[j])) j += 1;
      tokens.push({ text: line.slice(i, j), className: 'tok-num' });
      i = j;
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j += 1;
      if (!isPy && line[j] === '!') {
        tokens.push({ text: line.slice(i, j + 1), className: 'tok-macro' });
        i = j + 1;
        continue;
      }
      const word = line.slice(i, j);
      const kwSet = isPy ? PYTHON_KEYWORDS : RUST_KEYWORDS;
      if (kwSet.has(word)) {
        tokens.push({ text: word, className: 'tok-kw' });
      } else if (!isPy && RUST_TYPES.has(word)) {
        tokens.push({ text: word, className: 'tok-type' });
      } else if (line[j] === '(') {
        tokens.push({ text: word, className: 'tok-fn' });
      } else {
        tokens.push({ text: word });
      }
      i = j;
      continue;
    }

    tokens.push({ text: ch });
    i += 1;
  }

  return tokens;
}
