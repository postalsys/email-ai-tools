// The HTML parser and what works on its tree (parse5 with its htmlparser2 tree adapter, domhandler,
// domutils, css-select and css-what), loaded from the CommonJS bundle scripts/bundle-vendor.js builds
// into dist/vendor/html-parser.cjs. Their current releases are ES module only packages, which the
// CommonJS build must not require(), so they are devDependencies and only the bundle ships. This file
// compiles to html-parser.cjs in dist/cjs/lib and dist/esm/lib alike, both two levels below
// dist/vendor.
//
// The literal require() path is what @yao-pkg/pkg follows to put the bundle into a binary.

import type * as Parse5 from 'parse5' with { 'resolution-mode': 'import' };
import type * as TreeAdapter from 'parse5-htmlparser2-tree-adapter' with { 'resolution-mode': 'import' };
import type * as CssSelect from 'css-select' with { 'resolution-mode': 'import' };
import type * as CssWhat from 'css-what' with { 'resolution-mode': 'import' };
import type * as DomHandler from 'domhandler' with { 'resolution-mode': 'import' };
import type * as DomUtils from 'domutils' with { 'resolution-mode': 'import' };

interface HtmlParser {
    parse5: typeof Parse5;
    treeAdapter: typeof TreeAdapter;
    cssSelect: typeof CssSelect;
    cssWhat: typeof CssWhat;
    domhandler: typeof DomHandler;
    domutils: typeof DomUtils;
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { parse5, treeAdapter, cssSelect, cssWhat, domhandler, domutils } = require('../../vendor/html-parser.cjs') as HtmlParser;

export const parse: typeof Parse5.parse = parse5.parse;
export const parseFragment: typeof Parse5.parseFragment = parse5.parseFragment;
export const serialize: typeof Parse5.serialize = parse5.serialize;
export const adapter: typeof TreeAdapter.adapter = treeAdapter.adapter;
export const compile: typeof CssSelect.compile = cssSelect.compile;
export const parseSelector: typeof CssWhat.parse = cssWhat.parse;

export const isTag: typeof DomHandler.isTag = domhandler.isTag;
export const isText: typeof DomHandler.isText = domhandler.isText;
export const isComment: typeof DomHandler.isComment = domhandler.isComment;
export const hasChildren: typeof DomHandler.hasChildren = domhandler.hasChildren;

export const textContent: typeof DomUtils.textContent = domutils.textContent;
export const findAll: typeof DomUtils.findAll = domutils.findAll;
export const findOne: typeof DomUtils.findOne = domutils.findOne;
export const removeElement: typeof DomUtils.removeElement = domutils.removeElement;
export const prepend: typeof DomUtils.prepend = domutils.prepend;
export const appendChild: typeof DomUtils.appendChild = domutils.appendChild;
export const prependChild: typeof DomUtils.prependChild = domutils.prependChild;
