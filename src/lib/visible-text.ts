import { DomHandler, Parser } from 'htmlparser2';
import { Element } from 'domhandler';
import serialize from 'dom-serializer';
import { compile } from 'css-select';
import { parse as parseSelector } from 'css-what';
import type { AttributeSelector, Selector } from 'css-what';
import { isTag, isText, isComment, hasChildren, textContent, findAll, findOne, prependChild, removeElement, appendChild, prepend } from 'domutils';
import { randomBytes } from 'node:crypto';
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

// Elements a browser reads as raw text, or as markup depending on whether scripts run, where the
// parser here builds elements: a style element inside one is text to a mail client and a sheet
// here, or the other way round. A sheet in one makes the sheets unreadable (see gatherStyle())
const RAW_TEXT_IN_BROWSER = new Set(['noframes', 'noembed', 'iframe', 'plaintext', 'noscript', 'xmp', 'textarea', 'title']);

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
// Past the budget no rule is applied, and the text stays in front of the model as it did before
// style sheets were read at all
const RULE_WORK_BUDGET = 10_000_000;

// A media query is honored only when it holds for every reader: no narrower than the smallest
// phone, no wider than any screen. A sheet or a block for some readers only is not read, and when it
// sets anything the hiding check reads, no sheet is trusted (see sheetRules())
const ALWAYS_MIN_WIDTH = 320;
const ALWAYS_MAX_WIDTH = 4000;

// The start of an Outlook conditional comment's text, "[if mso]>", "[if gte mso 9]>" and the like.
// The condition is bounded, and holds no markup or quotes: a "<!--" inside a title or an attribute
// value is no comment to a browser, and one whose condition reaches across a tag or a quote is
// that, not an Outlook section to unwrap
const CONDITIONAL_OPEN = /^\[if [^\]<>"']{0,200}\]>/i;
// What is left of a downlevel-revealed opener, "<!--[if !mso]><!-->" or "<!--[if !mso]><!-- -->"
const REVEALED_OPEN_REST = /^<!(?:--\s*)?$/;
const CONDITIONAL_CLOSE = '<![endif]';

// The element an Outlook-only section is parsed in place of, marked with a nonce for each message
const SECTION_TAG = 'ee-conditional-section';
const SECTION_ATTRIBUTE = 'data-ee-section';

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
// Vertical padding, which a box of no height still shows (see isCollapsed())
const PADDING_PROPERTIES = ['padding', 'padding-top', 'padding-bottom', 'padding-block', 'padding-block-start', 'padding-block-end'];
const HIDING_PROPERTIES = new Set([
    'display',
    'visibility',
    'opacity',
    'font-size',
    'height',
    'max-height',
    'min-height',
    'overflow',
    'overflow-y',
    // read for what a collapsed box cannot clip (see Walk), or sizes it after all (isCollapsed())
    'position',
    'block-size',
    'min-block-size',
    'max-block-size',
    'overflow-clip-margin',
    ...PADDING_PROPERTIES
]);

// The same properties found in raw style text, for style that is not read rule by rule
const HIDING_IN_TEXT = new RegExp(`(?:^|[{;\\s"'])(?:${[...HIDING_PROPERTIES].join('|')})\\s*:`, 'i');

// Whether style text nothing here reads rule by rule sets what the hiding check reads. A backslash
// counts too: CSS allows escapes in a property name, which no check here decodes
const mentionsHiding = (text: string): boolean => text.includes('\\') || HIDING_IN_TEXT.test(text);

// The hiding properties an element inside can set again: they are inherited, so text inside an
// element that is hidden by one of them shows when something inside it sets the property itself.
// A negative text indent is not among the hiding properties at all: it moves the first line only,
// and how much of the text that line holds depends on the font and the width, which are unknown
const INHERITED_HIDING = new Set(['visibility', 'font-size']);

// Elements that set the font size again by the browser's own style: a table in a document without a
// doctype, and form controls in any
const FONT_RESET_TAGS = new Set(['table', 'button', 'textarea', 'select', 'input']);

// Elements that are block-level by the browser's own style. A box of no height collapses only when
// it is block-level: height does not apply to an inline element, and every element a browser does
// not know, "o:p" among them, is inline. A table and its parts grow to fit what they hold, and the
// root and the body pass their overflow to the viewport, so neither list holds them
const BLOCK_TAGS = new Set([
    'address',
    'article',
    'aside',
    'blockquote',
    'center',
    'dd',
    'details',
    'dir',
    'div',
    'dl',
    'dt',
    'figcaption',
    'figure',
    'footer',
    'form',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'header',
    'hgroup',
    'li',
    'main',
    'menu',
    'nav',
    'ol',
    'p',
    'pre',
    'section',
    'summary',
    'ul'
]);
// Elements a box of no height does not hide whatever their display: a fieldset draws its legend in
// its border and pads itself, a dialog pads itself, form controls carry padding and text of their
// own, and the root and the body pass their overflow to the viewport
const UNCOLLAPSIBLE_TAGS = new Set(['html', 'body', 'fieldset', 'legend', 'dialog', 'button', 'textarea', 'select', 'option', 'optgroup', 'input']);

const BLOCK_DISPLAYS = new Set(['block', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'list-item', 'flow-root']);

// Sizes that set the height again in other words, and a margin the clipping is drawn out by
const COLLAPSE_UNDOING = ['block-size', 'min-block-size', 'max-block-size', 'overflow-clip-margin'];

// A length of zero that holds whatever the box sits in. A percentage is resolved against the parent
// and becomes auto when the parent's height is, which is the usual case
const isAbsoluteZero = (value: string | undefined): boolean => /^0(?:\.0*)?(?:px|pt|pc|em|rem|ex|ch|cm|mm|in|q|vh|vw|vmin|vmax)?$/.test(value || '');

// The vertical overflow as it resolves: the shorthand and the longhand in the order they apply, and
// the second value of a two-value shorthand
function overflowY(applied: Declarations): string {
    let value = '';
    for (const [property, declared] of applied) {
        if (property === 'overflow') {
            const values = declared.split(/\s+/);
            value = values[1] || values[0];
        } else if (property === 'overflow-y') {
            value = declared;
        }
    }
    return value;
}

/**
 * Whether a box of no height clips everything in it: the preheader trick. Only where it holds for
 * every reader, so a block-level box, an absolute zero, nothing that sets a minimum height or a size
 * again or draws the clipping out, no vertical padding (overflow clips at the padding edge, so text
 * shows in the padding) and a vertical overflow that resolves to hidden or clip
 */
function isCollapsed(applied: Declarations, style: Map<string, string>, element: HtmlElement): boolean {
    if (UNCOLLAPSIBLE_TAGS.has(element.name)) {
        return false;
    }
    const display = style.get('display');
    const blockLevel = display ? BLOCK_DISPLAYS.has(display) : BLOCK_TAGS.has(element.name);
    if (!blockLevel || !(isAbsoluteZero(style.get('height')) || isAbsoluteZero(style.get('max-height')))) {
        return false;
    }
    if ((style.has('min-height') && !isAbsoluteZero(style.get('min-height'))) || COLLAPSE_UNDOING.some(property => style.has(property))) {
        return false;
    }
    for (const property of PADDING_PROPERTIES) {
        if (style.has(property) && !style.get(property)!.split(/\s+/).every(isAbsoluteZero)) {
            return false;
        }
    }
    const overflow = overflowY(applied);
    return overflow === 'hidden' || overflow === 'clip';
}

// A font size that hides text: zero in any unit, or below a pixel with a unit. A number without a
// unit is read only in quirks mode, and a webmail shows the message in its own standards-mode page
const isHidingFontSize = (value: string): boolean => /^0(?:\.0*)?(?:[a-z]+|%)?$/.test(value) || /^0?\.\d+(?:px|pt)$/.test(value);

/**
 * How an element is hidden by what applies to it, the last value for a property winning (see
 * appliedDeclarations() for the order). "final" when nothing inside it can show text again: no
 * display, the hidden attribute, an opacity a child's own can only lower further. "inherited" when
 * it is hidden by visibility or a font size below a pixel, which an element inside can set again.
 * "collapsed" for a box of no height that clips its content, which an element inside escapes when
 * it is positioned against something outside the box. Only what reliably hides text for every
 * reader counts: negative positions, indents and colors depend on other properties, so they are
 * left alone rather than dropping text the reader sees
 */
function hiding(applied: Declarations, element: HtmlElement, hiddenAttributeTrusted: boolean): '' | 'final' | 'inherited' | 'collapsed' {
    const hiddenAttribute = hiddenAttributeTrusted && 'hidden' in element.attribs;
    if (!applied.length) {
        // most elements: no rule matched and no style attribute
        return hiddenAttribute ? 'final' : '';
    }
    const style = new Map(applied.map(([property, value]) => [property, value]));
    const value = (property: string): string => style.get(property) || '';

    if (
        value('display') === 'none' ||
        // the hidden attribute is a user agent rule, which an author display value overrides
        (hiddenAttribute && !style.has('display')) ||
        parseFloat(value('opacity')) < 0.1
    ) {
        return 'final';
    }
    if (isCollapsed(applied, style, element)) {
        return 'collapsed';
    }
    if (value('visibility') === 'hidden' || value('visibility') === 'collapse' || isHidingFontSize(value('font-size'))) {
        return 'inherited';
    }
    return '';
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

// A media query list that holds whoever reads the message: "screen", "all and (min-width: 0)" and
// the like
function isUnconditionalQuery(queries: string): boolean {
    return queries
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
 * What the style sheets say about hiding, or null when they cannot be read faithfully. Every rule a
 * mail client would apply has to be read for a rule that hides to be trusted: a rule left unread
 * may be the one that shows the element again, and then text every reader sees would be taken from
 * the model. So when any rule that sets something the check reads is left unread (inside a
 * conditional or unknown at-rule, behind an @import, past the rule cap, with an escaped property
 * name) the sheets count for nothing and only the style attributes do, as before sheets were read
 *
 * @returns The rules in sheet order, each with only the declarations the check reads
 */
function sheetRules(css: string): SheetRule[] | null {
    if (css.includes('\\')) {
        // an escape in a property name or a selector is one no check here decodes
        return null;
    }
    const rules: SheetRule[] = [];
    let start = 0;
    for (let i = 0; i < css.length;) {
        const end = skipNoise(css, i);
        if (end !== i) {
            i = end;
            continue;
        }
        const char = css[i];
        if (char === ';' || char === '}') {
            // the end of a statement, or of a media block that was entered. A sheet another one
            // imports holds rules nothing here reads
            if (/^\s*@import\b/i.test(css.substring(start, i))) {
                return null;
            }
            start = ++i;
            continue;
        }
        if (char !== '{') {
            i++;
            continue;
        }
        const prelude = withoutNoise(css.substring(start, i), true).trim();
        const media = /^@media\s+(.+)$/i.exec(prelude);
        if (media && isUnconditionalQuery(media[1])) {
            // entered, so that its rules are read next
            i = start = i + 1;
            continue;
        }
        const close = blockEnd(css, i);
        const block = css.substring(i + 1, close);
        i = start = close + 1;
        if (prelude.startsWith('@')) {
            // any other at-rule is not read, so it must not set what the check reads
            if (mentionsHiding(block)) {
                return null;
            }
            continue;
        }
        const found = declarations(block).filter(([property]) => HIDING_PROPERTIES.has(property));
        if (prelude && found.length) {
            if (rules.length >= MAX_HIDING_RULES) {
                return null;
            }
            rules.push({ selector: prelude, declarations: found });
        }
    }
    return rules;
}

// The selector tokens a rule may use. A pseudo-class or a pseudo-element is left out: the structural
// pseudo-classes (:nth-child() and the like) are matched by counting siblings, which is quadratic in
// a long list of them, and :has() recurses as deep as the document goes. The sibling combinators
// scan the siblings before an element for every element tested, so they are left out too
const MATCHABLE_TOKENS = new Set(['tag', 'universal', 'attribute', 'descendant', 'child']);

// A class or id selector, which css-what marks for case-insensitive matching in quirks mode
const isQuirksName = (token: Selector): token is AttributeSelector => token.type === 'attribute' && token.ignoreCase === 'quirks';

// Table parts, whose place in the tree the parser here and a browser decide differently: a browser
// adds a tbody around rows the markup left without one, moves content that is not a table part out
// in front of the table, and in quirks mode keeps a paragraph open around a table. The tree is
// brought in line for the first and checked for the others (see normalizeTables()), and a selector
// that names a table part is not matched at all
const TABLE_TAGS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'colgroup', 'col']);

const isRoot = (token: Selector | undefined): boolean => !!token && token.type === 'tag' && (token.name === 'html' || token.name === 'body');

/**
 * The selector as the matcher reads it, or null for one it cannot match as a mail client does: the
 * same parse decides what is allowed, what it costs and what is compiled, so the three cannot
 * disagree. "html > ..." and "body > ..." are refused too: the parser builds neither around a
 * fragment, so what is a child of the root there cannot be told
 */
function matchableSelector(selector: string): Selector[][] | null {
    if (selector.length > MAX_SELECTOR_LENGTH) {
        return null;
    }
    let parsed: Selector[][];
    try {
        parsed = parseSelector(selector);
    } catch {
        return null;
    }
    const matchable = (part: Selector[]): boolean =>
        part.every(token => MATCHABLE_TOKENS.has(token.type) && !(token.type === 'tag' && TABLE_TAGS.has(token.name))) &&
        !part.some((token, i) => isRoot(token) && part[i + 1]?.type === 'child');
    return parsed.every(matchable) ? parsed : null;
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
            value += isQuirksName(token) && token.name === 'id' && token.action === 'equals' ? 1_000_000 : 1000;
        } else if (token.type === 'tag') {
            value += 1;
        }
    }
    return value;
}

/**
 * A part without a leading "html" or "body" before a descendant combinator. A browser builds both
 * around any fragment, the parser builds only what the message wrote, so "body p" would match
 * nothing in a message without a body element where a mail client matches every paragraph. Before
 * a descendant combinator the two match the same elements anywhere in the document
 */
function withoutImpliedRoot(part: Selector[]): Selector[] {
    let start = 0;
    while (start + 2 < part.length && isRoot(part[start]) && part[start + 1].type === 'descendant') {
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

/** What the hiding check may rely on: the sheet rules, and whether the style attributes and the
 * hidden attribute still hold */
interface StyleTrust {
    rules: HidingRule[];
    /** Whether a style attribute is what applies, with no sheet left unread that could override it */
    inline: boolean;
    /** Whether the hidden attribute is, with no sheet left unread that could set a display */
    hiddenAttribute: boolean;
}

/**
 * When the sheets are not read, they apply no rule, and the style attributes and the hidden
 * attribute count only where nothing unread could override them: an "!important" declaration
 * overrides a style attribute, an imported or linked sheet could hold one, an escaped property
 * name in a style attribute is one no check here decodes, and any author display value overrides
 * the hidden attribute
 */
function unread(parsed: ParsedDocument): StyleTrust {
    const texts = [parsed.css, ...parsed.conditionalStyle];
    const inline = !parsed.externalStyle && !parsed.escapedInline && !texts.some(text => text.includes('!') || /@import/i.test(text));
    return { rules: [], inline, hiddenAttribute: inline && !texts.some(text => /(?:^|[{;\s"'])display\s*:/i.test(text)) };
}

/**
 * Compiles the rules of the message's own style sheets that the hiding check reads, one entry for
 * each part of a selector list since each part has a specificity of its own, in the order the
 * cascade weighs them. This is the one place that decides whether the sheets can be trusted, and
 * they are not, so no rule is returned at all, whenever a rule a mail client would apply is left
 * unread: leaving out one rule could leave out the one that shows text again, and then text every
 * reader sees would be taken from the model. Each early return below is one way that happens
 */
function readStyle(parsed: ParsedDocument): StyleTrust {
    if (
        // the document was cut short, by the length or the nesting limit, so a sheet may follow unread
        parsed.truncated ||
        // something the parser flagged: a linked sheet, an escape in a style attribute, a parser
        // differential, a table a browser builds otherwise
        parsed.unreadableStyle ||
        // a sheet one client applies and another does not: in a conditional comment, or for some media
        parsed.conditionalStyle.some(mentionsHiding) ||
        // more style than is read
        parsed.css.length > MAX_STYLE_LENGTH
    ) {
        return unread(parsed);
    }
    // an at-rule, an @import, an escape or more rules than are read (see sheetRules())
    const read = sheetRules(parsed.css);
    if (!read) {
        return unread(parsed);
    }
    const rules: HidingRule[] = [];
    let work = 0;
    for (const [order, { selector, declarations }] of read.entries()) {
        // a selector that cannot be matched as a mail client matches it
        const matchable = matchableSelector(selector);
        if (!matchable) {
            return unread(parsed);
        }
        // a class or id that a quirks-mode client matches whatever the case and a standards-mode one
        // does not, where the two could disagree: a document without a doctype is in quirks mode
        // when a client shows it as its own page, and in the standards mode of the page around it
        // when a webmail shows it inline
        const caseMatters = (token: Selector): boolean => isQuirksName(token) && (parsed.mixedCaseNames || /[A-Z]/.test(token.value));
        if (matchable.some(part => part.some(caseMatters))) {
            return unread(parsed);
        }
        // or more work than matching is allowed
        work += parsed.elements * matchable.reduce((sum, part) => sum + selectorCost(part, parsed.maxDepth), 0);
        if (work > RULE_WORK_BUDGET) {
            return unread(parsed);
        }
        for (const part of matchable) {
            // weighed as written, matched without the root the parser did not build
            rules.push({ test: compile([withoutImpliedRoot(part)]), declarations, specificity: specificity(part), order });
        }
    }
    return { rules: rules.sort((a, b) => a.specificity - b.specificity || a.order - b.order), inline: true, hiddenAttribute: true };
}

/** What one parse found besides the document, for the hiding rules */
interface ParsedDocument {
    document: HtmlDocument;
    /** How many elements the document has */
    elements: number;
    /** How deep the deepest of them sits */
    maxDepth: number;
    /** The text of the style elements every mail client applies, joined */
    css: string;
    /** The text of the style that only some clients apply: in a conditional comment, or for some media */
    conditionalStyle: string[];
    /** Whether something applies style that cannot be read here (see NestingLimitHandler) */
    unreadableStyle: boolean;
    /** Whether a class or id attribute holds an uppercase letter (see readStyle()) */
    mixedCaseNames: boolean;
    /** Whether a style sheet is loaded from elsewhere */
    externalStyle: boolean;
    /** Whether a style attribute holds an escape */
    escapedInline: boolean;
    /** Whether the document was cut short before the parser reached its end */
    truncated: boolean;
}

// Builds the document as the parser reads it and stops reading once an element opens deeper than
// MAX_NESTING: the parser stack, and with it the cost of every element that follows, stays bounded.
// What was read until then is kept, the rest is left out the way text past the length limit is.
// The count follows the parser's own events, which close the elements it closes on its own too. The
// handler also gathers what the hiding rules need to know, so that takes no walk of its own
class NestingLimitHandler extends DomHandler {
    elements = 0;
    maxDepth = 0;
    sheets: HtmlElement[] = [];
    /** The style elements for some readers only (a media attribute that does not hold for all) */
    conditionalSheets: HtmlElement[] = [];
    /** Something applies styles that cannot be read here */
    unreadableStyle = false;
    /** A class or id attribute holds an uppercase letter */
    mixedCaseNames = false;
    /** A style sheet is loaded from elsewhere */
    externalStyle = false;
    /** A style attribute holds an escape */
    escapedInline = false;
    /** The parser stopped before the end of the document */
    stopped = false;
    /** The tables, for normalizeTables() */
    tables: HtmlElement[] = [];
    private reader!: Parser;
    // whether the parser last closed a paragraph on its own, before the next element opened
    private closedParagraph = false;

    override onparserinit(parser: Parser): void {
        super.onparserinit(parser);
        this.reader = parser;
    }

    override onopentag(name: string, attribs: Record<string, string>): void {
        super.onopentag(name, attribs);
        // the stack starts with the document itself
        const depth = this.tagStack.length - 1;
        this.elements++;
        this.maxDepth = Math.max(this.maxDepth, depth);
        this.gatherStyle(name, attribs);
        if (name === 'table') {
            this.tables.push(this.tagStack[this.tagStack.length - 1] as HtmlElement);
            if (this.closedParagraph) {
                // a quirks-mode browser keeps the paragraph open around the table, where the parser
                // here closes it as a standards-mode one does
                this.unreadableStyle = true;
            }
        }
        this.closedParagraph = false;
        if (depth > MAX_NESTING) {
            this.stopped = true;
            this.reader.pause();
        }
    }

    override onclosetag(name?: string, implied?: boolean): void {
        this.closedParagraph = !!implied && name === 'p';
        super.onclosetag();
    }

    // A browser ends a comment at "--!>" and a CDATA section, which HTML has not, at the first ">",
    // where the parser here reads on to "-->" and "]]>": a style element between the two ends is a
    // sheet to a mail client and comment text here
    override oncomment(data: string): void {
        super.oncomment(data);
        if (data.includes('--!>') || (data.startsWith('[CDATA[') && data.includes('>'))) {
            this.unreadableStyle = true;
        }
    }

    private gatherStyle(name: string, attribs: Record<string, string>): void {
        // a class or id a quirks-mode document matches whatever the case, a standards-mode one not
        if (!this.mixedCaseNames && (/[A-Z]/.test(attribs.class || '') || /[A-Z]/.test(attribs.id || ''))) {
            this.mixedCaseNames = true;
        }
        // an escaped property name in a style attribute is one no check here decodes
        if (attribs.style && attribs.style.includes('\\')) {
            this.unreadableStyle = true;
            this.escapedInline = true;
        }
        if (name === 'link' && /\bstylesheet\b/i.test(attribs.rel || '')) {
            // a sheet loaded from elsewhere holds rules nothing here reads
            this.unreadableStyle = true;
            this.externalStyle = true;
        }
        if (name === 'plaintext') {
            // a browser reads everything after it as text, sheets included
            this.unreadableStyle = true;
        }
        if (name === 'svg' || name === 'math') {
            // a browser parses foreign content by other rules than the parser here: a style element
            // in MathML is no sheet, one in SVG decodes entities and comments, and title or script
            // in SVG hold markup rather than text
            this.unreadableStyle = true;
        }
        if (name !== 'style' || (attribs.type && attribs.type.trim().toLowerCase() !== 'text/css')) {
            // a browser applies no sheet of another type
            return;
        }
        const sheet = this.tagStack[this.tagStack.length - 1] as HtmlElement;
        const ancestors = this.tagStack.slice(1, -1) as HtmlElement[];
        if (ancestors.some(element => element.name === 'template')) {
            // never rendered, so never applied
            return;
        }
        if (ancestors.some(element => RAW_TEXT_IN_BROWSER.has(element.name))) {
            this.unreadableStyle = true;
            return;
        }
        if (attribs.media && !isUnconditionalQuery(attribs.media)) {
            // applied to some readers only, which counts once its text is known (readStyle())
            this.conditionalSheets.push(sheet);
            return;
        }
        this.sheets.push(sheet);
    }
}

/**
 * Where each comment ends, found the way a browser finds it: at the first "-->" or "--!>", with
 * "<!-->" and "<!--->" empty comments and one that never ends running to the end. The two endings
 * are searched for once each and reused while they lie ahead, so the scan stays linear however many
 * comments there are
 */
class CommentScanner {
    private readonly html: string;
    // where each ending was last found: undefined before the first search, -1 when there is none left
    private dash: number | undefined;
    private bang: number | undefined;

    constructor(html: string) {
        this.html = html;
    }

    private next(token: string, cached: number | undefined, from: number): number {
        return cached !== undefined && (cached < 0 || cached >= from) ? cached : this.html.indexOf(token, from);
    }

    /** The comment opening at `start` ("<!--"): where its text starts and ends, and where it ends */
    comment(start: number): { dataStart: number; dataEnd: number; end: number } {
        const dataStart = start + 4;
        for (const empty of ['>', '->']) {
            if (this.html.startsWith(empty, dataStart)) {
                return { dataStart, dataEnd: dataStart, end: dataStart + empty.length };
            }
        }
        const dash = (this.dash = this.next('-->', this.dash, dataStart));
        const bang = (this.bang = this.next('--!>', this.bang, dataStart));
        if (bang >= 0 && (dash < 0 || bang < dash)) {
            return { dataStart, dataEnd: bang, end: bang + 4 };
        }
        if (dash >= 0) {
            return { dataStart, dataEnd: dash, end: dash + 3 };
        }
        return { dataStart, dataEnd: this.html.length, end: this.html.length };
    }
}

/**
 * Reads Outlook's conditional comments as the clients that show the message do, and collects the
 * parts only some of them apply:
 * - "<!--[if mso]>...<![endif]-->" is one comment to every client but Outlook for Windows, which
 *   shows what it wraps. That content is kept, as it always was, so Outlook-only text is read too
 * - "<!--[if !mso]><!-->...<!--<![endif]-->" is two comments around content every client but
 *   Outlook shows. The two comments stay comments and the content stays where it is
 * - every other comment is left for the parser, ended where a browser ends it
 * Removing the markers piece by piece used to leave a bare "<!--" behind the revealed closer, which
 * the parser read as a comment running over the rest of the message: the pattern email builders
 * write in every message, and all of it past the first such section was left out
 *
 * @returns The HTML, and the text of each conditional section that holds a style element: Outlook
 *     applies such a sheet and the other clients do not, or the other way round
 */
function stripConditionalComments(html: string, nonce: string | null): { html: string; styled: string[]; sections: string[] } {
    const scanner = new CommentScanner(html);
    const styled: string[] = [];
    const sections: string[] = [];
    const collect = (section: string): void => {
        if (/<style[\s>]/i.test(section)) {
            styled.push(section);
        }
    };
    let output = '';
    let from = 0;
    let revealed = -1;
    for (let start = html.indexOf('<!--'); start >= 0; start = html.indexOf('<!--', from)) {
        const { dataStart, dataEnd, end } = scanner.comment(start);
        const data = html.substring(dataStart, dataEnd);
        const open = CONDITIONAL_OPEN.exec(data);
        const rest = open ? data.substring(open[0].length) : '';
        const closed = open && rest.toLowerCase().endsWith(CONDITIONAL_CLOSE);
        const content = closed ? rest.substring(0, rest.length - CONDITIONAL_CLOSE.length) : '';
        if (closed) {
            collect(content);
        } else if (open && REVEALED_OPEN_REST.test(rest)) {
            revealed = end;
        } else if (data.toLowerCase() === CONDITIONAL_CLOSE && revealed >= 0) {
            collect(html.substring(revealed, start));
            revealed = -1;
        } else if (open && end === html.length) {
            // one that never closes is a comment to the end everywhere but in Outlook
            collect(rest);
        }
        // Outlook-only content is kept, unless it opens a comment of its own: a browser ended the
        // section at its first "-->", but unwrapped, that "<!--" would start a comment running over
        // what follows. It is parsed on its own and put in place of a marker element afterwards
        // (see placeSections()), so what it opens and leaves open (a style element, a hidden div,
        // a quote) ends with it rather than taking in text every client shows. Anything else is a
        // comment to every client, written so the parser ends it where a browser does: the parser
        // here reads on past "--!>"
        if (nonce !== null && closed && !content.includes('<!--')) {
            output += `${html.substring(from, start)}<${SECTION_TAG} ${SECTION_ATTRIBUTE}="${nonce}-${sections.length}"></${SECTION_TAG}>`;
            sections.push(content);
        } else {
            output += `${html.substring(from, start)}<!--${data}-->`;
        }
        from = end;
    }
    if (revealed >= 0) {
        collect(html.substring(revealed));
    }
    return { html: output + html.substring(from), styled, sections };
}

// What each part of a table may hold as a browser builds it. Anything else, text included, a
// browser moves out in front of the table
const TABLE_CONTENT: Record<string, Set<string>> = {
    table: new Set(['caption', 'colgroup', 'thead', 'tbody', 'tfoot', 'tr', 'script', 'style', 'template']),
    thead: new Set(['tr', 'script', 'style', 'template']),
    tbody: new Set(['tr', 'script', 'style', 'template']),
    tfoot: new Set(['tr', 'script', 'style', 'template']),
    tr: new Set(['td', 'th', 'script', 'style', 'template'])
};

/**
 * Builds the tables as a browser does where the parser here builds them otherwise: rows written
 * straight into a table get the tbody a browser puts around them, and content that is not a table
 * part (a paragraph, text) moves out in front of the table, so a selector sees the same parents and
 * the text converter, which reads only cells, reads it as the reader sees it. The moves are the
 * plain cases of the browser's rules, not all of them, so a table that needed one leaves the sheets
 * unread (see readStyle())
 *
 * @returns Whether a table held content a browser moves
 */
function normalizeTables(tables: HtmlElement[]): boolean {
    let moved = false;
    for (const table of tables) {
        let body: Element | null = null;
        for (const child of [...table.children]) {
            if (isTag(child) && child.name === 'tr') {
                if (!body) {
                    body = new Element('tbody', {});
                    prepend(child, body);
                }
                // moves it out of the table, siblings and parent kept right
                appendChild(body, child);
            } else if (isTag(child) || (isText(child) && /\S/.test(child.data))) {
                body = null;
            }
        }

        const misplaced: HtmlNode[] = [];
        const collect = (part: HtmlElement): void => {
            const allowed = TABLE_CONTENT[part.name];
            for (const child of part.children) {
                if ((isText(child) && /\S/.test(child.data)) || (isTag(child) && !allowed.has(child.name))) {
                    misplaced.push(child);
                } else if (isTag(child) && TABLE_CONTENT[child.name]) {
                    collect(child);
                }
            }
        };
        collect(table);
        for (const node of misplaced) {
            // in front of the table, in the order they were written
            removeElement(node);
            prepend(table, node);
            moved = true;
        }
    }
    return moved;
}

function parse(markup: string): NestingLimitHandler {
    const handler = new NestingLimitHandler();
    new Parser(handler).end(markup);
    if (normalizeTables(handler.tables)) {
        handler.unreadableStyle = true;
    }
    return handler;
}

/**
 * Puts each Outlook-only section in place of its marker, parsed on its own. Its sheets apply in
 * Outlook only, so they join the style some clients apply; whatever else it found counts as the
 * document's own
 *
 * @returns The text of the sections' sheets, or null when a marker is not where an element is: the
 *     scanner took a "<!--" for a comment where the parser read it as part of an attribute value or
 *     of a style or title element, and the marker there would be read as markup that is not the
 *     message's (its quotes end an attribute value early, and what follows becomes elements)
 */
function placeSections(handler: NestingLimitHandler, sections: string[], nonce: string): string[] | null {
    const conditional: string[] = [];
    if (!sections.length) {
        // most messages: no marker was written, and the random nonce matches none the message wrote
        return conditional;
    }
    // a marker the message wrote itself carries no nonce
    const markers = findAll(node => node.name === SECTION_TAG && (node.attribs[SECTION_ATTRIBUTE] || '').startsWith(`${nonce}-`), handler.root.children);
    if (markers.length !== sections.length) {
        return null;
    }
    for (const marker of markers) {
        const section = parse(sections[Number(marker.attribs[SECTION_ATTRIBUTE].substring(nonce.length + 1))] || '');
        conditional.push(...section.sheets.concat(section.conditionalSheets).map(sheet => textContent(sheet)));
        handler.elements += section.elements;
        // an upper bound, for the cost estimate of the hiding rules
        handler.maxDepth += section.maxDepth;
        handler.unreadableStyle = handler.unreadableStyle || section.unreadableStyle;
        handler.mixedCaseNames = handler.mixedCaseNames || section.mixedCaseNames;
        handler.externalStyle = handler.externalStyle || section.externalStyle;
        handler.escapedInline = handler.escapedInline || section.escapedInline;
        handler.stopped = handler.stopped || section.stopped;
        for (const node of [...section.root.children]) {
            prepend(marker, node);
        }
        removeElement(marker);
    }
    return conditional;
}

/**
 * Parses the message with its Outlook-only sections put in place. When a section's marker did not
 * land as an element (see placeSections()), the message is parsed again with every section left as
 * the comment it was written as, so it tokenizes byte for byte as a browser reads it; Outlook-only
 * text is then not read, which no other client shows either
 */
function parseWithSections(source: string): { handler: NestingLimitHandler; conditional: string[] } {
    const nonce = randomBytes(8).toString('hex');
    const unwrapped = stripConditionalComments(source, nonce);
    const handler = parse(unwrapped.html);
    const placed = placeSections(handler, unwrapped.sections, nonce);
    if (placed) {
        return { handler, conditional: unwrapped.styled.concat(placed) };
    }
    const kept = stripConditionalComments(source, null);
    return { handler: parse(kept.html), conditional: kept.styled };
}

function parseDocument(html: string): ParsedDocument {
    const source = truncate(html, MAX_HTML_LENGTH);
    const { handler, conditional } = parseWithSections(source);
    return {
        document: handler.root,
        elements: handler.elements,
        maxDepth: handler.maxDepth,
        css: handler.sheets.map(sheet => textContent(sheet)).join('\n'),
        conditionalStyle: conditional.concat(handler.conditionalSheets.map(sheet => textContent(sheet))),
        unreadableStyle: handler.unreadableStyle,
        mixedCaseNames: handler.mixedCaseNames,
        externalStyle: handler.externalStyle,
        escapedInline: handler.escapedInline,
        truncated: handler.stopped || source.length !== String(html ?? '').length
    };
}

function hasText(node: HtmlNode): boolean {
    if (isText(node)) {
        return /\S/.test(node.data || '');
    }
    return hasChildren(node) && node.children.some(hasText);
}

/**
 * The declarations that apply to an element, in the order of the cascade, so the last one for a
 * property is the one that holds: the matching rules by specificity and then by their place in the
 * sheet, then the style attribute, then the "!important" declarations of the rules in the same
 * order, then those of the style attribute. Weighing them any other way would let a sender show
 * text to every reader that the summary leaves out
 *
 * @param rules - In cascade order, as readStyle() returns them
 */
function appliedDeclarations(element: HtmlElement, rules: HidingRule[], inlineTrusted: boolean): Declarations {
    const matched: Declarations = [];
    for (const rule of rules) {
        if (rule.test(element)) {
            matched.push(...rule.declarations);
        }
    }
    // only what the check reads, so an element styled for color and fonts alone has nothing to weigh
    const inline = inlineTrusted && element.attribs.style ? declarations(element.attribs.style).filter(([property]) => HIDING_PROPERTIES.has(property)) : [];
    if (!matched.length && !inline.some(declaration => declaration[2])) {
        return inline;
    }
    const normal: Declarations = [];
    const important: Declarations = [];
    for (const declaration of [...matched, ...inline]) {
        (declaration[2] ? important : normal).push(declaration);
    }
    // the rules come before the attribute in both, so this is the cascade order
    return normal.concat(important);
}

/** What an element, or anything inside it, sets that shows text an ancestor hides */
interface Reach {
    /** An inherited hiding property set again */
    setsInherited: boolean;
    /** A position that takes it out of a collapsed box */
    escapes: boolean;
}

/**
 * The walk over the document: what it counts, the rules it tests each element against, and what it
 * learned about each element, so no element is tested twice
 */
class Walk {
    hiddenElements = 0;
    invisibleCharacters = 0;
    private readonly trust: StyleTrust;
    private readonly appliedCache = new Map<HtmlElement, Declarations>();
    private readonly reachCache = new Map<HtmlElement, Reach>();

    constructor(trust: StyleTrust) {
        this.trust = trust;
    }

    // Kept only for an element whose declarations were read ahead of the walk, by reach(), and
    // dropped when the walk reaches it, since no element is reached twice
    private applied(element: HtmlElement, keep: boolean): Declarations {
        const cached = this.appliedCache.get(element);
        if (cached) {
            if (!keep) {
                this.appliedCache.delete(element);
            }
            return cached;
        }
        const applied = appliedDeclarations(element, this.trust.rules, this.trust.inline);
        if (keep) {
            this.appliedCache.set(element, applied);
        }
        return applied;
    }

    // What the element or anything inside it sets that shows text an ancestor hides (see Reach).
    // One walk of each subtree, however deep the hidden ancestors are nested
    private reach(element: HtmlElement): Reach {
        let reach = this.reachCache.get(element);
        if (!reach) {
            reach = this.insideReach(element);
            let position = '';
            for (const [property, value] of this.applied(element, true)) {
                reach.setsInherited = reach.setsInherited || INHERITED_HIDING.has(property);
                position = property === 'position' ? value : position;
            }
            reach.escapes = reach.escapes || position === 'absolute' || position === 'fixed';
            reach.setsInherited = reach.setsInherited || FONT_RESET_TAGS.has(element.name);
            this.reachCache.set(element, reach);
        }
        return reach;
    }

    private insideReach(element: HtmlElement): Reach {
        const reach: Reach = { setsInherited: false, escapes: false };
        for (const child of element.children) {
            if (isTag(child)) {
                const { setsInherited, escapes } = this.reach(child);
                reach.setsInherited = reach.setsInherited || setsInherited;
                reach.escapes = reach.escapes || escapes;
                if (reach.setsInherited && reach.escapes) {
                    break;
                }
            }
        }
        return reach;
    }

    isHidden(element: HtmlElement): boolean {
        const hidden = hiding(this.applied(element, false), element, this.trust.hiddenAttribute);
        // an element whose hiding something inside it can undo is kept when something does: what is
        // left of its own text then reaches the model, rather than text a reader sees being taken
        // from it
        if (hidden === 'inherited') {
            return !this.insideReach(element).setsInherited;
        }
        if (hidden === 'collapsed') {
            return !this.insideReach(element).escapes;
        }
        return hidden === 'final';
    }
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
        if (walk.isHidden(child)) {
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
    const parsed = parseDocument(html);
    const { document } = parsed;
    const links = collectLinks(document);
    // the rules are read before the style elements go with everything else that is not rendered
    const walk = new Walk(readStyle(parsed));
    stripHidden(document, walk);
    surfaceHead(document);
    return { links, hiddenElements: walk.hiddenElements, invisibleCharacters: walk.invisibleCharacters, html: () => serialize(document) };
}

/**
 * Removes the characters that take no space on screen
 */
function visibleText(input: unknown): { text: string; invisibleCharacters: number } {
    const text = String(input ?? '');
    const matches = text.match(INVISIBLE_CHARS);
    return { text: matches ? text.replace(INVISIBLE_CHARS, '') : text, invisibleCharacters: matches ? matches.length : 0 };
}

export { visibleHtml, visibleText, INVISIBLE_CHARS, MAX_HTML_LENGTH, MAX_LINK_TEXT_LENGTH, MAX_NESTING };
