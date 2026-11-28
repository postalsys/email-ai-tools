import { DomHandler, Parser } from 'htmlparser2';
import serialize from 'dom-serializer';
import { compile } from 'css-select';
import { parse as parseSelector } from 'css-what';
import type { Selector } from 'css-what';
import { isTag, isText, isComment, hasChildren, textContent, findAll, findOne, prependChild, removeElement } from 'domutils';
import { truncate } from './token-estimate.js';

// The node types of the parsed document, as the parser and domutils declare them
type HtmlDocument = DomHandler['root'];
type HtmlNode = HtmlDocument['children'][number];
type HtmlElement = ReturnType<typeof findAll>[number];

/** A link of the message: its target and the text a reader takes as its destination */
export interface MessageLink {
    href: string;
    text: string;
}

/** What visibleHtml() found */
export interface VisibleHtml {
    /** Every link the HTML carries, hidden or not */
    links: MessageLink[];
    /** How many styled-away elements carrying text were dropped */
    hiddenElements: number;
    /** How many invisible characters were dropped */
    invisibleCharacters: number;
    /** The visible HTML, serialised only when asked for */
    html: () => string;
}

// What the reader never sees must not reach the model either: an email can carry instructions
// for an AI in text a mail client does not render, and the summary has to describe the message
// as it looks to the person it was sent to. The links are collected before anything is removed,
// because the checks run on them must see every link the message carries, hidden or not

// Elements whose content is never rendered as text
const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'title', 'iframe', 'object', 'embed']);

// Everything here runs synchronously in the process that called it, so how much of a message is
// read has to be this library's decision rather than the sender's. The HTML is cut before it is
// parsed; the text of a link is cut to what a reader could take in as its destination
const MAX_HTML_LENGTH = 1024 * 1024;
const MAX_LINK_TEXT_LENGTH = 1024;

// The style sheets of a message are read for the rules that hide text or show it again. How much of
// them is read, how many such rules are applied and how long a selector may be are bounded, since
// every rule is tested against every element
const MAX_STYLE_LENGTH = 128 * 1024;
const MAX_HIDING_RULES = 100;
const MAX_SELECTOR_LENGTH = 512;

// How deep elements may nest before the rest of the document is left out. The parser's work grows
// with the square of the depth and every walk over the document recurses: a megabyte of nothing but
// opening tags took the parser and the link scan more than ten seconds, and then overflowed the
// stack. Real mail nests a few dozen levels, a layout of tables in tables a hundred or two. The
// HTML to text converter reads no deeper than this either, so nothing it would have shown is lost
const MAX_NESTING = 500;

// The work the hiding rules may cost, as tests of a selector against an element, a descendant
// combinator counting once for every level it may have to climb. Ten million such tests take about
// half a second; ordinary mail, a few thousand elements and a few dozen rules, stays far below it.
// A rule past the budget is not applied, and its text stays in front of the model as it did before
// style sheets were read at all
const RULE_WORK_BUDGET = 10_000_000;

// A media query is honored only when it holds for every reader: no narrower than the smallest
// phone, no wider than any screen. A rule that hides text for some readers only is left alone,
// because dropping what part of the audience sees would hide it from the model as well
const ALWAYS_MIN_WIDTH = 320;
const ALWAYS_MAX_WIDTH = 4000;

// Outlook for Windows shows what a conditional comment wraps; the markers go, the content stays.
// The condition is bounded: an opening marker that never closes used to be scanned to the end
// of the document, once for every marker, which is quadratic
const CONDITIONAL_COMMENT = /<!--\[if [^\]]{0,200}\]>|<!\[endif\]-->/gi;

// Characters that take no space on screen: zero-width joiners and spaces, soft hyphens, the
// bidirectional controls and the word joiner. Removing them changes nothing the reader sees and
// stops them splitting words the model should recognise or reordering text it should read
const INVISIBLE_CHARS = /[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\u2066-\u206f\ufeff]/g;

// Where a comment or a quoted string that starts at `i` ends, or `i` when neither starts there. One
// that never closes runs to the end of the text, so a scan never restarts from every opening marker
function skipNoise(text: string, i: number): number {
    if (text[i] === '/' && text[i + 1] === '*') {
        const end = text.indexOf('*/', i + 2);
        return end < 0 ? text.length : end + 2;
    }
    const quote = text[i];
    if (quote !== '"' && quote !== "'") {
        return i;
    }
    for (let j = i + 1; j < text.length; j++) {
        if (text[j] === '\\') {
            j++;
        } else if (text[j] === quote) {
            return j + 1;
        }
    }
    return text.length;
}

// The text with each comment, and each quoted string unless `keepStrings`, replaced by a space, in
// one pass. A declaration carries no strings worth reading, a selector does
function withoutNoise(input: string, keepStrings: boolean): string {
    let output = '';
    let from = 0;
    for (let i = 0; i < input.length;) {
        const end = skipNoise(input, i);
        if (end === i) {
            i++;
        } else if (keepStrings && input[i] !== '/') {
            i = end;
        } else {
            output += `${input.substring(from, i)} `;
            i = from = end;
        }
    }
    return output + input.substring(from);
}

// A list of declarations as lower-case property and value pairs, each marked when it carries
// "!important", in the order they apply: a later one for the same property wins
type Declarations = Array<[string, string, boolean]>;

function declarations(input: string): Declarations {
    const list: Declarations = [];
    for (const declaration of withoutNoise(input, false).split(';')) {
        const match = /^\s*([a-z-]+)\s*:\s*([^!]*)(!\s*important)?/i.exec(declaration);
        if (match) {
            list.push([match[1].toLowerCase(), match[2].trim().toLowerCase(), !!match[3]]);
        }
    }
    return list;
}

// The properties the hiding check reads. A style sheet rule that sets none of them cannot hide an
// element or show one again, so it is not matched at all
const HIDING_PROPERTIES = new Set(['display', 'visibility', 'opacity', 'font-size', 'text-indent', 'height', 'max-height', 'overflow', 'overflow-y']);

const isClipped = (value: string | undefined): boolean => value === 'hidden' || value === 'clip';

/**
 * Whether an element is hidden by what applies to it, the last value for a property winning (see
 * appliedDeclarations() for the order). Only what reliably hides text for every reader counts: a
 * box of zero size hides nothing unless its overflow is clipped as well, and negative positions
 * depend on other properties, so those are left alone rather than dropping text the reader sees
 *
 * @param applied - The declarations in the order they apply
 * @param hiddenAttribute - Whether the element carries the hidden attribute
 */
function isHidden(applied: Declarations, hiddenAttribute: boolean): boolean {
    if (!applied.length) {
        // most elements: no rule matched and no style attribute
        return hiddenAttribute;
    }
    const style = new Map(applied.map(([property, value]) => [property, value]));
    const value = (property: string): string => style.get(property) || '';
    const number = (property: string): number => parseFloat(value(property));

    // the hidden attribute is a user agent rule, which an author display value overrides
    if (value('display') === 'none' || (hiddenAttribute && !style.has('display'))) {
        return true;
    }
    if (value('visibility') === 'hidden' || value('visibility') === 'collapse') {
        return true;
    }
    if (number('opacity') < 0.1) {
        return true;
    }
    // zero in any unit, or below one pixel
    const fontSize = number('font-size');
    if (fontSize === 0 || (fontSize < 1 && /^[\d.]+(?:px|pt)?$/.test(value('font-size')))) {
        return true;
    }
    if (number('text-indent') <= -1000) {
        return true;
    }
    // the preheader trick: a box of no height that clips what is in it
    return (number('height') === 0 || number('max-height') === 0) && (isClipped(style.get('overflow')) || isClipped(style.get('overflow-y')));
}

// Whether one condition of a media query holds for every reader
function alwaysTrueCondition(condition: string): boolean {
    if (condition === 'all' || condition === 'screen') {
        return true;
    }
    const match = /^\(\s*(min|max)-(?:device-)?width\s*:\s*([\d.]+)(px)?\s*\)$/.exec(condition);
    if (!match) {
        return false;
    }
    const width = Number(match[2]);
    if (!match[3] && width !== 0) {
        return false;
    }
    return match[1] === 'min' ? width <= ALWAYS_MIN_WIDTH : width >= ALWAYS_MAX_WIDTH;
}

// "@media screen", "@media all and (min-width: 0)" and the like: a block whose rules apply
// whoever reads the message. Any other at-rule is conditional, or not a block of rules at all
function isUnconditionalMedia(prelude: string): boolean {
    const match = /^@media\s+(.+)$/i.exec(prelude);
    if (!match) {
        return false;
    }
    return match[1]
        .toLowerCase()
        .split(',')
        .some(query =>
            query
                .trim()
                .replace(/^only\s+/, '')
                .split(/\s+and\s+/)
                .every(condition => alwaysTrueCondition(condition.trim()))
        );
}

// Where the block opening at `start` closes, nested blocks, comments and strings skipped
function blockEnd(css: string, start: number): number {
    let depth = 0;
    for (let i = start; i < css.length;) {
        const end = skipNoise(css, i);
        if (end !== i) {
            i = end;
            continue;
        }
        if (css[i] === '{') {
            depth++;
        } else if (css[i] === '}' && --depth === 0) {
            return i;
        }
        i++;
    }
    return css.length;
}

/** A style sheet rule that sets something the hiding check reads */
interface SheetRule {
    selector: string;
    declarations: Declarations;
}

/**
 * Reads a style sheet for the rules that set what the hiding check reads, in one pass. The rules of
 * an unconditional media block count as the sheet's own; every other at-rule is skipped whole
 *
 * @returns The rules in sheet order, each with only the declarations the check reads
 */
function sheetRules(css: string): SheetRule[] {
    const rules: SheetRule[] = [];
    let start = 0;
    for (let i = 0; i < css.length && rules.length < MAX_HIDING_RULES;) {
        const end = skipNoise(css, i);
        if (end !== i) {
            i = end;
            continue;
        }
        const char = css[i];
        if (char === ';' || char === '}') {
            // the end of a statement such as @import, or of a media block that was entered
            start = ++i;
            continue;
        }
        if (char !== '{') {
            i++;
            continue;
        }
        const prelude = withoutNoise(css.substring(start, i), true).trim();
        if (prelude.startsWith('@')) {
            // entered, so that its rules are read next, or left out with everything in it
            i = start = isUnconditionalMedia(prelude) ? i + 1 : blockEnd(css, i) + 1;
            continue;
        }
        const close = blockEnd(css, i);
        const found = declarations(css.substring(i + 1, close)).filter(([property]) => HIDING_PROPERTIES.has(property));
        if (prelude && found.length) {
            rules.push({ selector: prelude, declarations: found });
        }
        i = start = close + 1;
    }
    return rules;
}

// The selector tokens a rule may use. A pseudo-class or a pseudo-element leaves the rule out whole: a
// pseudo-element hides no text of the element itself, the structural pseudo-classes (:nth-child()
// and the like) are matched by counting siblings, which is quadratic in a long list of them, and
// :has() recurses as deep as the document goes. The sibling combinators scan the siblings before an
// element for every element tested, so they are left out for the same reason
const MATCHABLE_TOKENS = new Set(['tag', 'universal', 'attribute', 'descendant', 'child']);

/**
 * The selector as the matcher reads it, or null for one the hiding rules do not use: the same parse
 * decides what is allowed, what it costs and what is compiled, so the three cannot disagree
 */
function matchableSelector(selector: string): Selector[][] | null {
    if (selector.length > MAX_SELECTOR_LENGTH) {
        return null;
    }
    let parsed: Selector[][];
    try {
        parsed = parseSelector(selector);
    } catch {
        // a selector the engine does not know
        return null;
    }
    return parsed.every(part => part.every(token => MATCHABLE_TOKENS.has(token.type))) ? parsed : null;
}

/**
 * What testing one part of a selector list against one element may cost, in tests: the depth of
 * the document for every descendant combinator in it, since each one climbs the ancestors of the
 * element. The child combinator climbs one level and costs nothing more
 */
function selectorCost(part: Selector[], maxDepth: number): number {
    return maxDepth ** part.filter(token => token.type === 'descendant').length;
}

/**
 * The specificity of one part of a selector list, as one number that sorts the way the three
 * counts do: ids, then classes and attributes, then types. No part a hiding rule may use comes
 * near a thousand of any of them, the selector length limit sees to that
 */
function specificity(part: Selector[]): number {
    let value = 0;
    for (const token of part) {
        if (token.type === 'attribute') {
            // "#p" is an id selector, "[id=p]" an attribute selector that weighs like a class: the
            // parser gives both the same token and marks only the shorthand with quirks-mode case
            value += token.name === 'id' && token.action === 'equals' && token.ignoreCase === 'quirks' ? 1_000_000 : 1000;
        } else if (token.type === 'tag') {
            value += 1;
        }
    }
    return value;
}

/**
 * A part without a leading "html" or "body". A browser builds both around any fragment, the parser
 * builds only what the message wrote, so "body p" would match nothing in a message without a body
 * element where a mail client matches every paragraph. Leaving one out would let a rule that shows
 * text again fail to match while a plainer one that hides it does
 */
function withoutImpliedRoot(part: Selector[]): Selector[] {
    let start = 0;
    while (
        start + 2 < part.length &&
        part[start].type === 'tag' &&
        ['html', 'body'].includes((part[start] as { name: string }).name) &&
        ['descendant', 'child'].includes(part[start + 1].type)
    ) {
        start += 2;
    }
    return start ? part.slice(start) : part;
}

/** One part of a rule's selector list, ready to be tested against an element */
interface HidingRule {
    test: (element: HtmlElement) => boolean;
    declarations: Declarations;
    specificity: number;
    /** Where the rule sits in the sheet, which decides between parts of equal specificity */
    order: number;
}

/**
 * Compiles the rules of the message's own style sheets that the hiding check reads, one entry for
 * each part of a selector list since each part has a specificity of its own, for as long as the
 * estimated cost of matching them stays within RULE_WORK_BUDGET. A rule is taken whole or not at
 * all: half of a list would leave out the part that shows an element again
 */
function hidingRules(parsed: ParsedDocument): HidingRule[] {
    const css = parsed.sheets.map(sheet => textContent(sheet)).join('\n');
    const rules: HidingRule[] = [];
    let work = 0;
    sheetRules(css).forEach(({ selector, declarations }, order) => {
        const matchable = matchableSelector(selector);
        if (!matchable) {
            return;
        }
        const cost = parsed.elements * matchable.reduce((sum, part) => sum + selectorCost(part, parsed.maxDepth), 0);
        if (work + cost > RULE_WORK_BUDGET) {
            return;
        }
        work += cost;
        for (const part of matchable) {
            // weighed as written, matched without the root the parser did not build
            const matched = withoutImpliedRoot(part);
            rules.push({ test: compile([matched]), declarations, specificity: specificity(part), order });
        }
    });
    // the order the cascade weighs them in, so the walk applies them as it finds them
    return rules.sort((a, b) => a.specificity - b.specificity || a.order - b.order);
}

/** What one parse found besides the document, for the hiding rules */
interface ParsedDocument {
    document: HtmlDocument;
    /** How many elements the document has */
    elements: number;
    /** How deep the deepest of them sits */
    maxDepth: number;
    /** The style elements, the first MAX_STYLE_LENGTH characters of them */
    sheets: HtmlElement[];
}

// Builds the document as the parser reads it and stops reading once an element opens deeper than
// MAX_NESTING: the parser stack, and with it the cost of every element that follows, stays bounded.
// What was read until then is kept, the rest is left out the way text past the length limit is.
// The count follows the parser's own events, which close the elements it closes on its own too. The
// handler also counts what the hiding rules need to know, so that takes no walk of its own
class NestingLimitHandler extends DomHandler {
    elements = 0;
    maxDepth = 0;
    sheets: HtmlElement[] = [];
    private reader!: Parser;
    private depth = 0;

    override onparserinit(parser: Parser): void {
        super.onparserinit(parser);
        this.reader = parser;
    }

    override onopentag(name: string, attribs: Record<string, string>): void {
        super.onopentag(name, attribs);
        this.elements++;
        this.maxDepth = Math.max(this.maxDepth, ++this.depth);
        if (name === 'style') {
            this.sheets.push(this.tagStack[this.tagStack.length - 1] as HtmlElement);
        }
        if (this.depth > MAX_NESTING) {
            this.reader.pause();
        }
    }

    override onclosetag(): void {
        this.depth--;
        super.onclosetag();
    }
}

function parseDocument(html: string): ParsedDocument {
    const handler = new NestingLimitHandler();
    new Parser(handler).end(html);

    // only as many sheets as fit the style budget, the last one cut
    const sheets: HtmlElement[] = [];
    let length = 0;
    for (const sheet of handler.sheets) {
        if (length >= MAX_STYLE_LENGTH) {
            break;
        }
        length += textContent(sheet).length;
        sheets.push(sheet);
    }
    return { document: handler.root, elements: handler.elements, maxDepth: handler.maxDepth, sheets };
}

function hasText(node: HtmlNode): boolean {
    if (isText(node)) {
        return /\S/.test(node.data || '');
    }
    return hasChildren(node) && node.children.some(hasText);
}

/** What the walk over the document counts, and the rules it tests each element against */
interface Walk {
    hiddenElements: number;
    invisibleCharacters: number;
    rules: HidingRule[];
}

/**
 * The declarations that apply to an element, in the order of the cascade, so the last one for a
 * property is the one that holds: the matching rules by specificity and then by their place in the
 * sheet, then the style attribute, then the "!important" declarations of the rules in the same
 * order, then those of the style attribute. Weighing them any other way would let a sender show
 * text to every reader that the summary leaves out: a later rule with a plainer selector would
 * hide what an earlier, more specific one shows
 *
 * @param rules - In cascade order, as hidingRules() returns them
 */
function appliedDeclarations(element: HtmlElement, rules: HidingRule[]): Declarations {
    const matched: Declarations = [];
    for (const rule of rules) {
        if (rule.test(element)) {
            matched.push(...rule.declarations);
        }
    }
    const inline = element.attribs.style ? declarations(element.attribs.style) : [];
    if (!matched.length && !inline.some(declaration => declaration[2])) {
        return inline;
    }
    const normal = (declaration: Declarations[number]): boolean => !declaration[2];
    const important = (declaration: Declarations[number]): boolean => declaration[2];
    return [...matched.filter(normal), ...inline.filter(normal), ...matched.filter(important), ...inline.filter(important)];
}

// Each element is tested as the walk reaches it, so nothing under an element that was removed is
// ever tested
function stripHidden(node: HtmlNode | HtmlDocument, walk: Walk): void {
    if (!hasChildren(node)) {
        return;
    }
    node.children = node.children.filter(child => {
        if (isComment(child)) {
            return false;
        }
        if (isText(child)) {
            // before the conversion, which would turn a zero-width space into a plain one
            const cleaned = child.data.replace(INVISIBLE_CHARS, '');
            walk.invisibleCharacters += child.data.length - cleaned.length;
            child.data = cleaned;
            return true;
        }
        if (!isTag(child)) {
            return true;
        }
        if (HIDDEN_TAGS.has(child.name)) {
            return false;
        }
        if (isHidden(appliedDeclarations(child, walk.rules), 'hidden' in child.attribs)) {
            // a layout element with no text in it is not hidden content, only a spacer
            if (hasText(child)) {
                walk.hiddenElements++;
            }
            return false;
        }
        return true;
    });
    for (const child of node.children) {
        stripHidden(child, walk);
    }
}

// What the reader takes as the link: its text, and the alt and title of an image standing in
// for it
function linkText(node: HtmlElement): string {
    const parts = [textContent(node), node.attribs.title || ''];
    for (const image of findAll(child => child.name === 'img', node.children)) {
        parts.push(image.attribs.alt || '', image.attribs.title || '');
    }
    return truncate(parts.join(' ').replace(/\s+/g, ' ').trim(), MAX_LINK_TEXT_LENGTH);
}

function collectLinks(document: HtmlDocument): MessageLink[] {
    const targets = findAll(
        node => ((node.name === 'a' || node.name === 'area') && !!node.attribs.href) || (node.name === 'form' && !!node.attribs.action),
        document.children
    );
    return targets.map(node => ({ href: node.attribs.href || node.attribs.action, text: linkText(node) }));
}

// A browser shows flow content a message put inside <head>, the converter reads only <body>:
// what is left of the head after the metadata went moves to the front of the body
function surfaceHead(document: HtmlDocument): void {
    const head = findOne(node => node.name === 'head', document.children);
    if (!head) {
        return;
    }
    const body = findOne(node => node.name === 'body', document.children);
    if (!body) {
        head.name = 'div';
        return;
    }
    for (const child of head.children.slice().reverse()) {
        prependChild(body, child);
    }
    removeElement(head);
}

/**
 * Parses an HTML message once: every link it carries, for the checks, and the document as the
 * reader sees it, for the model
 */
function visibleHtml(html: string): VisibleHtml {
    const parsed = parseDocument(truncate(html, MAX_HTML_LENGTH).replace(CONDITIONAL_COMMENT, ''));
    const { document } = parsed;
    const links = collectLinks(document);
    // the rules are read before the style elements go with everything else that is not rendered
    const walk: Walk = { hiddenElements: 0, invisibleCharacters: 0, rules: hidingRules(parsed) };
    stripHidden(document, walk);
    surfaceHead(document);
    return { links, hiddenElements: walk.hiddenElements, invisibleCharacters: walk.invisibleCharacters, html: () => serialize(document) };
}

/**
 * Removes the characters that take no space on screen
 *
 */
function visibleText(input: unknown): { text: string; invisibleCharacters: number } {
    const text = String(input ?? '');
    const matches = text.match(INVISIBLE_CHARS);
    return { text: matches ? text.replace(INVISIBLE_CHARS, '') : text, invisibleCharacters: matches ? matches.length : 0 };
}

export { visibleHtml, visibleText, INVISIBLE_CHARS, MAX_HTML_LENGTH, MAX_LINK_TEXT_LENGTH, MAX_NESTING };
