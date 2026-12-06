/**
 * Minimal DOM morph: update `from` in place to match `to`, keeping existing
 * elements (and so focus, caret position and pending clicks) wherever the
 * same element is still there. Elements with an id are matched by id;
 * others by position and tag.
 */

function sameKind(a: Node, b: Node): boolean {
  if (a.nodeType !== b.nodeType) return false;
  if (a.nodeType !== Node.ELEMENT_NODE) return true;
  const ea = a as Element;
  const eb = b as Element;
  if (ea.tagName !== eb.tagName) return false;
  if (ea.id !== eb.id) return false;
  if (ea instanceof HTMLInputElement && ea.type !== (eb as HTMLInputElement).type) return false;
  return true;
}

function syncAttributes(from: Element, to: Element): void {
  for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of Array.from(to.attributes)) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
}

function syncFormState(from: Element, to: Element): void {
  const focused = from.ownerDocument.activeElement === from;
  if (from instanceof HTMLInputElement) {
    if (from.type === 'checkbox' || from.type === 'radio') {
      from.checked = to.hasAttribute('checked');
    } else if (from.type !== 'file') {
      const v = to.getAttribute('value') ?? '';
      if (from.value !== v && !focused) from.value = v;
    }
  } else if (from instanceof HTMLTextAreaElement) {
    const v = to.textContent ?? '';
    if (from.value !== v && !focused) from.value = v;
  }
}

function update(from: Node, to: Node): void {
  if (from.nodeType !== Node.ELEMENT_NODE) {
    if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
    return;
  }
  syncAttributes(from as Element, to as Element);
  syncFormState(from as Element, to as Element);
  if (from instanceof HTMLTextAreaElement) return;
  morphChildren(from as Element, to as Element);
}

export function morphChildren(parent: Element, to: Element): void {
  const toKids = Array.from(to.childNodes);
  const keyed = new Map<string, Element>();
  for (const c of Array.from(parent.children)) if (c.id) keyed.set(c.id, c);
  let cursor: ChildNode | null = parent.firstChild;
  for (const t of toKids) {
    const key = t.nodeType === Node.ELEMENT_NODE ? (t as Element).id : '';
    let match: ChildNode | null = null;
    if (key) {
      const k = keyed.get(key);
      if (k && sameKind(k, t)) {
        match = k;
        keyed.delete(key);
      }
    } else if (cursor && !(cursor.nodeType === Node.ELEMENT_NODE && (cursor as Element).id) && sameKind(cursor, t)) {
      match = cursor;
    }
    if (match) {
      if (match === cursor) cursor = cursor.nextSibling;
      else parent.insertBefore(match, cursor);
      update(match, t);
    } else {
      parent.insertBefore(t, cursor);
    }
  }
  while (cursor) {
    const next: ChildNode | null = cursor.nextSibling;
    parent.removeChild(cursor);
    cursor = next;
  }
}

/** Replace the children of `el` with `markup`, morphing instead of re-creating. */
export function morphInto(el: Element, markup: string): void {
  const tpl = el.ownerDocument.createElement('template');
  tpl.innerHTML = markup;
  const holder = el.ownerDocument.createElement(el.tagName);
  holder.append(tpl.content);
  morphChildren(el, holder);
}
