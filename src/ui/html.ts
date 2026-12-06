/**
 * Tiny escaping template helper. `html\`...\`` escapes every interpolated value
 * unless it is itself the result of `html` (or `raw`). Arrays are joined.
 * null, undefined and false render as nothing. This keeps string rendering
 * short while making it hard to inject user text as markup.
 */
export class Html {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

export function raw(s: string): Html {
  return new Html(s);
}

function part(v: unknown): string {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Html) return v.value;
  if (Array.isArray(v)) return v.map(part).join('');
  return esc(v);
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): Html {
  let out = strings[0] ?? '';
  for (let i = 0; i < values.length; i++) out += part(values[i]) + (strings[i + 1] ?? '');
  return new Html(out);
}

/** Attribute present only when `on` is truthy, e.g. attr('checked', isChecked). */
export function attr(name: string, on: unknown, value?: string | number): Html {
  if (!on) return raw('');
  return raw(value === undefined ? ` ${name}` : ` ${name}="${esc(value)}"`);
}
