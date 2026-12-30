// Changes only what differs between the page and a new piece of HTML. Keeping the same elements keeps
// the visitor's focus, a slider they are holding, and the movement of dots on a chart.

export function morph(target: Element, html: string): void {
  const held = document.activeElement;
  const next = document.createElement("template");
  next.innerHTML = html;
  children(target, next.content);
  // Moving an element drops its focus, so hand it back.
  if (held instanceof HTMLElement && held !== document.activeElement && target.contains(held)) held.focus({ preventScroll: true });
}

const keyOf = (n: Node): string | null => (n instanceof Element ? n.getAttribute("data-k") : null);

function children(from: Node, to: Node): void {
  const keyed = new Map<string, Node>();
  for (const c of from.childNodes) {
    const k = keyOf(c);
    if (k) keyed.set(k, c);
  }
  let cur = from.firstChild;
  for (const want of [...to.childNodes]) {
    const k = keyOf(want);
    let have: Node | null = null;
    if (k) have = keyed.get(k) ?? null;
    else if (cur && !keyOf(cur) && cur.nodeName === want.nodeName) have = cur;
    if (have && have.nodeName === want.nodeName) {
      if (have === cur) cur = cur.nextSibling;
      else from.insertBefore(have, cur);
      same(have, want);
    } else from.insertBefore(want, cur);
  }
  while (cur) {
    const after = cur.nextSibling;
    from.removeChild(cur);
    cur = after;
  }
}

function same(have: Node, want: Node): void {
  if (!(have instanceof Element) || !(want instanceof Element)) {
    if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue;
    return;
  }
  // A visitor opened it, so it stays open.
  for (const { name } of [...have.attributes]) if (!want.hasAttribute(name) && name !== "open") have.removeAttribute(name);
  for (const { name, value } of [...want.attributes]) if (have.getAttribute(name) !== value) have.setAttribute(name, value);
  if (have instanceof HTMLInputElement) {
    const w = want as HTMLInputElement;
    if (have.type === "checkbox" || have.type === "radio") have.checked = w.hasAttribute("checked");
    else if (have.value !== w.value && !(have.type === "number" && have === document.activeElement)) have.value = w.value;
  }
  if (have instanceof HTMLSelectElement) {
    children(have, want);
    const picked = want.querySelector("option[selected]");
    have.value = picked?.getAttribute("value") ?? "";
    return;
  }
  children(have, want);
}
