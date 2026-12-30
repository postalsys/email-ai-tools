// parse5, css-select, css-what, domutils and domhandler come from the CommonJS bundle in dist/vendor,
// see html-parser.cts
import {
    parse,
    parseFragment,
    serialize,
    adapter,
    compile,
    parseSelector,
    isTag,
    isText,
    isComment,
    hasChildren,
    textContent,
    findAll,
    findOne,
    removeElement,
    prepend,
    appendChild,
    prependChild
} from './html-parser.cjs';
import type { Htmlparser2TreeAdapterMap } from 'parse5-htmlparser2-tree-adapter';
import type { ChildNode, Document, Element } from 'domhandler';
import type { AttributeSelector, Selector } from 'css-what';
import { truncate } from './token-estimate.js';

// The node types of the parsed document
type HtmlDocument = Document;
type HtmlNode = ChildNode;
type HtmlElement = Element;

/** A link of the message: its target and the text a reader takes as its destination */
export interface MessageLink {
    href: string;
    text: string;
}

/** What visibleHtml() found */
export interface VisibleHtml {
    /** Every link the HTML carries, hidden or not */
    links: MessageLink[];
    /** How many hidden elements carrying text were taken out of the view */
    hiddenElements: number;
    /** The text of the hidden elements taken out that no element hides itself (hidden by the
     * sheets or a collapsed box), bounded, for the model to read as hidden text */
    hiddenText: string[];
    /** How many invisible characters were dropped */
    invisibleCharacters: number;
    /** The visible HTML, serialised only when asked for */
    html: () => string;
}

// What the reader never sees must not reach the model as the message: an email can carry
// instructions for an AI in text a mail client does not render, and the summary has to describe
// the message as it looks to the person it was sent to. Text an element hides itself is dropped;
// text hidden any other way is handed over apart from the view, as hidden text. The links are collected before anything is removed,
// because the checks run on them must see every link the message carries, hidden or not

// Elements whose content is never rendered as text. Noembed and noframes are shown only by browsers
// that support neither embeds nor frames, which no mail client is, and their content is written out
// raw, where the converter's own parser would read it as markup
const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'title', 'iframe', 'object', 'embed', 'noembed', 'noframes']);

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

// How deep elements may nest before the rest of the document is left out. The parser's scope checks
// scan the open elements, so its work grows with the square of the depth (two hundred thousand
// nested divs took five minutes), and every walk over the document recurses. Real mail nests a few dozen levels, a layout of tables in tables a hundred or two. The
// HTML to text converter reads no deeper than this either, so nothing it would have shown is lost
const MAX_NESTING = 500;

// How much the parser may place in the tree. It opens an element that was never closed again in every
// block that follows, with all its attributes, so fifteen kilobytes of markup can ask for more than a
// gigabyte of nodes. This many take about 600 ms and 400 MB; the longest message read, made of nothing
// but short elements, stays below it
const MAX_NODES = 250_000;
const MAX_ATTRIBUTE_LENGTH = 2 * MAX_HTML_LENGTH;

// How many Outlook-only sections are parsed into place. Each is a parse of its own, a fraction of a
// millisecond for the few a message has; past this many the rest stay comments, as every client but
// Outlook reads them
const MAX_SECTIONS = 1000;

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
// The condition is bounded and holds no markup or quotes, which no real condition does
const CONDITIONAL_OPEN = /^\[if [^\]<>"']{0,200}\]>/i;
// What is left of a downlevel-revealed opener, "<!--[if !mso]><!-->" or "<!--[if !mso]><!-- -->"
const REVEALED_OPEN_REST = /^<!(?:--\s*)?$/;
const CONDITIONAL_CLOSE = '<![endif]';

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
// Whether an element is SVG or MathML content rather than HTML
const isForeign = (element: HtmlElement): boolean => (element.namespace ?? HTML_NAMESPACE) !== HTML_NAMESPACE;

// What JavaScript takes as whitespace and HTML and CSS do not: a no-break space or an ideographic
// space is part of a name to them, a vertical tab a character of its own
const NON_ASCII_SPACE = /[^\S \t\n\f\r]/;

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
        } else if (text[j] === '\n' || text[j] === '\r' || text[j] === '\f') {
            // a string ends at a line break it did not escape, as CSS reads it (a bad string)
            return j;
        }
    }
    return text.length;
}

// The text without its comments, its quoted strings kept, in one pass. A comment in a selector
// joins what is around it, as tokenizing CSS does: ".a/**/.b" is ".a.b"
function withoutComments(input: string): string {
    let output = '';
    let from = 0;
    for (let i = 0; i < input.length;) {
        const end = skipNoise(input, i);
        if (end === i) {
            i++;
        } else if (input[i] !== '/') {
            i = end;
        } else {
            output += input.substring(from, i);
            i = from = end;
        }
    }
    return output + input.substring(from);
}

// A zero as CSS writes one, a digit after any dot ("0." is no number), followed by a unit
const cssZero = (units: string): RegExp => new RegExp(`^(?:0+(?:\\.0+)?|\\.0+)(?:${units})?$`);
const ABSOLUTE_ZERO = cssZero('px|pt|pc|em|rem|ex|ch|cm|mm|in|q|vh|vw|vmin|vmax');
const ZERO_FONT_SIZE = cssZero('px|pt|pc|em|rem|ex|ch|cap|ic|lh|rlh|cm|mm|in|q|vh|vw|vmin|vmax|vb|vi|svh|svw|lvh|lvw|dvh|dvw|cqw|cqh|cqi|cqb|cqmin|cqmax|%');
const ZERO_OPACITY = cssZero('%');

// A list of declarations as lower-case property and value pairs, each marked when it carries
// "!important", in the order they apply: a later one for the same property wins
type Declarations = Array<[string, string, boolean]>;

// Sizes that set the height again in other words, and a margin the clipping is drawn out by
const COLLAPSE_UNDOING = [
    'block-size',
    'min-block-size',
    'max-block-size',
    'inline-size',
    'min-inline-size',
    'max-inline-size',
    'overflow-clip-margin',
    // a flex item's size along a column is set by these, whatever its height
    'flex',
    'flex-basis',
    'flex-grow',
    '-webkit-box-flex',
    '-webkit-box-flex-group'
];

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
    'writing-mode',
    ...COLLAPSE_UNDOING,
    // shorthands that set what the check reads: the font size, and every property at once
    'font',
    'all',
    ...PADDING_PROPERTIES
]);

// The same properties found in raw style text, for style that is not read rule by rule
const HIDING_IN_TEXT = new RegExp(`(?:^|[{;\\s"'])(?:${[...HIDING_PROPERTIES].join('|')})\\s*:`, 'i');

// Whether style text nothing here reads rule by rule sets what the hiding check reads. A backslash
// counts too: CSS allows escapes in a property name, which no check here decodes
const mentionsHiding = (text: string): boolean => text.includes('\\') || HIDING_IN_TEXT.test(text);

// What a string becomes in a split declaration: no hiding value holds one, so a value with one in
// it never reads as hiding
const STRING_MARK = ' \u0001 ';
// and a url(), which unlike a string is no font family either
const URL_MARK = ' \u0002 ';

/**
 * Splits a declaration list where CSS does: at a ";" outside every bracket, string and url().
 * Inside "(", "[" or "{" a ";" belongs to the value, a string ends at a line break it does not
 * escape (and the declaration it is in is invalid), and an unquoted url() runs to its ")". Strings,
 * urls and comments are left out of the text, since no value the hiding check reads needs them
 */
function splitDeclarations(input: string): Array<{ text: string; invalid: boolean }> {
    const parts: Array<{ text: string; invalid: boolean }> = [];
    let current = '';
    let invalid = false;
    let depth = 0;
    for (let i = 0; i < input.length;) {
        const char = input[i];
        const noise = skipNoise(input, i);
        if (noise !== i) {
            // a string cut by a line break stops short of its closing quote
            invalid = invalid || ((char === '"' || char === "'") && input[noise - 1] !== char);
            // a string is no part of any hiding value: "display:none 'x'" is a declaration a browser
            // rejects, so it must not read as "none". A comment only separates
            current += char === '/' ? ' ' : STRING_MARK;
            i = noise;
            continue;
        }
        if ((char === 'u' || char === 'U') && /^url\(\s*[^\s"')]/i.test(input.substring(i, i + 8))) {
            let j = input.indexOf('(', i) + 1;
            while (j < input.length && input[j] !== ')') {
                j += input[j] === '\\' ? 2 : 1;
            }
            current += URL_MARK;
            i = j + 1;
            continue;
        }
        if (char === '(' || char === '[' || char === '{') {
            depth++;
        } else if ((char === ')' || char === ']' || char === '}') && depth > 0) {
            depth--;
        } else if (char === ';' && depth === 0) {
            parts.push({ text: current, invalid });
            current = '';
            invalid = false;
            i++;
            continue;
        }
        current += char;
        i++;
    }
    parts.push({ text: current, invalid });
    return parts;
}

/**
 * The declarations of a declaration list, every value kept as written. A value counts as hiding only
 * when it is clearly one ("none", an exact zero; see hiding()), so any other value, one a browser
 * computes (calc(), var()), a keyword or one it rejects, keeps the text: as the last value for a
 * property it undoes what an earlier one hid, which is what a browser does with every value it
 * accepts. A declaration a browser drops whole (a "!" followed by anything but "important", a
 * string cut by a line break) is dropped here too
 */
function declarations(input: string): Declarations {
    const list: Declarations = [];
    for (const { text, invalid } of splitDeclarations(input)) {
        const match = /^\s*([a-z-]+)\s*:\s*([\s\S]*?)\s*(!\s*important\s*)?$/i.exec(text);
        if (!match || invalid || match[2].includes('!')) {
            continue;
        }
        list.push([match[1].toLowerCase(), match[2].toLowerCase(), !!match[3]]);
    }
    return list;
}

// The hiding properties an element inside can set again: they are inherited, so text inside an
// element that is hidden by one of them shows when something inside it sets the property itself.
// A negative text indent is not among the hiding properties at all: it moves the first line only,
// and how much of the text that line holds depends on the font and the width, which are unknown
const INHERITED_HIDING = new Set(['visibility', 'font-size', 'font', 'all']);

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

// A length of zero that holds whatever the box sits in. A percentage is resolved against the parent
// and becomes auto when the parent's height is, which is the usual case
const isAbsoluteZero = (value: string | undefined): boolean => ABSOLUTE_ZERO.test(value || '');

const OVERFLOW_KEYWORDS = new Set(['visible', 'hidden', 'clip', 'scroll', 'auto', 'overlay']);

// The vertical overflow as it resolves: the shorthand and the longhand in the order they apply, the
// second value of a two-value shorthand, and a value a browser rejects (three words, an unknown one)
// skipped as it skips it
function overflowY(applied: Declarations): string {
    let value = '';
    for (const [property, declared] of applied) {
        const values = declared.split(/\s+/);
        if (!values.every(keyword => OVERFLOW_KEYWORDS.has(keyword))) {
            continue;
        }
        if (property === 'overflow' && values.length <= 2) {
            value = values[1] || values[0];
        } else if (property === 'overflow-y' && values.length === 1) {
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
function isCollapsed(applied: Declarations, style: Map<string, string>, element: HtmlElement, vertical: boolean): boolean {
    // in a vertical writing mode, its own or inherited, the height is the inline size and inline
    // padding is vertical, both of which content shows through
    if (vertical) {
        return false;
    }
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
// A zero as CSS writes one (a digit after any dot), in a length unit it knows or as a percentage
const isHidingFontSize = (value: string): boolean => ZERO_FONT_SIZE.test(value) || /^0?\.\d+(?:px|pt)$/.test(value);

/**
 * The font size as it resolves: the longhand and the font shorthand in the order they apply. The
 * shorthand sets the size whatever else it says, so it hides only when its own size is a hiding
 * one ("font:0 Arial"); a system font such as "menu" sets one too
 */
function fontSize(applied: Declarations): string {
    let size = '';
    for (const [property, value] of applied) {
        if (property === 'font-size') {
            size = value;
        } else if (property === 'font') {
            size = hidingFontShorthand(value) ? '0' : 'set';
        }
    }
    return size;
}

// A CSS identifier: what a class, an id, an unquoted attribute value and a font family name are
const IDENT = /^(?:--|-?[_a-z\u0080-\uffff])[-_a-z0-9\u0080-\uffff]*$/i;

// What may come before the size in the font shorthand, each kind at most once ("normal" may stand
// for any of them), four in all
const FONT_PREFIX_KINDS: Array<[string, RegExp]> = [
    ['style', /^(?:italic|oblique)$/],
    ['variant', /^small-caps$/],
    ['weight', /^(?:bold|bolder|lighter|[1-9]\d{0,2}|1000)$/],
    ['stretch', /^(?:ultra-|extra-|semi-)?(?:condensed|expanded)$/]
];
const CSS_WIDE = /^(?:inherit|initial|unset|revert|revert-layer|default)$/;
const LINE_HEIGHT = /^(?:normal|(?:\d+\.?\d*|\.\d+)(?:px|pt|pc|em|rem|ex|ch|lh|rlh|cm|mm|in|q|vh|vw|vmin|vmax|%)?)$/;

/**
 * Whether a font shorthand is a valid one with a hiding size: style, variant, weight and stretch
 * keywords, then the size (with a line height after a "/"), then a list of families, each a quoted
 * string or names. Anything else is either a size that shows text or a declaration a browser
 * rejects, and both keep the text here
 */
function hidingFontShorthand(value: string): boolean {
    const tokens = value.split(/[ \t\n\f\r]+/).filter(Boolean);
    const seen = new Set<string>();
    let at = 0;
    for (; at < tokens.length && at < 4; at++) {
        if (tokens[at] === 'normal') {
            continue;
        }
        const kind = FONT_PREFIX_KINDS.find(([, pattern]) => pattern.test(tokens[at]));
        if (!kind) {
            break;
        }
        if (seen.has(kind[0])) {
            return false;
        }
        seen.add(kind[0]);
    }
    if (at >= tokens.length) {
        return false;
    }
    let [size, lineHeight] = tokens[at].split('/') as [string, string | undefined];
    let rest = tokens.slice(at + 1);
    if (lineHeight === '' || (lineHeight === undefined && rest[0] && rest[0].startsWith('/'))) {
        // the line height in a token of its own, after a "/" or within it
        lineHeight = lineHeight === '' ? rest.shift() : rest.shift()!.substring(1) || rest.shift();
    }
    if (lineHeight !== undefined && !LINE_HEIGHT.test(lineHeight || '')) {
        return false;
    }
    rest = rest.filter(Boolean);
    // every family is one quoted string (left as a mark by the declaration splitter) or names, and
    // a single name is no CSS-wide keyword
    const families = rest
        .join(' ')
        .split(',')
        .map(family => family.trim().split(' ').filter(Boolean));
    const validFamily = (words: string[]): boolean =>
        words.length > 0 && (words.join(' ') === '\u0001' || (words.every(word => IDENT.test(word)) && !(words.length === 1 && CSS_WIDE.test(words[0]))));
    return isHidingFontSize(size) && rest.length > 0 && families.every(validFamily);
}

/**
 * How an element is hidden by what applies to it, the last value for a property winning (see
 * appliedDeclarations() for the order). "final" when nothing inside it can show text again: no
 * display, the hidden attribute, an opacity of zero, which a child's own cannot raise. "inherited" when
 * it is hidden by visibility or a font size below a pixel, which an element inside can set again.
 * "collapsed" for a box of no height that clips its content, which an element inside escapes when
 * it is positioned against something outside the box. Only what reliably hides text for every
 * reader counts: negative positions, indents and colors depend on other properties, so they are
 * left alone rather than dropping text the reader sees
 */
function hiding(declared: Declarations, element: HtmlElement, hiddenAttributeTrusted: boolean, vertical: boolean): '' | 'final' | 'inherited' | 'collapsed' {
    // "all" sets every property again, so only what comes after the last one applies, and it is an
    // author display value that overrides the hidden attribute
    const reset = declared.map(([property]) => property).lastIndexOf('all');
    const applied = reset < 0 ? declared : declared.slice(reset + 1);
    const hiddenAttribute = hiddenAttributeTrusted && reset < 0 && 'hidden' in element.attribs;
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
        // a display:contents element draws no box, and its opacity hides nothing
        (ZERO_OPACITY.test(value('opacity')) && value('display') !== 'contents')
    ) {
        return 'final';
    }
    if (isCollapsed(applied, style, element, vertical)) {
        return 'collapsed';
    }
    if (value('visibility') === 'hidden' || value('visibility') === 'collapse' || isHidingFontSize(fontSize(applied))) {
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
    if (css.includes('\\') || NON_ASCII_SPACE.test(css)) {
        // an escape in a property name or a selector is one no check here decodes
        return null;
    }
    const rules: SheetRule[] = [];
    let start = 0;
    // the unconditional media blocks entered, whose "}" ends them
    let entered = 0;
    for (let i = 0; i < css.length;) {
        const end = skipNoise(css, i);
        if (end !== i) {
            i = end;
            continue;
        }
        const char = css[i];
        if (char === ';' || char === '}') {
            const statement = withoutComments(css.substring(start, i)).trim();
            // a sheet another one imports holds rules nothing here reads
            if (/^@import\b/i.test(statement)) {
                return null;
            }
            // a ";" ends an at-rule statement only, and a "}" a block that was entered. Anywhere else
            // a browser keeps it as part of the next rule's selector, which is then invalid and the
            // rule dropped, where here it would be read
            if ((char === ';' && !statement.startsWith('@')) || (char === '}' && (statement || entered === 0))) {
                return null;
            }
            if (char === '}') {
                entered--;
            }
            start = ++i;
            continue;
        }
        if (char !== '{') {
            i++;
            continue;
        }
        const prelude = withoutComments(css.substring(start, i)).trim();
        const media = /^@media\s+(.+)$/i.exec(prelude);
        if (media && isUnconditionalQuery(media[1])) {
            // entered, so that its rules are read next
            entered++;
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
        if (block.includes('{') && mentionsHiding(block)) {
            // a nested rule (CSS nesting, which browsers apply) is not read rule by rule here
            return null;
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

const isRoot = (token: Selector | undefined): boolean => !!token && token.type === 'tag' && (token.name === 'html' || token.name === 'body');

/**
 * The selector as the matcher reads it, or null for one it cannot match as a mail client does: the
 * same parse decides what is allowed, what it costs and what is compiled, so the three cannot
 * disagree. "html > ..." and "body > ..." are refused too: a webmail shows the message inside a
 * page of its own, where the message's root and body are not the page's
 */
function matchableSelector(selector: string): Selector[][] | null {
    if (selector.length > MAX_SELECTOR_LENGTH || !validSelectorText(selector)) {
        return null;
    }
    let parsed: Selector[][];
    try {
        parsed = parseSelector(selector);
    } catch {
        return null;
    }
    const matchable = (part: Selector[]): boolean =>
        part.every(token => MATCHABLE_TOKENS.has(token.type)) && !part.some((token, i) => isRoot(token) && part[i + 1]?.type === 'child');
    return parsed.every(matchable) ? parsed : null;
}

/**
 * What css-what accepts and a browser does not, checked on the text: an id or class that starts with a digit, a
 * namespace (which the matcher cannot match), and an attribute value or flag that is not valid
 * unquoted. Any of these leaves the sheets unread rather than matched otherwise than a browser does
 */
function validSelectorText(selector: string): boolean {
    if (selector.includes('|')) {
        return false;
    }
    // every class and id name has to be an identifier ("-" alone or "-1" is not one)
    const names = selector.replace(/\[[^\]]*\]|"[^"]*"|'[^']*'/g, ' ').match(/[#.][^\s#.[>,:*~+()]*/g) || [];
    if (names.some(name => !IDENT.test(name.substring(1)))) {
        return false;
    }
    for (const attribute of selector.match(/\[[^\]]*\]/g) || []) {
        const match = /^\[\s*[-_a-z0-9]+\s*(?:[~|^$*]?=\s*("[^"]*"|'[^']*'|[^\s\]]+)\s*([a-z]*)\s*)?\]$/i.exec(attribute);
        if (!match || (match[1] && !/^["']/.test(match[1]) && !IDENT.test(match[1])) || (match[2] && match[2].toLowerCase() !== 'i')) {
            return false;
        }
    }
    return true;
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
    /** Whether hiding that something else can undo counts: an inherited property, a collapsed box */
    undoable: boolean;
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
    // an unread rule could set what undoes inherited hiding or a collapsed box (a child's visibility
    // or font size, a minimum height, a position), so those count only when nothing unread mentions
    // a hiding property
    return {
        rules: [],
        inline,
        hiddenAttribute: inline && !texts.some(text => /(?:^|[{;\s"'])display\s*:/i.test(text)),
        undoable: inline && !texts.some(mentionsHiding)
    };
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
    if (parsed.stylePolicy) {
        // whether a policy blocks author style depends on what it says and where it sits (one in the
        // body is ignored), so no sheet and no style attribute is known to apply or not: nothing
        // hides, the hidden attribute included, which an author display value would override
        return { rules: [], inline: false, hiddenAttribute: false, undoable: false };
    }
    if (
        // the document was cut short, by the length or the nesting limit, so a sheet may follow unread
        parsed.truncated ||
        // something the walk flagged: a linked sheet, an escape in a style attribute, foreign content,
        // a sheet that depends on scripting, a table quirks mode keeps in a paragraph
        parsed.unreadableStyle ||
        // a sheet one client applies and another does not: in a conditional comment, or for some media
        parsed.conditionalStyle.some(mentionsHiding) ||
        // more style than is read
        parsed.css.length > MAX_STYLE_LENGTH
    ) {
        return unread(parsed);
    }
    // an at-rule, an @import, an escape or more rules than are read (see sheetRules()). Each style
    // element is a sheet of its own: a comment or a selector left open at the end of one ends there,
    // and joined to the next it would take that one's first rule with it
    const read: SheetRule[] = [];
    for (const sheet of parsed.sheets) {
        const rules = sheetRules(textContent(sheet));
        if (!rules || read.length + rules.length > MAX_HIDING_RULES) {
            return unread(parsed);
        }
        read.push(...rules);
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
        // does not, where the two could disagree: a document in quirks mode is in that mode when a
        // client shows it as its own page, and in the standards mode of the page around it when a
        // webmail shows it inline
        const caseMatters = (token: Selector): boolean => parsed.quirks && isQuirksName(token) && (parsed.mixedCaseNames || /[A-Z]/.test(token.value));
        if (matchable.some(part => part.some(caseMatters))) {
            return unread(parsed);
        }
        // or more work than matching is allowed
        work += parsed.elements * matchable.reduce((sum, part) => sum + selectorCost(part, parsed.maxDepth), 0);
        if (work > RULE_WORK_BUDGET) {
            return unread(parsed);
        }
        for (const part of matchable) {
            let test: HidingRule['test'];
            try {
                test = compile([part]);
            } catch {
                // a selector the matcher refuses (it throws on some valid ones) is one not read
                return unread(parsed);
            }
            rules.push({ test, declarations, specificity: specificity(part), order });
        }
    }
    return { rules: rules.sort((a, b) => a.specificity - b.specificity || a.order - b.order), inline: true, hiddenAttribute: true, undoable: true };
}

/** What one parse found besides the document, for the hiding rules */
interface ParsedDocument {
    document: HtmlDocument;
    /** How many elements the document has */
    elements: number;
    /** How deep the deepest of them sits */
    maxDepth: number;
    /** The style elements every mail client applies */
    sheets: HtmlElement[];
    /** Their text, joined */
    css: string;
    /** The text of the style that only some clients apply: in a conditional comment, or for some media */
    conditionalStyle: string[];
    /** Whether something applies style that cannot be read here (see gather()) */
    unreadableStyle: boolean;
    /** Whether a class or id attribute holds an uppercase letter (see readStyle()) */
    mixedCaseNames: boolean;
    /** Whether the document is in quirks or limited-quirks mode, by its doctype */
    quirks: boolean;
    /** Whether a style sheet is loaded from elsewhere */
    externalStyle: boolean;
    /** Whether a style attribute holds an escape */
    escapedInline: boolean;
    /** Whether a content security policy in the message may block author style */
    stylePolicy: boolean;
    /** Whether the document was cut short before the parser reached its end */
    truncated: boolean;
}

class TreeLimit extends Error {}

// The levels a document puts above the message's own elements: the root and the body
const ROOT_DEPTH = 2;

/**
 * Builds the tree through parse5, the HTML parser browsers follow, so a selector sees the parents a
 * mail client gives an element: the paragraphs it closes, the tbody it adds, the content it moves out
 * of a table, the text it reads raw. The build stops once an element would sit deeper than
 * MAX_NESTING, or once the tree holds more than MAX_NODES nodes or MAX_ATTRIBUTE_LENGTH characters of
 * attributes; what was built until then is kept, the rest is left out the way text past the length
 * limit is
 */
class TreeBuilder {
    /** The depth of each node, the document at 0 */
    readonly depths = new WeakMap<object, number>();
    stopped = false;
    private fragmentDepth = 0;
    private nodes = 0;
    private attributeLength = 0;
    private readonly treeAdapter: typeof adapter;

    constructor() {
        // A parent with no depth recorded is one parse5 builds for a fragment parse of its own (a mock
        // document and an html root), which sits where the section does: counted from 0, every
        // section could nest its own MAX_NESTING levels, and sections nest inside sections
        const place = (parent: object, child: object): void => {
            this.count(child);
            const depth = (this.depths.get(parent) ?? this.fragmentDepth) + 1;
            if (depth > MAX_NESTING + ROOT_DEPTH) {
                throw new TreeLimit();
            }
            this.depths.set(child, depth);
            // an element placed with children already in it: parse5's adoption agency moves a block's
            // children into a new formatting element before that element has a place, which counted
            // them from 0, so their depth is set again from here
            if (hasChildren(child as HtmlNode) && (child as HtmlElement).children.length) {
                this.redepth(child as HtmlElement, depth);
            }
            // a template's content counts as no level of its own: parse5 made the fragment before the
            // template had a place, and counted from 0 nested templates never reached the limit, so
            // parse5 overflowed the stack closing them at the end of the input
            const element = child as HtmlElement;
            if (element.name === 'template' && isTag(element)) {
                const content = adapter.getTemplateContent(element);
                if (content) {
                    this.depths.set(content, depth);
                }
            }
        };
        this.treeAdapter = {
            ...adapter,
            createDocumentFragment: () => {
                const fragment = adapter.createDocumentFragment();
                this.depths.set(fragment, this.fragmentDepth);
                return fragment;
            },
            appendChild: (parent, child) => {
                place(parent, child);
                adapter.appendChild(parent, child);
            },
            insertBefore: (parent, child, reference) => {
                place(parent, child);
                adapter.insertBefore(parent, child, reference);
            }
        };
    }

    // Counts what the parser places. An element left open is opened again in every block that follows,
    // with all its attributes, so the length of the message says nothing about the size of its tree
    private count(node: object): void {
        this.nodes++;
        for (const [name, value] of Object.entries((node as Partial<HtmlElement>).attribs ?? {})) {
            this.attributeLength += name.length + value.length;
        }
        if (this.nodes > MAX_NODES || this.attributeLength > MAX_ATTRIBUTE_LENGTH) {
            throw new TreeLimit();
        }
    }

    // Sets the depth of everything under `root` from its own, without recursing. It records and
    // never throws: parse5 calls it in the middle of a move, with the nodes taken from one element
    // and not yet given to the next, and stopping there loses them. What really is past the limit
    // is left out by gather(), and the next element placed under it stops the parse
    private redepth(root: HtmlElement, rootDepth: number): void {
        const pending: Array<[HtmlNode, number]> = root.children.map(child => [child, rootDepth + 1]);
        while (pending.length) {
            const [node, depth] = pending.pop()!;
            this.depths.set(node, depth);
            if (hasChildren(node)) {
                for (const child of node.children) {
                    pending.push([child, depth + 1]);
                }
            }
        }
    }

    document(html: string): HtmlDocument {
        let document: HtmlDocument | null = null;
        const treeAdapter = {
            ...this.treeAdapter,
            createDocument: (): HtmlDocument => (document = adapter.createDocument())
        };
        this.build(() => parse<Htmlparser2TreeAdapterMap>(html, { treeAdapter, scriptingEnabled: false }));
        return document!;
    }

    /** Parses HTML as the content of `context`, as a browser would read it there */
    // The fragment is the one parse5 returns: a fragment it built for a template's content along
    // the way is never taken for it. A section cut short by a limit returns nothing
    fragment(context: HtmlElement, html: string): HtmlNode[] {
        let fragment: HtmlDocument | null = null;
        this.fragmentDepth = this.depths.get(context) ?? ROOT_DEPTH;
        this.build(() => {
            fragment = parseFragment<Htmlparser2TreeAdapterMap>(context, html, { treeAdapter: this.treeAdapter, scriptingEnabled: false });
        });
        return fragment ? [...(fragment as HtmlDocument).children] : [];
    }

    private build(run: () => unknown): void {
        try {
            run();
        } catch (err) {
            if (!(err instanceof TreeLimit)) {
                throw err;
            }
            this.stopped = true;
        }
    }
}

// Mail clients run no scripts, so a noscript element's content is markup to them. A page around a
// message may run them, and to it the content is text: a sheet in one is read by some and not others
const SCRIPTING_DEPENDENT = 'noscript';

/**
 * Walks the document once, in document order, without recursing: puts each Outlook-only
 * conditional section in place, parsed as a browser would read it where the comment sits, and
 * gathers what the hiding rules need to know
 *
 * - "<!--[if mso]>...<![endif]-->" is one comment to every client but Outlook for Windows, which
 *   shows what it wraps. That content is kept, so Outlook-only text is read too, and its sheets
 *   count as the style some clients apply
 * - "<!--[if !mso]><!-->...<!--<![endif]-->" is two comments around content every client but
 *   Outlook shows; its sheets count as the style some clients apply
 * - the comments are the parser's own, so a "<!--" inside an attribute value or a raw text element,
 *   which is no comment to a browser, is never taken for one
 */
/** What gather() finds: the parse, less the document and the joined sheet text */
type Gathered = Omit<ParsedDocument, 'document' | 'truncated' | 'css'>;

// Adds nodes to a stack so they come off it in document order. A loop, not a spread: a spread of a
// hundred thousand children overflows the call stack
function pushReversed(stack: HtmlNode[], nodes: HtmlNode[]): void {
    for (let i = nodes.length - 1; i >= 0; i--) {
        stack.push(nodes[i]);
    }
}

function gather(document: HtmlDocument, builder: TreeBuilder): Gathered {
    const found: Gathered = {
        elements: 0,
        maxDepth: 0,
        sheets: [],
        conditionalStyle: [],
        unreadableStyle: false,
        mixedCaseNames: false,
        externalStyle: false,
        escapedInline: false,
        stylePolicy: false,
        quirks: !!document['x-mode'] && document['x-mode'] !== 'no-quirks'
    };
    const outlookOnly = new WeakSet<HtmlNode>();
    const trueDepth = new WeakMap<HtmlNode, number>();
    let revealed = false;
    let sections = 0;
    const pending: HtmlNode[] = [];
    pushReversed(pending, document.children);
    while (pending.length) {
        const node = pending.pop()!;
        if (node.parent && outlookOnly.has(node.parent)) {
            outlookOnly.add(node);
        }
        if (isComment(node)) {
            const open = CONDITIONAL_OPEN.exec(node.data);
            const rest = open ? node.data.substring(open[0].length) : '';
            if (open && rest.toLowerCase().endsWith(CONDITIONAL_CLOSE) && sections++ < MAX_SECTIONS) {
                const placed = placeSection(node, rest.substring(0, rest.length - CONDITIONAL_CLOSE.length), document, builder);
                for (const child of placed) {
                    outlookOnly.add(child);
                }
                pushReversed(pending, placed);
            } else if (open && REVEALED_OPEN_REST.test(rest)) {
                revealed = true;
            } else if (node.data.toLowerCase() === CONDITIONAL_CLOSE) {
                revealed = false;
            } else if (open && /<style[\s>]/i.test(rest)) {
                // a section that never closed, or one outside the body: Outlook may apply its sheets
                found.conditionalStyle.push(rest);
            }
            continue;
        }
        if (!isTag(node)) {
            continue;
        }
        found.elements++;
        // the depth the node really has, whatever the parser recorded: a node past the limit is left
        // out the way the parser leaves out what it never reached, so no walk after this one recurses
        // deeper than the limit however the tree came to be built
        const depth = (node.parent ? (trueDepth.get(node.parent) ?? 0) : 0) + 1;
        if (depth > MAX_NESTING + ROOT_DEPTH) {
            removeElement(node);
            builder.stopped = true;
            continue;
        }
        trueDepth.set(node, depth);
        found.maxDepth = Math.max(found.maxDepth, depth);
        const attribs = node.attribs;
        if (Object.values(attribs).some(value => NON_ASCII_SPACE.test(value))) {
            // a browser splits a class list (and a ~= match) at ASCII whitespace only, the matcher
            // here at any: a no-break space between two names is one name to a browser
            found.unreadableStyle = true;
        }
        if (node.name === 'meta' && /^\s*content-security-policy\s*$/i.test(attribs['http-equiv'] || '')) {
            // a policy can block the message's own style altogether, sheets and style attributes
            found.stylePolicy = true;
        }
        if (node.name === 'template' && ('shadowrootmode' in attribs || 'shadowroot' in attribs)) {
            // a declarative shadow root, whose own "!important" rules outrank the document's and the
            // style attribute of the element it is attached to
            found.unreadableStyle = true;
            found.conditionalStyle.push(textContent(node));
        }
        if (!found.mixedCaseNames && (/[A-Z]/.test(attribs.class || '') || /[A-Z]/.test(attribs.id || ''))) {
            // a class or id a quirks-mode document matches whatever the case, a standards-mode one not
            found.mixedCaseNames = true;
        }
        if (attribs.style && (attribs.style.includes('\\') || NON_ASCII_SPACE.test(attribs.style))) {
            // an escaped property name in a style attribute is one no check here decodes
            found.unreadableStyle = found.escapedInline = true;
        }
        if (node.name === 'link' && /\bstylesheet\b/i.test(attribs.rel || '')) {
            // a sheet loaded from elsewhere holds rules nothing here reads
            found.unreadableStyle = found.externalStyle = true;
        }
        if (node.name === 'svg' || node.name === 'math') {
            // foreign content: a style element in MathML is no sheet, one in SVG reads entities
            found.unreadableStyle = true;
        }
        if (node.name === 'table' && found.quirks && insideParagraph(node)) {
            // quirks mode keeps a paragraph open around a table, the page around a webmail message
            // closes it, so the table and what it holds have other ancestors there
            found.unreadableStyle = true;
        }
        if (node.name === 'style') {
            gatherSheet(node, found, revealed || outlookOnly.has(node));
        }
        const selectText = node.name === 'select' ? textContent(node) : '';
        if (mentionsHiding(selectText)) {
            // a browser that parses select content anew (Chromium's customizable select) builds a
            // style element there, where the parser here keeps its text
            found.unreadableStyle = true;
            found.conditionalStyle.push(selectText);
        }
        if (node.name !== 'template') {
            // a template's content is never rendered, its sheets included
            pushReversed(pending, node.children);
        }
    }
    return found;
}

// Whether a paragraph holds the element, looking no further out than the nearest table cell, where a
// paragraph outside does not reach in
function insideParagraph(element: HtmlElement): boolean {
    for (let ancestor = element.parent; ancestor && isTag(ancestor); ancestor = ancestor.parent) {
        if (ancestor.name === 'p') {
            return true;
        }
        if (ancestor.name === 'td' || ancestor.name === 'th' || ancestor.name === 'caption') {
            return false;
        }
    }
    return false;
}

// What each part of a table holds as a browser builds it. A Map, not an object: it is looked up by
// element name, and an element named "constructor" would find what every object inherits
const ROW_GROUP_CONTENT = new Set(['tr', 'script', 'style', 'template']);
const TABLE_PART_CONTENT = new Map<string, Set<string>>([
    ['table', new Set(['caption', 'colgroup', 'thead', 'tbody', 'tfoot', 'tr', 'script', 'style', 'template'])],
    ['thead', ROW_GROUP_CONTENT],
    ['tbody', ROW_GROUP_CONTENT],
    ['tfoot', ROW_GROUP_CONTENT],
    ['tr', new Set(['td', 'th', 'script', 'style', 'template'])]
]);

function findTable(part: HtmlElement): HtmlElement | null {
    for (let node: HtmlElement | null = part; node; node = node.parent && isTag(node.parent) ? node.parent : null) {
        if (node.name === 'table') {
            return node;
        }
    }
    return null;
}

/**
 * Puts an Outlook-only section in place of its comment, parsed as a browser reads content there. A
 * comment the parser kept outside the body, before the root or between the head and the body, holds
 * content Outlook shows at the start of the body, or at its end when the comment came after it
 *
 * @returns The nodes put in place
 */
function placeSection(comment: HtmlNode, content: string, document: HtmlDocument, builder: TreeBuilder): HtmlNode[] {
    const parent = comment.parent;
    const body = findOne(node => node.name === 'body', document.children);
    if (parent && isTag(parent) && parent.name !== 'html') {
        const placed = builder.fragment(parent, content);
        // a table part holds only the parts that belong in it; the parser moves anything else out in
        // front of the table, which a fragment has none of, so that move is made here
        const allowed = TABLE_PART_CONTENT.get(parent.name);
        const table = allowed ? findTable(parent) : null;
        for (const child of placed) {
            if (table && allowed && ((isTag(child) && !allowed.has(child.name)) || (isText(child) && /\S/.test(child.data)))) {
                prepend(table, child);
            } else {
                prepend(comment, child);
            }
        }
        removeElement(comment);
        return placed;
    }
    const siblings = parent ? parent.children : [];
    const beforeBody = siblings.indexOf(comment) < siblings.findIndex(node => isTag(node) && (node.name === 'body' || node.name === 'html'));
    removeElement(comment);
    if (!body) {
        return [];
    }
    const placed = builder.fragment(body, content);
    if (beforeBody) {
        for (const child of [...placed].reverse()) {
            prependChild(body, child);
        }
    } else {
        for (const child of placed) {
            appendChild(body, child);
        }
    }
    return placed;
}

function gatherSheet(sheet: HtmlElement, found: Gathered, someClients: boolean): void {
    if ('type' in sheet.attribs && sheet.attribs.type !== '' && sheet.attribs.type.toLowerCase() !== 'text/css') {
        // a browser applies no sheet of another type, and compares the type exactly: "text/css "
        // is another type. Where that could matter, the sheets are not trusted
        if (mentionsHiding(textContent(sheet))) {
            found.unreadableStyle = true;
        }
        return;
    }
    for (let ancestor = sheet.parent; ancestor && isTag(ancestor); ancestor = ancestor.parent) {
        if (ancestor.name === SCRIPTING_DEPENDENT) {
            found.unreadableStyle = true;
            break;
        }
    }
    // a titled sheet is applied only when its title is the preferred one, which other titles and a
    // Default-Style setting decide, so it counts as style some clients apply
    if (someClients || (sheet.attribs.title || '').trim() || (sheet.attribs.media && !isUnconditionalQuery(sheet.attribs.media))) {
        found.conditionalStyle.push(textContent(sheet));
        return;
    }
    found.sheets.push(sheet);
}

function parseDocument(html: string): ParsedDocument {
    const source = truncate(html, MAX_HTML_LENGTH);
    const builder = new TreeBuilder();
    const document = builder.document(source);
    const found = gather(document, builder);
    return {
        document,
        ...found,
        css: found.sheets.map(sheet => textContent(sheet)).join('\n'),
        // the document was cut short, by the nesting limit (in a section too) or the length limit
        truncated: builder.stopped || source.length !== String(html ?? '').length
    };
}

function hasText(node: HtmlNode): boolean {
    if (isText(node)) {
        return /\S/.test(node.data || '');
    }
    return hasChildren(node) && node.children.some(hasText);
}

// A style attribute's declarations that the check reads. Mail repeats the same few style attributes
// thousands of times, so each text is read once per message; nothing changes the arrays returned
function readInline(style: string, cache: Map<string, Declarations>): Declarations {
    let read = cache.get(style);
    if (!read) {
        read = declarations(style).filter(([property]) => HIDING_PROPERTIES.has(property));
        cache.set(style, read);
    }
    return read;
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
function appliedDeclarations(element: HtmlElement, rules: HidingRule[], inlineTrusted: boolean, styleCache: Map<string, Declarations>): Declarations {
    const matched: Declarations = [];
    for (const rule of rules) {
        if (rule.test(element)) {
            matched.push(...rule.declarations);
        }
    }
    // only what the check reads, so an element styled for color and fonts alone has nothing to weigh
    const inline = inlineTrusted && element.attribs.style ? readInline(element.attribs.style, styleCache) : [];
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
    readonly hiddenTexts: string[] = [];
    invisibleCharacters = 0;
    private readonly trust: StyleTrust;
    private readonly appliedCache = new Map<HtmlElement, Declarations>();
    private readonly reachCache = new Map<HtmlElement, Reach>();
    private readonly verticalElements = new WeakSet<HtmlElement>();
    private readonly styleCache = new Map<string, Declarations>();

    constructor(trust: StyleTrust) {
        this.trust = trust;
    }

    // Kept only for an element whose declarations were read ahead of the walk, by reach(), and
    // dropped when the walk tests it, since no element is tested twice (what lies inside hidden
    // text is never tested, and its entries go with the walk)
    private applied(element: HtmlElement, keep: boolean): Declarations {
        const cached = this.appliedCache.get(element);
        if (cached) {
            if (!keep) {
                this.appliedCache.delete(element);
            }
            return cached;
        }
        const applied = appliedDeclarations(element, this.trust.rules, this.trust.inline, this.styleCache);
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
            // a dialog is positioned by the browser's own style, outside the box it sits in
            reach.escapes = reach.escapes || position === 'absolute' || position === 'fixed' || element.name === 'dialog';
            // a size set by the browser's own style or by an attribute: tables and form controls,
            // a font or basefont size, an SVG or MathML font-size or mathsize, and any SVG or
            // MathML element, which take sizes of their own
            reach.setsInherited =
                reach.setsInherited ||
                FONT_RESET_TAGS.has(element.name) ||
                ((element.name === 'font' || element.name === 'basefont') && 'size' in element.attribs) ||
                'font-size' in element.attribs ||
                'mathsize' in element.attribs ||
                isForeign(element);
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

    // Whether the element is in a vertical writing mode: its own, or the one it inherits. The walk
    // reaches a parent before its children, so the parent's is known. An "all" after the last
    // writing-mode leaves it unknown, which counts as vertical: no box is then taken as collapsed
    private isVertical(element: HtmlElement, declared: Declarations): boolean {
        let mode: string | null = null;
        for (const [property, value] of declared) {
            if (property === 'writing-mode') {
                mode = value;
            } else if (property === 'all') {
                mode = 'unknown';
            }
        }
        const vertical = mode === null ? !!element.parent && this.verticalElements.has(element.parent as HtmlElement) : mode !== 'horizontal-tb';
        if (vertical) {
            this.verticalElements.add(element);
        }
        return vertical;
    }

    // Whether a hidden element is hidden by what it carries itself, its style attribute or the
    // hidden attribute, and not only by the message's sheets or a collapsed box: such an element
    // is left out, as every version has done. Anything else the check finds hidden is kept and
    // marked, so a wrong reading of the sheets never takes text from the summary
    isRemovable(element: HtmlElement): boolean {
        const own = this.trust.inline && element.attribs.style ? readInline(element.attribs.style, this.styleCache) : [];
        const kind = hiding(own, element, this.trust.hiddenAttribute, this.verticalElements.has(element));
        return kind === 'final' || kind === 'inherited';
    }

    isHidden(element: HtmlElement): boolean {
        const declared = this.applied(element, false);
        const hidden = hiding(declared, element, this.trust.hiddenAttribute, this.isVertical(element, declared));
        // an element whose hiding something inside it can undo is kept when something does: what is
        // left of its own text then reaches the model, rather than text a reader sees being taken
        // from it
        if (hidden === 'inherited') {
            return this.trust.undoable && !this.insideReach(element).setsInherited;
        }
        if (hidden === 'collapsed') {
            return this.trust.undoable && !this.insideReach(element).escapes;
        }
        return hidden === 'final';
    }
}

// Text the check finds hidden but that no element hides itself (see Walk.isRemovable()) is taken
// out of the view and handed over on its own, so the model gets it as what it is, in a field of
// its own a sender cannot write past, and a wrong reading of a sheet costs no text. Bounded, as
// all of it is the sender's
const MAX_HIDDEN_TEXTS = 50;
const MAX_HIDDEN_TEXT_LENGTH = 1000;

// Each element is tested as the walk reaches it, so nothing under an element that was removed is
// ever tested. Inside an element that is taken out as hidden text nothing is tested again;
// scripts and invisible characters go there as everywhere
function stripHidden(node: HtmlNode | HtmlDocument, walk: Walk, inHidden = false): void {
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
        if (inHidden || !walk.isHidden(child)) {
            return true;
        }
        // a layout element with no text in it is not hidden content, only a spacer
        if (!hasText(child)) {
            return false;
        }
        walk.hiddenElements++;
        if (!walk.isRemovable(child)) {
            stripHidden(child, walk, true);
            const text = collectTexts(child)
                .map(text => text.data)
                .join(' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (text && walk.hiddenTexts.length < MAX_HIDDEN_TEXTS) {
                walk.hiddenTexts.push(truncate(text, MAX_HIDDEN_TEXT_LENGTH));
            }
        }
        return false;
    });
    for (const child of node.children) {
        stripHidden(child, walk, inHidden);
    }
}

// The text nodes under an element that carry text, in document order, without recursing
function collectTexts(element: HtmlElement): Array<HtmlNode & { data: string }> {
    const texts: Array<HtmlNode & { data: string }> = [];
    const pending: HtmlNode[] = [];
    pushReversed(pending, element.children);
    while (pending.length) {
        const node = pending.pop()!;
        if (isText(node)) {
            if (/\S/.test(node.data)) {
                texts.push(node);
            }
        } else if (hasChildren(node)) {
            pushReversed(pending, node.children);
        }
    }
    return texts;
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

// The elements the text converter's own parser reads as raw text whatever their namespace, beside
// script, style and title, which never reach it (HIDDEN_TAGS). Plaintext is read as raw text by a
// browser and written out raw by the serializer
const RAW_TEXT_NAMES = new Set(['textarea', 'xmp', 'plaintext']);

// The elements the serializer and the converter's parser disagree about being void. The serializer
// writes a bgsound with no end tag, which the converter keeps open over what follows it; a parse5
// command or isindex is an ordinary element the converter would close at once
const VOID_TO_PARSER_ONLY = 'bgsound';
const VOID_TO_CONVERTER_ONLY = new Set(['command', 'isindex', 'image']);
// email-text-tools works around the same two converter flaws on its own side (object member tag
// names, huge spans); these are kept because the tree here reads decoded attribute values
// Names the converter's selector picker looks up in a plain object: an element named "constructor"
// finds what every object inherits there, and the conversion throws
const OBJECT_MEMBER_NAMES = new Set(Object.getOwnPropertyNames(Object.prototype).map(name => name.toLowerCase()));

/**
 * Renames what the text converter's own parser would build otherwise than the tree here, so the
 * document it reads is this one. That parser goes by element name, not namespace:
 * - it reads textarea and xmp as raw text, so "</textarea><!--" in the text of an xmp inside a
 *   MathML or SVG textarea ended the textarea there and opened a comment over the rest of the
 *   message. In HTML they become a pre, which shows text as written as they do, so every "<" in
 *   text reaches the converter escaped
 * - it applies the HTML rules of which tag closes which to SVG and MathML elements too, so a
 *   foreign td inside a foreign td closed the real table cell around them, and the converter left
 *   out the rest of the cell. Every element outside HTML becomes a span, which no rule closes;
 *   the serializer writes no self-closing tag and no CDATA, the only things the converter reads
 *   otherwise inside foreign content
 * - it writes a table out from its cells only, so a caption moves out in front of its table
 * - it throws on an element named after a member of every object, such as "constructor", which
 *   becomes a span
 * - it and the serializer disagree about which elements are void (see VOID_TO_PARSER_ONLY): an
 *   Outlook-only bgsound in a table, written with no end tag, held the rest of the table open
 */
function neutralizeForConverter(root: HtmlDocument): void {
    // a cell span the converter cannot lay out: a negative colspan left the cell out of the table,
    // a negative rowspan walks its layout backwards, and one in the thousands overflows the stack of
    // its recursive layout (a browser caps a colspan at 1000 and a rowspan at 65534 anyway)
    for (const cell of findAll(node => node.name === 'td' || node.name === 'th', root.children)) {
        for (const span of ['colspan', 'rowspan']) {
            if (span in cell.attribs && !/^\s*[1-9]\d{0,2}\s*$/.test(cell.attribs[span])) {
                delete cell.attribs[span];
            }
        }
    }
    const affected = findAll(
        node =>
            RAW_TEXT_NAMES.has(node.name) ||
            node.name === 'caption' ||
            node.name === VOID_TO_PARSER_ONLY ||
            VOID_TO_CONVERTER_ONLY.has(node.name) ||
            OBJECT_MEMBER_NAMES.has(node.name) ||
            isForeign(node),
        root.children
    );
    for (const element of affected) {
        if (element.name === VOID_TO_PARSER_ONLY) {
            // a void element, which never shows text
            removeElement(element);
        } else if (isForeign(element) || VOID_TO_CONVERTER_ONLY.has(element.name) || OBJECT_MEMBER_NAMES.has(element.name)) {
            element.name = 'span';
        } else if (element.name === 'caption') {
            // the converter writes a table out from its cells and leaves a caption out; a reader
            // sees it above the table, where it goes as a block
            element.name = 'div';
            const table = element.parent;
            if (table && isTag(table)) {
                removeElement(element);
                prepend(table, element);
            }
        } else {
            element.name = 'pre';
        }
    }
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
    neutralizeForConverter(document);
    // the parser builds a head and a body around any message, and moves what a browser shows out of
    // the head; the converter reads the body. Written out by the parser's own serializer, which
    // escapes text by namespace: a serializer that goes by name writes the text of a MathML or SVG
    // element called "xmp" raw, and the converter's parser then reads its decoded entities as
    // markup that can open a comment over the rest of the message. Scripting is off there as in
    // the parse, so a noscript element's content is written out as the markup it was read as
    const body = findOne(node => node.name === 'body', document.children) ?? document;
    return {
        links,
        hiddenElements: walk.hiddenElements,
        hiddenText: walk.hiddenTexts,
        invisibleCharacters: walk.invisibleCharacters,
        html: () => serialize<Htmlparser2TreeAdapterMap>(body, { treeAdapter: adapter, scriptingEnabled: false })
    };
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
