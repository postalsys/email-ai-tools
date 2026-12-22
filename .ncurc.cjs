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
        // htmlparser2 11+ is an ES module. A development dependency only, which the tests use to parse
        // the way html-to-text does, so it stays on the line html-to-text uses
        'htmlparser2'
    ]
};
