// parse5 with its htmlparser2 tree adapter, loaded from the CommonJS bundle scripts/bundle-vendor.js
// builds into dist/vendor/html-parser.cjs. parse5 8 is an ES module only package, which the CommonJS
// build must not require(), so the packages are devDependencies and only the bundle ships. This file
// compiles to html-parser.cjs in dist/cjs/lib and dist/esm/lib alike, both two levels below
// dist/vendor.
//
// The literal require() path is what @yao-pkg/pkg follows to put the bundle into a binary.

import type * as Parse5 from 'parse5' with { 'resolution-mode': 'import' };
import type * as TreeAdapter from 'parse5-htmlparser2-tree-adapter' with { 'resolution-mode': 'import' };

// eslint-disable-next-line @typescript-eslint/no-require-imports
const parser = require('../../vendor/html-parser.cjs') as Pick<typeof Parse5, 'parse' | 'parseFragment' | 'serialize'> & Pick<typeof TreeAdapter, 'adapter'>;

export const parse: typeof Parse5.parse = parser.parse;
export const parseFragment: typeof Parse5.parseFragment = parser.parseFragment;
export const serialize: typeof Parse5.serialize = parser.serialize;
export const adapter: typeof TreeAdapter.adapter = parser.adapter;
