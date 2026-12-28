/**
 * Server-only, inert HTML5/XML parsing for iMix's limited markup queries.
 * Direct maintained parser, adapter and selector dependencies replace the
 * vulnerable older Cheerio dependency stack. No script execution, resource
 * loading, network access, or user-controlled selectors are provided here.
 */
import { selectAll, is as matchesSelector } from 'css-select';
import { hasChildren, isTag, type AnyNode, type Element, type ParentNode } from 'domhandler';
import { prependChild, removeElement, textContent } from 'domutils';
import { parseDocument as parseXml } from 'htmlparser2';
import { parse, parseFragment, serialize } from 'parse5';
import { adapter as treeAdapter } from 'parse5-htmlparser2-tree-adapter';

const MAX_MARKUP_BYTES = 2_000_000;
const MAX_MARKUP_NODES = 100_000;
const MAX_MARKUP_DEPTH = 256;
const htmlOptions = { treeAdapter, scriptingEnabled: true };

/**
 * Bound traversal work even when markup is unusually deep or wide. Parsing is
 * inert and may repair malformed HTML; the resulting tree is checked before
 * applying selectors or serialization. Oversize data fails closed.
 */
function assertBoundedTree(root: AnyNode): void {
  const stack: Array<{ node: AnyNode; depth: number }> = [{node: root, depth: 0}];
  let count = 0;
  while (stack.length) {
    const {node, depth} = stack.pop()!;
    if (++count > MAX_MARKUP_NODES || depth > MAX_MARKUP_DEPTH) {
      throw new Error('Nội dung trang vượt quá giới hạn cấu trúc an toàn.');
    }
    if (hasChildren(node)) {
      if (node.children.length > MAX_MARKUP_NODES - count) {
        throw new Error('Nội dung trang vượt quá giới hạn cấu trúc an toàn.');
      }
      for (const child of node.children) stack.push({node: child, depth: depth + 1});
    }
  }
}

class MarkupSelection {
  constructor(private readonly nodes: AnyNode[], private readonly xmlMode: boolean) {}

  get length(): number { return this.nodes.length; }
  first(): MarkupSelection { return new MarkupSelection(this.nodes.slice(0, 1), this.xmlMode); }
  slice(start: number, end?: number): MarkupSelection {
    return new MarkupSelection(this.nodes.slice(start, end), this.xmlMode);
  }

  each(callback: (index: number, element: Element) => unknown): this {
    for (let index = 0; index < this.nodes.length; index += 1) {
      const node = this.nodes[index];
      if (isTag(node) && callback(index, node) === false) break;
    }
    return this;
  }

  find(selector: string): MarkupSelection {
    const parents = this.nodes.filter(hasChildren);
    const children = parents.flatMap(node => node.children.filter(isTag));
    return new MarkupSelection(
      selectAll(selector, children, { xmlMode: this.xmlMode, context: parents, cacheResults: false }),
      this.xmlMode
    );
  }

  children(selector: string): MarkupSelection {
    const children = this.nodes.filter(hasChildren).flatMap(node => node.children.filter(isTag));
    return new MarkupSelection(
      [...new Set(children.filter(node => matchesSelector(node, selector, { xmlMode: this.xmlMode, cacheResults: false })))],
      this.xmlMode
    );
  }

  text(): string { return textContent(this.nodes); }

  html(): string | null {
    const node = this.nodes[0];
    return node && hasChildren(node) && !this.xmlMode ? serialize(node, htmlOptions) : null;
  }

  attr(name: string): string | undefined;
  attr(name: string, value: string): this;
  attr(name: string, value?: string): string | undefined | this {
    if (value === undefined) {
      const first = this.nodes[0];
      return first && isTag(first) && Object.hasOwn(first.attribs, name) ? first.attribs[name] : undefined;
    }
    return this.each((_, node) => { node.attribs[name] = value; });
  }

  removeAttr(name: string): this {
    return this.each((_, node) => { delete node.attribs[name]; });
  }

  remove(): this {
    for (const node of this.nodes) removeElement(node);
    return this;
  }

  /** Used only to prepend iMix's fixed navigation bridge inside the HTML head. */
  prepend(markup: string): this {
    if (this.xmlMode) throw new Error('Cannot insert HTML into XML.');
    for (const parent of this.nodes.filter(hasChildren)) {
      const fragment = isTag(parent)
        ? parseFragment(parent, markup, htmlOptions)
        : parseFragment(markup, htmlOptions);
      for (const child of [...fragment.children].reverse()) {
        removeElement(child);
        prependChild(parent, child);
      }
    }
    return this;
  }
}

interface MarkupQuery {
  (selector: string | Element): MarkupSelection;
  text(): string;
  html(): string;
  root(): MarkupSelection;
}

export function loadMarkup(source: string, { xmlMode = false }: { xmlMode?: boolean } = {}): MarkupQuery {
  if (Buffer.byteLength(source, 'utf8') > MAX_MARKUP_BYTES) {
    throw new Error('Nội dung trang vượt quá giới hạn kích thước an toàn.');
  }
  // The XML parser is used only for RSS/Atom. No DTD or custom entities needed.
  if (xmlMode && /<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) {
    throw new Error('Nguồn XML có khai báo không được hỗ trợ.');
  }
  const root: ParentNode = xmlMode ? parseXml(source, { xmlMode: true }) : parse(source, htmlOptions);
  assertBoundedTree(root);
  const query = ((selector: string | Element) => typeof selector === 'string'
    ? new MarkupSelection(selectAll(selector, root, { xmlMode, cacheResults: false }), xmlMode)
    : new MarkupSelection([selector], xmlMode)) as MarkupQuery;
  query.text = () => textContent(root);
  query.html = () => {
    if (xmlMode) throw new Error('Cannot serialize XML as HTML.');
    return serialize(root, htmlOptions);
  };
  query.root = () => new MarkupSelection([root], xmlMode);
  return query;
}
