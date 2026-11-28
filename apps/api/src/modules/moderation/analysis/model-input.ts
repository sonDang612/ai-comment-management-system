const INVISIBLE_FORMAT_CHARS_PATTERN = /\p{Cf}/gu;
const WHITESPACE_RUN_PATTERN = /[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+/gu;
const EDGE_SPACES_PATTERN = /^ +| +$/g;

export function normalizeModelInput(text: string): string {
  return text
    .normalize('NFKC')
    .replace(INVISIBLE_FORMAT_CHARS_PATTERN, '')
    .replace(WHITESPACE_RUN_PATTERN, ' ')
    .replace(EDGE_SPACES_PATTERN, '');
}
