// Bundles the HTML parser and what works on its tree into one CommonJS file,
// dist/vendor/html-parser.cjs: parse5 with its htmlparser2 tree adapter, domhandler, domutils,
// css-select and css-what.
//
// Their current releases are ES modules only, and the last lines with a CommonJS build get no fixes:
// every parse5 7.x throws on two low surrogates in a row (CVE-2026-133245), and domutils 3 and
// css-what 6 have denial of service problems with nested input. The CommonJS build has to stay
// loadable without require(esm), because EmailEngine bundles it into a binary with @yao-pkg/pkg,
// which cannot load ES modules, so the build turns them into real CommonJS here.
//
// They are devDependencies for that reason: nothing at runtime resolves the packages themselves. All
// of them go into the one bundle, because they have to share a single domhandler.
//
// The licenses of the bundled packages are written to dist/vendor/html-parser.LICENSES.txt and the
// package list to dist/vendor/html-parser.packages.json, so a consumer's license listing can name them.

import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const SEPARATOR = '\n\n' + '-'.repeat(72) + '\n\n';

const NAME = 'html-parser';
const ENTRY = `
module.exports = {
    parse5: require('parse5'),
    treeAdapter: require('parse5-htmlparser2-tree-adapter'),
    cssSelect: require('css-select'),
    cssWhat: require('css-what'),
    domhandler: require('domhandler'),
    domutils: require('domutils')
};
`;

// The package directory a bundled input belongs to, scoped names included
function packageDirOf(input) {
    const parts = input.split('/');
    const index = parts.lastIndexOf('node_modules');
    if (index === -1) {
        return null;
    }
    const nameParts = parts[index + 1].startsWith('@') ? 2 : 1;
    return parts.slice(0, index + 1 + nameParts).join('/');
}

function readLicenseText(dir) {
    const file = fs.readdirSync(dir).find(name => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(name));
    return file ? fs.readFileSync(path.join(dir, file), 'utf8').trim() : null;
}

function writeLicenses(root, name, metafile, outDir) {
    const packages = new Map();
    for (const input of Object.keys(metafile.inputs)) {
        const dir = packageDirOf(input);
        if (!dir || packages.has(dir)) {
            continue;
        }
        const manifest = JSON.parse(fs.readFileSync(path.join(root, dir, 'package.json'), 'utf8'));
        packages.set(dir, {
            name: manifest.name,
            version: manifest.version,
            license: manifest.license || null,
            licenseText: readLicenseText(path.join(root, dir))
        });
    }

    const list = [...packages.values()].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
    const missing = list.filter(entry => !entry.license);
    if (missing.length) {
        throw new Error(`${name} bundle: no license declared by ${missing.map(entry => entry.name).join(', ')}`);
    }

    fs.writeFileSync(
        path.join(outDir, `${name}.packages.json`),
        JSON.stringify(
            list.map(({ name, version, license }) => ({ name, version, license })),
            null,
            4
        ) + '\n'
    );

    const text = list
        .map(entry => [`${entry.name}@${entry.version} (${entry.license})`, entry.licenseText || `Licensed under ${entry.license}.`].join('\n\n'))
        .join(SEPARATOR);
    fs.writeFileSync(path.join(outDir, `${name}.LICENSES.txt`), `dist/vendor/${name}.cjs bundles the following packages.` + SEPARATOR + text + '\n');
}

export async function bundleVendor(root) {
    const outDir = path.join(root, 'dist', 'vendor');
    fs.mkdirSync(outDir, { recursive: true });
    const result = await esbuild.build({
        stdin: { contents: ENTRY, resolveDir: root, loader: 'js', sourcefile: `${NAME}-entry.cjs` },
        absWorkingDir: root,
        bundle: true,
        platform: 'node',
        format: 'cjs',
        target: 'node22',
        outfile: path.join(outDir, `${NAME}.cjs`),
        // Whitespace and syntax only, names stay readable in stack traces. Licenses are written
        // beside the bundle instead
        minifyWhitespace: true,
        minifySyntax: true,
        legalComments: 'none',
        metafile: true,
        logLevel: 'warning'
    });
    writeLicenses(root, NAME, result.metafile, outDir);
}
