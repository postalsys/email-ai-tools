'use strict';

module.exports = {
    upgrade: true,
    target: name => {
        // @types/node stays on the 22.x line so the compiler rejects APIs that do
        // not exist on Node 22, the oldest supported version
        if (name === '@types/node') {
            return 'minor';
        }
        // typescript-eslint declares a peer range that excludes TypeScript 7
        if (name === 'typescript') {
            return 'minor';
        }
        return 'latest';
    },
    reject: [
        // Block package upgrades that moved to ESM
        'nanoid',
        // htmlparser2 11+, domutils 4+ and dom-serializer 3+ are "type": "module" and load only
        // through require(esm), which pkg cannot bundle. The last
        // CommonJS builds are 10.x, 3.x and 2.x
        'htmlparser2',
        'domutils',
        'dom-serializer',
        // css-select 6+ and css-what 7+ are "type": "module" for the same reason; 5.x and 6.x are
        // the last CommonJS lines
        'css-select',
        'css-what',
        // domhandler 6+ is "type": "module"; 5.x is the last CommonJS line
        'domhandler',
        // parse5 8+ and parse5-htmlparser2-tree-adapter 8+ are "type": "module" with no CommonJS
        // build; 7.x is the last line that has one
        'parse5',
        'parse5-htmlparser2-tree-adapter'
    ]
};
