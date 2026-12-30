# Changelog

## [3.1.11](https://github.com/postalsys/email-ai-tools/compare/v3.1.10...v3.1.11) (2026-12-30)


### Bug Fixes

* limit how large a tree a message can create ([35649c5](https://github.com/postalsys/email-ai-tools/commit/35649c56a321699517d60c4b185360c9aba54ca7))
* update dependencies ([dea7807](https://github.com/postalsys/email-ai-tools/commit/dea78073b8078f61a6835d0024802344402fbe16))
* update dependencies ([2446476](https://github.com/postalsys/email-ai-tools/commit/244647676f7d63908b1ae156d3952ff72bb340c3))

## [3.1.10](https://github.com/postalsys/email-ai-tools/compare/v3.1.9...v3.1.10) (2026-12-29)


### Bug Fixes

* update dependencies ([a3e355c](https://github.com/postalsys/email-ai-tools/commit/a3e355c4dd25fbb1c78d07f8a8c6c83c837ccd2b))

## [3.1.9](https://github.com/postalsys/email-ai-tools/compare/v3.1.8...v3.1.9) (2026-12-28)


### Bug Fixes

* update dependencies ([d01d962](https://github.com/postalsys/email-ai-tools/commit/d01d9622f0e1782efa66a0d1cbfc950959a9d1b6))

## [3.1.8](https://github.com/postalsys/email-ai-tools/compare/v3.1.7...v3.1.8) (2026-12-25)


### Bug Fixes

* update dependencies ([eecba02](https://github.com/postalsys/email-ai-tools/commit/eecba02098b41d1dab7899f1c2336bb552f5743c))

## [3.1.7](https://github.com/postalsys/email-ai-tools/compare/v3.1.6...v3.1.7) (2026-12-22)


### Bug Fixes

* bundle the current domutils, css-select, css-what and domhandler ([c10f6fa](https://github.com/postalsys/email-ai-tools/commit/c10f6facc8a0f1a835a089b92765898c91541780))
* update dependencies ([c7e762e](https://github.com/postalsys/email-ai-tools/commit/c7e762e643d5902d9369768e114ed0aa86691b4f))

## [3.1.6](https://github.com/postalsys/email-ai-tools/compare/v3.1.5...v3.1.6) (2026-12-22)


### Bug Fixes

* bundle parse5 8, which no longer throws on unpaired low surrogates ([54f5120](https://github.com/postalsys/email-ai-tools/commit/54f51202319ca71c883765d67b6e087e88ee794b))

## [3.1.5](https://github.com/postalsys/email-ai-tools/compare/v3.1.4...v3.1.5) (2026-12-21)


### Bug Fixes

* update dependencies ([69db14d](https://github.com/postalsys/email-ai-tools/commit/69db14d09e18695315f6dd5aa628eb88bdb84fb2))

## [3.1.4](https://github.com/postalsys/email-ai-tools/compare/v3.1.3...v3.1.4) (2026-12-19)


### Bug Fixes

* update dependencies ([c51bf51](https://github.com/postalsys/email-ai-tools/commit/c51bf51d480c079f88a7a4b360a253a25004f733))

## [3.1.3](https://github.com/postalsys/email-ai-tools/compare/v3.1.2...v3.1.3) (2026-12-13)


### Bug Fixes

* update dependencies ([a7e3c2e](https://github.com/postalsys/email-ai-tools/commit/a7e3c2ee26578a52770a1f3fe5784c732ac11c80))

## [3.1.2](https://github.com/postalsys/email-ai-tools/compare/v3.1.1...v3.1.2) (2026-12-09)


### Bug Fixes

* update dependencies ([8a4f87e](https://github.com/postalsys/email-ai-tools/commit/8a4f87ee1297d279db376b70ffb5cb989df54ef4))

## [3.1.1](https://github.com/postalsys/email-ai-tools/compare/v3.1.0...v3.1.1) (2026-12-02)


### Bug Fixes

* add hidden text to the prompt only where it costs the body nothing ([d3bea3d](https://github.com/postalsys/email-ai-tools/commit/d3bea3dfc12b839436c38cb9989107d6c372999d))
* add hidden text to the prompt only where it costs the body nothing ([6a6adc2](https://github.com/postalsys/email-ai-tools/commit/6a6adc27bb4654f4a561bb6cf2ed0d49b2b50488))
* cost hidden text as the prompt writes it ([e8a7d24](https://github.com/postalsys/email-ai-tools/commit/e8a7d240e142e6ae2bcc7503c6389d5ffe452075))
* update dependencies ([f55d445](https://github.com/postalsys/email-ai-tools/commit/f55d44501bab7770bbbfdae740adeea6bf527276))

## [3.1.0](https://github.com/postalsys/email-ai-tools/compare/v3.0.14...v3.1.0) (2026-11-29)


### Features

* hand hidden text to the model apart from the body, and fail open ([6cd4602](https://github.com/postalsys/email-ai-tools/commit/6cd4602283d55f788a499c874c14f440d8135524))
* keep text the style sheets hide between marks instead of removing it ([09244bf](https://github.com/postalsys/email-ai-tools/commit/09244bfbc6a19321427b2a4fc458f49d2ecd296e))


### Bug Fixes

* bound the hidden text the model is shown, and never let it crowd out the body ([43e158d](https://github.com/postalsys/email-ai-tools/commit/43e158dfc94457f3cd5330c3b11bfe1e1db0cca7))
* hand hidden text to the model in a field of its own instead of marking it in the body ([f4a8248](https://github.com/postalsys/email-ai-tools/commit/f4a8248fe5589b1b496d7c8f3a638ae24f52c34e))
* summarize a message whose HTML the reader's view cannot be built from ([03caa51](https://github.com/postalsys/email-ai-tools/commit/03caa51c3755f686e69c9d597e64f47db4fd87c6))

## [3.0.14](https://github.com/postalsys/email-ai-tools/compare/v3.0.13...v3.0.14) (2026-11-29)


### Bug Fixes

* convert with email-text-tools 3.1.5 ([d805439](https://github.com/postalsys/email-ai-tools/commit/d805439027a5f36bb8334684d64b9960294448db))
* keep the text of a tree within the nesting limit that the parser moves at the limit ([b1daf60](https://github.com/postalsys/email-ai-tools/commit/b1daf60478bba47f1fbd15f342ba19428bb9450d))
* keep the text of a tree within the nesting limit that the parser moves at the limit ([a31f35d](https://github.com/postalsys/email-ai-tools/commit/a31f35da2f738469ea24248ef6ea25e362724349))

## [3.0.13](https://github.com/postalsys/email-ai-tools/compare/v3.0.12...v3.0.13) (2026-11-29)


### Bug Fixes

* convert with email-text-tools 3.1.4 ([de6cde6](https://github.com/postalsys/email-ai-tools/commit/de6cde693381c17287ccabd92def2c938bcf4ebf))
* convert with email-text-tools 3.1.4 ([8a5d3bc](https://github.com/postalsys/email-ai-tools/commit/8a5d3bcd93ef51eb50dee8fbbb7077cb07b7cc23))

## [3.0.12](https://github.com/postalsys/email-ai-tools/compare/v3.0.11...v3.0.12) (2026-11-29)


### Bug Fixes

* summarize a table whose cell spans run into the thousands ([f8a484d](https://github.com/postalsys/email-ai-tools/commit/f8a484dfb039cd377083d6e3a53a5b917f3c05c2))
* summarize a table whose cell spans run into the thousands ([ee23a88](https://github.com/postalsys/email-ai-tools/commit/ee23a883a1ea74848bdd0da33ec51ed96e02d7b4))

## [3.0.11](https://github.com/postalsys/email-ai-tools/compare/v3.0.10...v3.0.11) (2026-11-29)


### Bug Fixes

* hold the nesting limit however the parser moves nodes ([298f858](https://github.com/postalsys/email-ai-tools/commit/298f858553eb5221db24f0212ddd126c93553bf4))
* hold the nesting limit however the parser moves nodes, and measure depth on the walk ([ddf9b25](https://github.com/postalsys/email-ai-tools/commit/ddf9b25aae35d1ce9d71bae9e9b8a8f49094c6c6))

## [3.0.10](https://github.com/postalsys/email-ai-tools/compare/v3.0.9...v3.0.10) (2026-11-28)


### Bug Fixes

* count a template's content toward the nesting limit from the template ([5fdaa64](https://github.com/postalsys/email-ai-tools/commit/5fdaa641721bb29528ba2acf3edc58ec83ceeb66))
* count a template's content toward the nesting limit from the template ([e4661bd](https://github.com/postalsys/email-ai-tools/commit/e4661bd92729e3d85c0cc99d7a264c40d3f0c1c2))

## [3.0.9](https://github.com/postalsys/email-ai-tools/compare/v3.0.8...v3.0.9) (2026-11-28)


### Bug Fixes

* count an Outlook section's depth from where it sits, and trust no hidden attribute under a policy ([8255d42](https://github.com/postalsys/email-ai-tools/commit/8255d4295b68fd22b394de6e609842f1f18c9ad7))
* count an Outlook section's depth from where it sits, and trust no hidden attribute under a policy ([1c6e316](https://github.com/postalsys/email-ai-tools/commit/1c6e31663a141054a512efb8de42c9119ffc9a8e))

## [3.0.8](https://github.com/postalsys/email-ai-tools/compare/v3.0.7...v3.0.8) (2026-11-28)


### Bug Fixes

* convert with email-text-tools 3.1.3 ([66b1f34](https://github.com/postalsys/email-ai-tools/commit/66b1f34a7e40a39af93dfeb3473535fc3c173df3))
* convert with email-text-tools 3.1.3 ([faec450](https://github.com/postalsys/email-ai-tools/commit/faec45026fbe922657b1d29fd9064190dacdc813))

## [3.0.7](https://github.com/postalsys/email-ai-tools/compare/v3.0.6...v3.0.7) (2026-11-28)


### Bug Fixes

* harden the summary's view further after the 3.0.6 reviews ([1e555bb](https://github.com/postalsys/email-ai-tools/commit/1e555bb1f3ac2b56891964c316102b05a3adbabe))
* read a message with a hundred thousand children, and keep template content out of a cut section ([6ae0727](https://github.com/postalsys/email-ai-tools/commit/6ae07277e3038f866ca2a315ef851d5d65250e21))
* summarize a message holding an element named "constructor" ([b347a83](https://github.com/postalsys/email-ai-tools/commit/b347a834058c117c0af6dfa86fcb19a7bfa4c19c))

## [3.0.6](https://github.com/postalsys/email-ai-tools/compare/v3.0.5...v3.0.6) (2026-11-28)


### Bug Fixes

* build the summary's view of a message with the HTML parser browsers follow ([32396e8](https://github.com/postalsys/email-ai-tools/commit/32396e8071939f1b8ecdd30e137dd455c2ed7861))
* close the seventeenth review's ways to leave visible text out of the summary ([22b302f](https://github.com/postalsys/email-ai-tools/commit/22b302f51a9c13364687bb6ae021af8efd3fedc8))
* count a style value as hiding only when it plainly is one ([78e42cf](https://github.com/postalsys/email-ai-tools/commit/78e42cfcf9428cbb3d4ccbeaf5b0448b560a0bc0))
* keep text a reader sees that 3.0.5 left out of the summary ([d6b5643](https://github.com/postalsys/email-ai-tools/commit/d6b56433e396484a939578aabf8054e83c871709))
* keep text a reader sees that 3.0.5 left out of the summary ([986eef8](https://github.com/postalsys/email-ai-tools/commit/986eef837b297721e5cc98416a387e41eb6a5b79))
* keep the text converter's tree the tree the summary's view was written from ([a8c57b1](https://github.com/postalsys/email-ai-tools/commit/a8c57b1b99a11f20688b1aef76c02b9d336bedd2))
* read a message's style sheets as strictly as a browser does ([e5272a3](https://github.com/postalsys/email-ai-tools/commit/e5272a3f3271b5d8bc26d5bdcc8fa2bb7535a150))
* read each style sheet on its own and match class names as browsers split them ([71ac479](https://github.com/postalsys/email-ai-tools/commit/71ac479f9a47737ee2c7bed6218f3d1bcdb154f4))
* read the font and all shorthands, and never read "none 'x'" as none ([aeca543](https://github.com/postalsys/email-ai-tools/commit/aeca543465d9704149c17fc3c76e3b1c9cd60052))
* write no element the text converter reads as raw text ([36a4646](https://github.com/postalsys/email-ai-tools/commit/36a4646a2715935bea2141028c0be6c3695eb492))
* write SVG and MathML elements out as spans for the text converter ([866471e](https://github.com/postalsys/email-ai-tools/commit/866471eed525fc5f03c6d259b0498298ede12d5d))
* write the summary's view of a message out with the parser's own serializer ([54066af](https://github.com/postalsys/email-ai-tools/commit/54066afcf9ab82efa0f93cdc6b72b093f5d9f35b))

## [3.0.5](https://github.com/postalsys/email-ai-tools/compare/v3.0.4...v3.0.5) (2026-11-28)


### Bug Fixes

* harden the summary against content the reader never sees ([f095a74](https://github.com/postalsys/email-ai-tools/commit/f095a746e5f1757fd0365bc967c9ade4e849fc5e))
* limit the tokens the model may spend on a summary ([fcb3068](https://github.com/postalsys/email-ai-tools/commit/fcb306848f18867536fab52723b7b59e8aeb463c))
* pass on only the documented summary properties with the default instructions ([e7cbc1b](https://github.com/postalsys/email-ai-tools/commit/e7cbc1b809493ba0c51aaad703cbed69ba051ddc))
* summarize the HTML part, and leave out text the message's style sheets hide ([2877a45](https://github.com/postalsys/email-ai-tools/commit/2877a4585f954ee150a3736a1a7aa1d2c7c1288f))
* trust a message's style sheets only when they can be read as a mail client reads them ([43e1d75](https://github.com/postalsys/email-ai-tools/commit/43e1d75292b9b1bf144c1fbdf53b1103dbd98f87))

## [3.0.4](https://github.com/postalsys/email-ai-tools/compare/v3.0.3...v3.0.4) (2026-11-26)


### Bug Fixes

* update dependencies ([f0e9a0d](https://github.com/postalsys/email-ai-tools/commit/f0e9a0d042221d5d8530bfb7bb31a284f419a15a))

## [3.0.3](https://github.com/postalsys/email-ai-tools/compare/v3.0.2...v3.0.3) (2026-11-20)


### Bug Fixes

* update dependencies ([c7118e6](https://github.com/postalsys/email-ai-tools/commit/c7118e6883ee7699b0aec725055a5aec59fbc4d8))

## [3.0.2](https://github.com/postalsys/email-ai-tools/compare/v3.0.1...v3.0.2) (2026-11-16)


### Bug Fixes

* update dependencies ([5a21a3d](https://github.com/postalsys/email-ai-tools/commit/5a21a3d07d7b23e1edb7a1fa9dd21a7632fa874b))

## [3.0.1](https://github.com/postalsys/email-ai-tools/compare/v3.0.0...v3.0.1) (2026-11-15)


### Bug Fixes

* update dependencies ([e914d06](https://github.com/postalsys/email-ai-tools/commit/e914d060141ec2eef0666759527113360064a4ad))

## [3.0.0](https://github.com/postalsys/email-ai-tools/compare/v2.4.3...v3.0.0) (2026-11-15)


### ⚠ BREAKING CHANGES

* Node.js 22.22.2, 24.15.0 or newer is required (engines.node ^22.22.2 || ^24.15.0 || >=26.0.0).

### Bug Fixes

* require Node.js 22, move to undici 8 and email-text-tools 3 ([f8cd424](https://github.com/postalsys/email-ai-tools/commit/f8cd424e977c03b3451142280064e735554163c1))

## [2.4.3](https://github.com/postalsys/email-ai-tools/compare/v2.4.2...v2.4.3) (2026-11-10)


### Bug Fixes

* update dependencies ([acf91ae](https://github.com/postalsys/email-ai-tools/commit/acf91aea1b6f8a72cc9aa8e1696648f5df95d9a5))

## [2.4.2](https://github.com/postalsys/email-ai-tools/compare/v2.4.1...v2.4.2) (2026-11-04)


### Bug Fixes

* update dependencies ([5b7b933](https://github.com/postalsys/email-ai-tools/commit/5b7b933d88a8bd7bf5b760397a51df74f1bb6d63))

## [2.4.1](https://github.com/postalsys/email-ai-tools/compare/v2.4.0...v2.4.1) (2026-11-04)


### Bug Fixes

* update dependencies ([ecbd9a6](https://github.com/postalsys/email-ai-tools/commit/ecbd9a6bfb4d466c20389652699fa5c1775eb01d))

## [2.4.0](https://github.com/postalsys/email-ai-tools/compare/v2.3.2...v2.4.0) (2026-10-29)


### Features

* list the signing domains of passing DKIM signatures in parseAuthenticationResults ([e6d468e](https://github.com/postalsys/email-ai-tools/commit/e6d468e7ed4ce71d27da756d540a89cbdd7259b4))

## [2.3.2](https://github.com/postalsys/email-ai-tools/compare/v2.3.1...v2.3.2) (2026-10-22)


### Bug Fixes

* update dependencies ([2e71292](https://github.com/postalsys/email-ai-tools/commit/2e7129248ccd98a0c73989a100f1ef4b1f81836f))

## [2.3.1](https://github.com/postalsys/email-ai-tools/compare/v2.3.0...v2.3.1) (2026-10-20)


### Bug Fixes

* bump tldts to 7.4.19 ([e3f7910](https://github.com/postalsys/email-ai-tools/commit/e3f791065e50b0a75840c5fd0c7335a92488f882))

## [2.3.0](https://github.com/postalsys/email-ai-tools/compare/v2.2.8...v2.3.0) (2026-10-19)


### Features

* migrate to TypeScript with ES module and CommonJS builds ([78ab1f1](https://github.com/postalsys/email-ai-tools/commit/78ab1f1779624cd6e60616f574fd57d1eec097bf))


### Bug Fixes

* bump email-text-tools to 2.5.0 ([c102e8e](https://github.com/postalsys/email-ai-tools/commit/c102e8e4da0b91d6b24eda1beefa3e68ddc6f329))

## [2.2.8](https://github.com/postalsys/email-ai-tools/compare/v2.2.7...v2.2.8) (2026-10-19)


### Bug Fixes

* bump libmime to 5.5.2 and email-text-tools to 2.4.26 ([ee4325c](https://github.com/postalsys/email-ai-tools/commit/ee4325ce083a30c5c43e9efa54ec5e437ffc551c))

## [2.2.7](https://github.com/postalsys/email-ai-tools/compare/v2.2.6...v2.2.7) (2026-10-18)


### Bug Fixes

* bump libmime to 5.5.1 and @postalsys/email-text-tools to 2.4.25 ([90cfcae](https://github.com/postalsys/email-ai-tools/commit/90cfcae395965fc7054ffe75986a0c91afe87620))

## [2.2.6](https://github.com/postalsys/email-ai-tools/compare/v2.2.5...v2.2.6) (2026-10-18)


### Bug Fixes

* bump @postalsys/email-text-tools to 2.4.22 ([193dd6e](https://github.com/postalsys/email-ai-tools/commit/193dd6eef6736dbccbfd39fb7395054983771fc6))

## [2.2.5](https://github.com/postalsys/email-ai-tools/compare/v2.2.4...v2.2.5) (2026-10-16)


### Bug Fixes

* bump @postalsys/email-text-tools to 2.4.21 ([c2a153a](https://github.com/postalsys/email-ai-tools/commit/c2a153a0600e40641e36ac8ae345b2417064129c))

## [2.2.4](https://github.com/postalsys/email-ai-tools/compare/v2.2.3...v2.2.4) (2026-10-16)


### Bug Fixes

* bump libmime, mailparser, email-text-tools and undici ([b9ff17a](https://github.com/postalsys/email-ai-tools/commit/b9ff17a1b3edf56ee901c87d8085b9a1a62e935d))

## [2.2.3](https://github.com/postalsys/email-ai-tools/compare/v2.2.2...v2.2.3) (2026-10-16)


### Bug Fixes

* bound the work a message can make the summariser do, and never pass model-written signals through as code-derived ([d4a1512](https://github.com/postalsys/email-ai-tools/commit/d4a1512d7882746f2f8fc3e0448a6583f54b9677))

## [2.2.2](https://github.com/postalsys/email-ai-tools/compare/v2.2.1...v2.2.2) (2026-10-14)


### Bug Fixes

* **deps:** update libmime to 5.4.8, email-text-tools to 2.4.19 and tldts to 7.4.18 ([7d664e6](https://github.com/postalsys/email-ai-tools/commit/7d664e65cf7c2e0f6091a1f257557d5bd141f0f9))

## [2.2.1](https://github.com/postalsys/email-ai-tools/compare/v2.2.0...v2.2.1) (2026-10-04)


### Bug Fixes

* **deps:** update libmime to 5.4.7 and mailparser to 3.9.35 ([a388b99](https://github.com/postalsys/email-ai-tools/commit/a388b99c46c1784c7f72c788e750111825faf256))

## [2.2.0](https://github.com/postalsys/email-ai-tools/compare/v2.1.0...v2.2.0) (2026-10-01)


### Features

* strip hidden text, check the message in code and verify the authentication results ([a3fd892](https://github.com/postalsys/email-ai-tools/commit/a3fd8927116c860724460391538263ef44e4a4a4))

## [2.1.0](https://github.com/postalsys/email-ai-tools/compare/v2.0.0...v2.1.0) (2026-10-01)


### Features

* export the header whitelist, the reasoning effort levels and the token budget default ([f52882a](https://github.com/postalsys/email-ai-tools/commit/f52882a04227dc55a00da238b9db6df3ea48ec1c))

## [2.0.0](https://github.com/postalsys/email-ai-tools/compare/v1.14.14...v2.0.0) (2026-10-01)


### ⚠ BREAKING CHANGES

* generateSummary() returns { result, usage } instead of the model output with id, tokens and model merged in; options.userPrompt and DEFAULT_USER_PROMPT are options.instructions and DEFAULT_INSTRUCTIONS; the completions endpoint branch for gpt-3.5-turbo-instruct is gone; riskAnalysis(), generateEmbeddings(), getChunkEmbeddings(), embeddingsQuery() and questionQuery() are removed along with the linkify-it, nodemailer, punycode.js and tlds dependencies.

### Features

* return the model output and the request usage apart, trim the library to the summary ([12ab1be](https://github.com/postalsys/email-ai-tools/commit/12ab1be751554fd5f1fe9d040ab6f654b520ffd6))

## [1.14.14](https://github.com/postalsys/email-ai-tools/compare/v1.14.13...v1.14.14) (2026-09-30)


### Bug Fixes

* **deps:** update nodemailer to 10.0.13 ([2f5d154](https://github.com/postalsys/email-ai-tools/commit/2f5d154b80ceb7a07233e512845d9a057c08e561))

## [1.14.13](https://github.com/postalsys/email-ai-tools/compare/v1.14.12...v1.14.13) (2026-09-28)


### Bug Fixes

* **deps:** update libmime to 5.4.6 ([e5a418f](https://github.com/postalsys/email-ai-tools/commit/e5a418f641da6b36be2724d61b0f41e5ca761ab8))

## [1.14.12](https://github.com/postalsys/email-ai-tools/compare/v1.14.11...v1.14.12) (2026-09-28)


### Bug Fixes

* **deps:** pick up email-text-tools 2.4.18 ([436201e](https://github.com/postalsys/email-ai-tools/commit/436201ee41b37dd0e4a1cab85a3a2a6b77c87a13))

## [1.14.11](https://github.com/postalsys/email-ai-tools/compare/v1.14.10...v1.14.11) (2026-09-28)


### Bug Fixes

* estimate tokens without gpt3-tokenizer, cap and batch embeddings input, handle non-JSON API errors ([f08c565](https://github.com/postalsys/email-ai-tools/commit/f08c565355768023c0b0d5645c552704fd1bd1fe))

## [1.14.10](https://github.com/postalsys/email-ai-tools/compare/v1.14.9...v1.14.10) (2026-09-27)


### Bug Fixes

* **deps:** update nodemailer to 10.0.11 and undici to 7.30.0 ([05a1247](https://github.com/postalsys/email-ai-tools/commit/05a12471a0e726fa49cb596c79feb339093410c5))

## [1.14.9](https://github.com/postalsys/email-ai-tools/compare/v1.14.8...v1.14.9) (2026-09-15)


### Bug Fixes

* **deps:** update mailparser to 3.9.28 ([9c0cf28](https://github.com/postalsys/email-ai-tools/commit/9c0cf288a4f5113b877e221c6ec8ec1742012cfb))

## [1.14.8](https://github.com/postalsys/email-ai-tools/compare/v1.14.7...v1.14.8) (2026-09-15)


### Bug Fixes

* **deps:** update libmime to 5.4.4 and mailparser to 3.9.27 ([9bf4524](https://github.com/postalsys/email-ai-tools/commit/9bf45248f57aea13a848ac3068fabe5574c9badf))

## [1.14.7](https://github.com/postalsys/email-ai-tools/compare/v1.14.6...v1.14.7) (2026-09-15)


### Bug Fixes

* **deps:** update nodemailer to 10.0.10 ([1025688](https://github.com/postalsys/email-ai-tools/commit/1025688db8c5cff550e9b0459dff25bae34d58b1))

## [1.14.6](https://github.com/postalsys/email-ai-tools/compare/v1.14.5...v1.14.6) (2026-09-12)


### Bug Fixes

* **deps:** update nodemailer to 10.0.9 and mailparser to 3.9.26 ([f9b0ae7](https://github.com/postalsys/email-ai-tools/commit/f9b0ae7462dd5277a87122eaccd5ba96cd3b7f2f))

## [1.14.5](https://github.com/postalsys/email-ai-tools/compare/v1.14.4...v1.14.5) (2026-09-11)


### Bug Fixes

* **deps:** update mailparser to 3.9.25 ([a6b0b7c](https://github.com/postalsys/email-ai-tools/commit/a6b0b7c920c0c4c747f364748602e5d0aa24d046))
* **deps:** update nodemailer to 10.0.8 and mailparser to 3.9.24 ([ffb860d](https://github.com/postalsys/email-ai-tools/commit/ffb860d359db84a5162f9f7141ca854ef5b7342a))

## [1.14.4](https://github.com/postalsys/email-ai-tools/compare/v1.14.3...v1.14.4) (2026-09-10)


### Bug Fixes

* **deps:** update nodemailer to 10.0.3 ([646439d](https://github.com/postalsys/email-ai-tools/commit/646439d99738e450975e0973c77e0ec1c81f0690))

## [1.14.3](https://github.com/postalsys/email-ai-tools/compare/v1.14.2...v1.14.3) (2026-09-07)


### Bug Fixes

* **deps:** update @postalsys/email-text-tools to 2.4.16 ([5de3962](https://github.com/postalsys/email-ai-tools/commit/5de39622a97e5f5e2a2836f3b8c02f2b3b0f5600))
* **deps:** update nodemailer to 10.0.1 ([6b6f6d5](https://github.com/postalsys/email-ai-tools/commit/6b6f6d57bd4d203f14993e60b186604141a8ae23))

## [1.14.2](https://github.com/postalsys/email-ai-tools/compare/v1.14.1...v1.14.2) (2026-09-06)


### Bug Fixes

* declare the Node 20 floor this package already has ([d6bdad9](https://github.com/postalsys/email-ai-tools/commit/d6bdad946382de45216d82529c6bb103d9b490b9))

## [1.14.1](https://github.com/postalsys/email-ai-tools/compare/v1.14.0...v1.14.1) (2026-09-06)


### Bug Fixes

* **deps:** move to nodemailer 10 ([ab795ad](https://github.com/postalsys/email-ai-tools/commit/ab795ade930bfea67e86eae790a148fa5338cc87))

## [1.14.0](https://github.com/postalsys/email-ai-tools/compare/v1.13.24...v1.14.0) (2026-09-05)


### Features

* send API requests through a caller-supplied undici dispatcher ([63e710b](https://github.com/postalsys/email-ai-tools/commit/63e710b6898e89134cd0b99862aaf61dd020ae59))

## [1.13.24](https://github.com/postalsys/email-ai-tools/compare/v1.13.23...v1.13.24) (2026-09-01)


### Bug Fixes

* **deps:** update nodemailer to 9.1.1 and mailparser to 3.9.20 ([6e5a75a](https://github.com/postalsys/email-ai-tools/commit/6e5a75a0b74d740493e8a812b45d118481087094))

## [1.13.23](https://github.com/postalsys/email-ai-tools/compare/v1.13.22...v1.13.23) (2026-08-31)


### Bug Fixes

* **deps:** update email-text-tools to 2.4.15 ([2f7f71f](https://github.com/postalsys/email-ai-tools/commit/2f7f71fe96602e05154f7271f8a0d8faab09e0cd))

## [1.13.22](https://github.com/postalsys/email-ai-tools/compare/v1.13.21...v1.13.22) (2026-08-31)


### Bug Fixes

* **deps:** update libmime to 5.4.3 for the CP932 extended areas ([c1d2600](https://github.com/postalsys/email-ai-tools/commit/c1d2600c17cd52b41e9c450a39273d4a608784ac))

## [1.13.21](https://github.com/postalsys/email-ai-tools/compare/v1.13.20...v1.13.21) (2026-08-31)


### Bug Fixes

* **deps:** update nodemailer to 9.1.0 ([33c8282](https://github.com/postalsys/email-ai-tools/commit/33c8282086b792505d4611956df8fc741ed6a9a0))

## [1.13.20](https://github.com/postalsys/email-ai-tools/compare/v1.13.19...v1.13.20) (2026-08-27)


### Bug Fixes

* **deps:** update dependencies (nodemailer 9.0.6, mailparser 3.9.17) ([8e5f2ac](https://github.com/postalsys/email-ai-tools/commit/8e5f2ac68c376c7d39436287fe8dfa52078fab95))

## [1.13.19](https://github.com/postalsys/email-ai-tools/compare/v1.13.18...v1.13.19) (2026-08-24)


### Bug Fixes

* **deps:** update @postalsys/email-text-tools to 2.4.14 ([3f48ef8](https://github.com/postalsys/email-ai-tools/commit/3f48ef8bb264521ff6989119074a99d26f6c6557))

## [1.13.18](https://github.com/postalsys/email-ai-tools/compare/v1.13.17...v1.13.18) (2026-08-17)


### Bug Fixes

* **deps:** update email-text-tools to 2.4.13 (node-html-parser 9) ([ad5d46b](https://github.com/postalsys/email-ai-tools/commit/ad5d46bbfd35ec27543277ecdaca8d842b35ca46))

## [1.13.17](https://github.com/postalsys/email-ai-tools/compare/v1.13.16...v1.13.17) (2026-08-11)


### Bug Fixes

* **deps:** update email-text-tools to 2.4.12 (dompurify GHSA-55q2-fjhq-7xh7) ([df80584](https://github.com/postalsys/email-ai-tools/commit/df80584591f41f0c6761786afae7a4eb79d3500a))

## [1.13.16](https://github.com/postalsys/email-ai-tools/compare/v1.13.15...v1.13.16) (2026-08-07)


### Bug Fixes

* **deps:** update dependencies (libmime 5.4.2, nodemailer 9.0.5) ([2d217f5](https://github.com/postalsys/email-ai-tools/commit/2d217f5bbac1f450b772d3eaaf3feb8178746ebe))

## [1.13.15](https://github.com/postalsys/email-ai-tools/compare/v1.13.14...v1.13.15) (2026-07-28)


### Bug Fixes

* **deps:** update undici to 7.29.0 ([1ae29d8](https://github.com/postalsys/email-ai-tools/commit/1ae29d8e7f04eb01c9cd54dc61d41d92358804af))

## [1.13.14](https://github.com/postalsys/email-ai-tools/compare/v1.13.13...v1.13.14) (2026-07-23)


### Bug Fixes

* keep the URL path prefix of custom API base URLs ([6c699da](https://github.com/postalsys/email-ai-tools/commit/6c699da65b5b399877f4a84992f4d0a827987d50))

## [1.13.13](https://github.com/postalsys/email-ai-tools/compare/v1.13.12...v1.13.13) (2026-07-20)


### Bug Fixes

* **deps:** update @postalsys/email-text-tools to 2.4.11 ([f272c4d](https://github.com/postalsys/email-ai-tools/commit/f272c4d8c94720b2d462b5b97b97be8745a9a7ff))

## [1.13.12](https://github.com/postalsys/email-ai-tools/compare/v1.13.11...v1.13.12) (2026-07-05)


### Bug Fixes

* update dependencies (mailparser 3.9.14) ([03b428b](https://github.com/postalsys/email-ai-tools/commit/03b428bbb6b72bf1f2920f28dbd329ed8cfe594c))

## [1.13.11](https://github.com/postalsys/email-ai-tools/compare/v1.13.10...v1.13.11) (2026-07-05)


### Bug Fixes

* update dependencies (libmime 5.4.1, mailparser 3.9.13) ([097b8f6](https://github.com/postalsys/email-ai-tools/commit/097b8f6524dbb281b38db74ffb9545aa669aad9c))

## [1.13.10](https://github.com/postalsys/email-ai-tools/compare/v1.13.9...v1.13.10) (2026-07-05)


### Bug Fixes

* update dependencies (email-text-tools 2.4.10) ([c5d51b8](https://github.com/postalsys/email-ai-tools/commit/c5d51b8af3cf07c88639bf1c400c57794c468d5e))

## [1.13.9](https://github.com/postalsys/email-ai-tools/compare/v1.13.8...v1.13.9) (2026-06-26)


### Bug Fixes

* update dependencies (libmime 5.4.0, mailparser 3.9.12, email-text-tools 2.4.9) ([5e94a37](https://github.com/postalsys/email-ai-tools/commit/5e94a370579539fce5810b49b3c3cf4181de1234))

## [1.13.8](https://github.com/postalsys/email-ai-tools/compare/v1.13.7...v1.13.8) (2026-06-19)


### Bug Fixes

* bump undici to 7.28.0 and email-text-tools to 2.4.8 ([0f02a9a](https://github.com/postalsys/email-ai-tools/commit/0f02a9a53656d0544fd0aa7d7a2a193e7ef3e61c))

## [1.13.7](https://github.com/postalsys/email-ai-tools/compare/v1.13.6...v1.13.7) (2026-06-19)


### Bug Fixes

* bump nodemailer to 9.0.1 ([c8479fd](https://github.com/postalsys/email-ai-tools/commit/c8479fd6b1f3c8ca5c8aa27da0655974c119e178))

## [1.13.6](https://github.com/postalsys/email-ai-tools/compare/v1.13.5...v1.13.6) (2026-06-15)


### Bug Fixes

* refresh dependencies and add project tooling ([2e3955e](https://github.com/postalsys/email-ai-tools/commit/2e3955e071dd96afa3a44413db7978302704048c))

## [1.13.5](https://github.com/postalsys/email-ai-tools/compare/v1.13.4...v1.13.5) (2026-05-29)


### Bug Fixes

* bumped deps ([aee0cb0](https://github.com/postalsys/email-ai-tools/commit/aee0cb0036e612d9ffed0653310beceda2845208))

## [1.13.4](https://github.com/postalsys/email-ai-tools/compare/v1.13.3...v1.13.4) (2026-04-17)


### Bug Fixes

* pin undici to support Node 20 ([90a7d67](https://github.com/postalsys/email-ai-tools/commit/90a7d6771ba3ea257ced9ba319f18812ecee03bf))

## [1.13.3](https://github.com/postalsys/email-ai-tools/compare/v1.13.2...v1.13.3) (2026-04-16)


### Bug Fixes

* Bumped deps ([935fd65](https://github.com/postalsys/email-ai-tools/commit/935fd65b647850ab9fa7ebd986b5b1cf9c43f028))

## [1.13.2](https://github.com/postalsys/email-ai-tools/compare/v1.13.1...v1.13.2) (2026-04-08)


### Bug Fixes

* Bumped deps ([1653a70](https://github.com/postalsys/email-ai-tools/commit/1653a70b6f69328a3d05991893aa28ae1ca0c025))

## [1.13.1](https://github.com/postalsys/email-ai-tools/compare/v1.13.0...v1.13.1) (2026-04-08)


### Bug Fixes

* Bumped deps ([8339682](https://github.com/postalsys/email-ai-tools/commit/833968279ffce801470c8e7a23744fe640ffc2ed))

## [1.13.0](https://github.com/postalsys/email-ai-tools/compare/v1.12.1...v1.13.0) (2026-03-25)


### Features

* add test suite and CI workflow ([2fa43d6](https://github.com/postalsys/email-ai-tools/commit/2fa43d61f29c50a7ae172c41fb7d288f781ccd31))


### Bug Fixes

* Bumped deps ([6a121e6](https://github.com/postalsys/email-ai-tools/commit/6a121e6cb948da5f8bf84e8a4f65f69baf888942))
* require Node 22+ for test CI matrix ([3e689ef](https://github.com/postalsys/email-ai-tools/commit/3e689efe7a50df58d85071bb587a0cbba8ed9bb4))

## [1.12.1](https://github.com/postalsys/email-ai-tools/compare/v1.12.0...v1.12.1) (2026-03-23)


### Bug Fixes

* bumped deps ([bb78e86](https://github.com/postalsys/email-ai-tools/commit/bb78e86b86bc83446e3d92d84d7ada6c0f6275d0))

## [1.12.0](https://github.com/postalsys/email-ai-tools/compare/v1.11.5...v1.12.0) (2026-03-15)


### Features

* **chat:** Added question sorting method ([6b5ce50](https://github.com/postalsys/email-ai-tools/commit/6b5ce506f7d43e03b1dd9f6ae0142c976a4eb88e))
* **embeddings:** Support for embeddings query ([5c40f15](https://github.com/postalsys/email-ai-tools/commit/5c40f1504f969cb39270edf28e06e2ea65681fc1))
* **list-models:** new method to list available models ([7ddb033](https://github.com/postalsys/email-ai-tools/commit/7ddb0334d1cc7b702533aec004b249ef5b1654b7))
* **models:** Support GTP-3 Instruct ([6a15fc4](https://github.com/postalsys/email-ai-tools/commit/6a15fc4fdda175485fc22b2bc5fa68a281ee65f5))
* **openai:** Allow to specify base API url ([04ebd3d](https://github.com/postalsys/email-ai-tools/commit/04ebd3d5adfd88ec7a681bbffed4fb302c982846))
* upgrade to larger context models and improve prompt engineering ([27564ce](https://github.com/postalsys/email-ai-tools/commit/27564ce9fdebb79fcb2803a2c47a895881835874))


### Bug Fixes

* better model listing ([05fff58](https://github.com/postalsys/email-ai-tools/commit/05fff589726c39f3b82691d4383e8d9242fc172f))
* Bumpe deps ([4a87bcd](https://github.com/postalsys/email-ai-tools/commit/4a87bcdf006053b9d0d15c79a8e18ecfaeba641e))
* bumped deps ([45be822](https://github.com/postalsys/email-ai-tools/commit/45be822bb45e5f74455f4415aa61b8cf77fa2352))
* bumped deps ([89c148b](https://github.com/postalsys/email-ai-tools/commit/89c148ba37ee869bfc7c06350efefa7a50fbd630))
* bumped deps ([436db20](https://github.com/postalsys/email-ai-tools/commit/436db20f6c9800a20e10a90622b3a5c94dd611ad))
* bumped deps ([c253ed0](https://github.com/postalsys/email-ai-tools/commit/c253ed026313672adf9432412ab45d0e14870954))
* Bumped deps ([3bfaf06](https://github.com/postalsys/email-ai-tools/commit/3bfaf06a6f69ae8909b9d81c29a5b5b870bdc4db))
* Bumped deps ([27ca978](https://github.com/postalsys/email-ai-tools/commit/27ca97898056061f49312da8bc8bc3afd64fdeb3))
* Bumped deps ([29edd03](https://github.com/postalsys/email-ai-tools/commit/29edd03b160d9f59e8220234185d98ed5aa52b6a))
* Bumped deps ([59e3b08](https://github.com/postalsys/email-ai-tools/commit/59e3b0844c0cdb8a40206c19ed86528e4d7269c5))
* Bumped deps ([95056e4](https://github.com/postalsys/email-ai-tools/commit/95056e471721571bc4ed19a7330745a1540d4632))
* Bumped deps ([008ae6c](https://github.com/postalsys/email-ai-tools/commit/008ae6c6fa95b4aff85fd8229d97837ea068e0bd))
* Bumped deps ([33b87cd](https://github.com/postalsys/email-ai-tools/commit/33b87cdd3f3f26e8ceade75ff99d12219c7c2eb6))
* bumped email-text-tools ([1d487df](https://github.com/postalsys/email-ai-tools/commit/1d487df5e411bb2ccf4d84592e5c138634cc1181))
* **chat:** fixed response parsing for markdown responses ([34c4fdd](https://github.com/postalsys/email-ai-tools/commit/34c4fdda3ee7eca3a66d5f469cb4ee7a1f777083))
* **chat:** generate and return chat topic ([47755fb](https://github.com/postalsys/email-ai-tools/commit/47755fb0a8625df3bc43c2dc5b410d419e90bc03))
* **chat:** Include the name and email of the person asking the question in the prompt for context ([79bf33c](https://github.com/postalsys/email-ai-tools/commit/79bf33ca1ccd47e3680e912aebe8bcd243578507))
* **deloy:** Set up automatic publishing ([18e2dc0](https://github.com/postalsys/email-ai-tools/commit/18e2dc00a2c123995f2e67c81c132e4380021dd7))
* **deps:** bumped dependencies ([b53b9c8](https://github.com/postalsys/email-ai-tools/commit/b53b9c86f7fc963ccf261e27b6ece37b1424281a))
* **deps:** bumped deps ([234a0f3](https://github.com/postalsys/email-ai-tools/commit/234a0f36130500efa72afc194b4e73dc86eb4d24))
* **deps:** Bumped deps ([e2eef79](https://github.com/postalsys/email-ai-tools/commit/e2eef79c36da0a500bd11ab9ffe4bb86fd791b7d))
* **deps:** Bumped deps ([1097be6](https://github.com/postalsys/email-ai-tools/commit/1097be6a6241e2b9bfcece2e8bb07fe078889602))
* **deps:** Bumped deps ([7f41de8](https://github.com/postalsys/email-ai-tools/commit/7f41de8776311c89803fd02ee73423e572981f9e))
* **deps:** Bumped deps ([948331a](https://github.com/postalsys/email-ai-tools/commit/948331abdc924392d0a5654b1683e92131ad6154))
* **deps:** Bumped deps ([52bc6d5](https://github.com/postalsys/email-ai-tools/commit/52bc6d56aaa904a0f640086626a927766e316c14))
* **deps:** Bumped deps ([d1ba73e](https://github.com/postalsys/email-ai-tools/commit/d1ba73ee14c3d1cd680a64fba637ae658460dcf3))
* **deps:** Bumped email-text-tools ([05cd642](https://github.com/postalsys/email-ai-tools/commit/05cd642b31778f8bcddeccf2513d99524db5cc84))
* **deps:** bumped nodemailer ([375c5fd](https://github.com/postalsys/email-ai-tools/commit/375c5fd25162880b32205bee155cf694a91bad23))
* **Deps:** fixed deps ([b6a2dea](https://github.com/postalsys/email-ai-tools/commit/b6a2dea7305bbf064e2d0a24e6c31c87180629c3))
* **deps:** Updated undici ([64ec2e7](https://github.com/postalsys/email-ai-tools/commit/64ec2e7148be9d83a255a08f9ab50a934eeacf99))
* **embeddings:** Changed embeddings output structure ([368467c](https://github.com/postalsys/email-ai-tools/commit/368467cabcb21dab9d4819933f6d3027f3cd3f26))
* **embeddings:** remove quoted lines ([fb5dd92](https://github.com/postalsys/email-ai-tools/commit/fb5dd92b834249a0290113df4c42b2f01eb22e84))
* **logging:** Log API url if verbose ([2e2b9d9](https://github.com/postalsys/email-ai-tools/commit/2e2b9d9bc605b3261f420855d5ae2d0ca5878153))
* **package:** updated package-lock ([a892178](https://github.com/postalsys/email-ai-tools/commit/a89217801c7d05a281c031a9ac72593e29febc97))
* **questions:** Tuned sort ordering ([6f6b3f4](https://github.com/postalsys/email-ai-tools/commit/6f6b3f467e70cca1dab82410c07029ca98932d7d))
* Replaced punycode with punycode.js ([5c54d20](https://github.com/postalsys/email-ai-tools/commit/5c54d202c700230fac4ae87899d32bcafa56dfca))
* trigger release ([9f2237c](https://github.com/postalsys/email-ai-tools/commit/9f2237cf4c97a16de929fb731ac81710e675ac68))

## [1.11.5](https://github.com/postalsys/email-ai-tools/compare/v1.11.4...v1.11.5) (2026-03-15)


### Bug Fixes

* Bumped deps ([3bfaf06](https://github.com/postalsys/email-ai-tools/commit/3bfaf06a6f69ae8909b9d81c29a5b5b870bdc4db))

## [1.11.4](https://github.com/postalsys/email-ai-tools/compare/v1.11.3...v1.11.4) (2026-03-05)


### Bug Fixes

* Bumped deps ([27ca978](https://github.com/postalsys/email-ai-tools/commit/27ca97898056061f49312da8bc8bc3afd64fdeb3))

## [1.11.3](https://github.com/postalsys/email-ai-tools/compare/v1.11.2...v1.11.3) (2026-01-28)


### Bug Fixes

* Bumpe deps ([4a87bcd](https://github.com/postalsys/email-ai-tools/commit/4a87bcdf006053b9d0d15c79a8e18ecfaeba641e))

## [1.11.2](https://github.com/postalsys/email-ai-tools/compare/v1.11.1...v1.11.2) (2026-01-15)


### Bug Fixes

* Bumped deps ([29edd03](https://github.com/postalsys/email-ai-tools/commit/29edd03b160d9f59e8220234185d98ed5aa52b6a))

## [1.11.1](https://github.com/postalsys/email-ai-tools/compare/v1.11.0...v1.11.1) (2025-12-11)


### Bug Fixes

* trigger release ([9f2237c](https://github.com/postalsys/email-ai-tools/commit/9f2237cf4c97a16de929fb731ac81710e675ac68))

## [1.11.0](https://github.com/postalsys/email-ai-tools/compare/v1.10.0...v1.11.0) (2025-11-18)


### Features

* **chat:** Added question sorting method ([6b5ce50](https://github.com/postalsys/email-ai-tools/commit/6b5ce506f7d43e03b1dd9f6ae0142c976a4eb88e))
* **embeddings:** Support for embeddings query ([5c40f15](https://github.com/postalsys/email-ai-tools/commit/5c40f1504f969cb39270edf28e06e2ea65681fc1))
* **list-models:** new method to list available models ([7ddb033](https://github.com/postalsys/email-ai-tools/commit/7ddb0334d1cc7b702533aec004b249ef5b1654b7))
* **models:** Support GTP-3 Instruct ([6a15fc4](https://github.com/postalsys/email-ai-tools/commit/6a15fc4fdda175485fc22b2bc5fa68a281ee65f5))
* **openai:** Allow to specify base API url ([04ebd3d](https://github.com/postalsys/email-ai-tools/commit/04ebd3d5adfd88ec7a681bbffed4fb302c982846))
* upgrade to larger context models and improve prompt engineering ([27564ce](https://github.com/postalsys/email-ai-tools/commit/27564ce9fdebb79fcb2803a2c47a895881835874))


### Bug Fixes

* better model listing ([05fff58](https://github.com/postalsys/email-ai-tools/commit/05fff589726c39f3b82691d4383e8d9242fc172f))
* bumped deps ([45be822](https://github.com/postalsys/email-ai-tools/commit/45be822bb45e5f74455f4415aa61b8cf77fa2352))
* bumped deps ([89c148b](https://github.com/postalsys/email-ai-tools/commit/89c148ba37ee869bfc7c06350efefa7a50fbd630))
* bumped deps ([436db20](https://github.com/postalsys/email-ai-tools/commit/436db20f6c9800a20e10a90622b3a5c94dd611ad))
* bumped deps ([c253ed0](https://github.com/postalsys/email-ai-tools/commit/c253ed026313672adf9432412ab45d0e14870954))
* Bumped deps ([59e3b08](https://github.com/postalsys/email-ai-tools/commit/59e3b0844c0cdb8a40206c19ed86528e4d7269c5))
* Bumped deps ([95056e4](https://github.com/postalsys/email-ai-tools/commit/95056e471721571bc4ed19a7330745a1540d4632))
* Bumped deps ([008ae6c](https://github.com/postalsys/email-ai-tools/commit/008ae6c6fa95b4aff85fd8229d97837ea068e0bd))
* Bumped deps ([33b87cd](https://github.com/postalsys/email-ai-tools/commit/33b87cdd3f3f26e8ceade75ff99d12219c7c2eb6))
* bumped email-text-tools ([1d487df](https://github.com/postalsys/email-ai-tools/commit/1d487df5e411bb2ccf4d84592e5c138634cc1181))
* **chat:** fixed response parsing for markdown responses ([34c4fdd](https://github.com/postalsys/email-ai-tools/commit/34c4fdda3ee7eca3a66d5f469cb4ee7a1f777083))
* **chat:** generate and return chat topic ([47755fb](https://github.com/postalsys/email-ai-tools/commit/47755fb0a8625df3bc43c2dc5b410d419e90bc03))
* **chat:** Include the name and email of the person asking the question in the prompt for context ([79bf33c](https://github.com/postalsys/email-ai-tools/commit/79bf33ca1ccd47e3680e912aebe8bcd243578507))
* **deloy:** Set up automatic publishing ([18e2dc0](https://github.com/postalsys/email-ai-tools/commit/18e2dc00a2c123995f2e67c81c132e4380021dd7))
* **deps:** bumped dependencies ([b53b9c8](https://github.com/postalsys/email-ai-tools/commit/b53b9c86f7fc963ccf261e27b6ece37b1424281a))
* **deps:** bumped deps ([234a0f3](https://github.com/postalsys/email-ai-tools/commit/234a0f36130500efa72afc194b4e73dc86eb4d24))
* **deps:** Bumped deps ([e2eef79](https://github.com/postalsys/email-ai-tools/commit/e2eef79c36da0a500bd11ab9ffe4bb86fd791b7d))
* **deps:** Bumped deps ([1097be6](https://github.com/postalsys/email-ai-tools/commit/1097be6a6241e2b9bfcece2e8bb07fe078889602))
* **deps:** Bumped deps ([7f41de8](https://github.com/postalsys/email-ai-tools/commit/7f41de8776311c89803fd02ee73423e572981f9e))
* **deps:** Bumped deps ([948331a](https://github.com/postalsys/email-ai-tools/commit/948331abdc924392d0a5654b1683e92131ad6154))
* **deps:** Bumped deps ([52bc6d5](https://github.com/postalsys/email-ai-tools/commit/52bc6d56aaa904a0f640086626a927766e316c14))
* **deps:** Bumped deps ([d1ba73e](https://github.com/postalsys/email-ai-tools/commit/d1ba73ee14c3d1cd680a64fba637ae658460dcf3))
* **deps:** Bumped email-text-tools ([05cd642](https://github.com/postalsys/email-ai-tools/commit/05cd642b31778f8bcddeccf2513d99524db5cc84))
* **deps:** bumped nodemailer ([375c5fd](https://github.com/postalsys/email-ai-tools/commit/375c5fd25162880b32205bee155cf694a91bad23))
* **Deps:** fixed deps ([b6a2dea](https://github.com/postalsys/email-ai-tools/commit/b6a2dea7305bbf064e2d0a24e6c31c87180629c3))
* **deps:** Updated undici ([64ec2e7](https://github.com/postalsys/email-ai-tools/commit/64ec2e7148be9d83a255a08f9ab50a934eeacf99))
* **embeddings:** Changed embeddings output structure ([368467c](https://github.com/postalsys/email-ai-tools/commit/368467cabcb21dab9d4819933f6d3027f3cd3f26))
* **embeddings:** remove quoted lines ([fb5dd92](https://github.com/postalsys/email-ai-tools/commit/fb5dd92b834249a0290113df4c42b2f01eb22e84))
* **logging:** Log API url if verbose ([2e2b9d9](https://github.com/postalsys/email-ai-tools/commit/2e2b9d9bc605b3261f420855d5ae2d0ca5878153))
* **package:** updated package-lock ([a892178](https://github.com/postalsys/email-ai-tools/commit/a89217801c7d05a281c031a9ac72593e29febc97))
* **questions:** Tuned sort ordering ([6f6b3f4](https://github.com/postalsys/email-ai-tools/commit/6f6b3f467e70cca1dab82410c07029ca98932d7d))
* Replaced punycode with punycode.js ([5c54d20](https://github.com/postalsys/email-ai-tools/commit/5c54d202c700230fac4ae87899d32bcafa56dfca))

## [1.10.0](https://github.com/postalsys/email-ai-tools/compare/email-ai-tools-v1.9.2...email-ai-tools-v1.10.0) (2025-11-18)


### Features

* upgrade to larger context models and improve prompt engineering ([27564ce](https://github.com/postalsys/email-ai-tools/commit/27564ce9fdebb79fcb2803a2c47a895881835874))

## [1.9.2](https://github.com/postalsys/email-ai-tools/compare/email-ai-tools-v1.9.1...email-ai-tools-v1.9.2) (2025-10-29)


### Bug Fixes

* bumped email-text-tools ([1d487df](https://github.com/postalsys/email-ai-tools/commit/1d487df5e411bb2ccf4d84592e5c138634cc1181))

## [1.9.1](https://github.com/postalsys/email-ai-tools/compare/email-ai-tools-v1.9.0...email-ai-tools-v1.9.1) (2025-10-23)


### Bug Fixes

* bumped deps ([45be822](https://github.com/postalsys/email-ai-tools/commit/45be822bb45e5f74455f4415aa61b8cf77fa2352))

## [1.9.0](https://github.com/postalsys/email-ai-tools/compare/email-ai-tools-v1.8.19...email-ai-tools-v1.9.0) (2025-10-23)


### Features

* **chat:** Added question sorting method ([6b5ce50](https://github.com/postalsys/email-ai-tools/commit/6b5ce506f7d43e03b1dd9f6ae0142c976a4eb88e))
* **embeddings:** Support for embeddings query ([5c40f15](https://github.com/postalsys/email-ai-tools/commit/5c40f1504f969cb39270edf28e06e2ea65681fc1))
* **list-models:** new method to list available models ([7ddb033](https://github.com/postalsys/email-ai-tools/commit/7ddb0334d1cc7b702533aec004b249ef5b1654b7))
* **models:** Support GTP-3 Instruct ([6a15fc4](https://github.com/postalsys/email-ai-tools/commit/6a15fc4fdda175485fc22b2bc5fa68a281ee65f5))
* **openai:** Allow to specify base API url ([04ebd3d](https://github.com/postalsys/email-ai-tools/commit/04ebd3d5adfd88ec7a681bbffed4fb302c982846))


### Bug Fixes

* better model listing ([05fff58](https://github.com/postalsys/email-ai-tools/commit/05fff589726c39f3b82691d4383e8d9242fc172f))
* bumped deps ([89c148b](https://github.com/postalsys/email-ai-tools/commit/89c148ba37ee869bfc7c06350efefa7a50fbd630))
* bumped deps ([436db20](https://github.com/postalsys/email-ai-tools/commit/436db20f6c9800a20e10a90622b3a5c94dd611ad))
* bumped deps ([c253ed0](https://github.com/postalsys/email-ai-tools/commit/c253ed026313672adf9432412ab45d0e14870954))
* Bumped deps ([59e3b08](https://github.com/postalsys/email-ai-tools/commit/59e3b0844c0cdb8a40206c19ed86528e4d7269c5))
* Bumped deps ([95056e4](https://github.com/postalsys/email-ai-tools/commit/95056e471721571bc4ed19a7330745a1540d4632))
* Bumped deps ([008ae6c](https://github.com/postalsys/email-ai-tools/commit/008ae6c6fa95b4aff85fd8229d97837ea068e0bd))
* Bumped deps ([33b87cd](https://github.com/postalsys/email-ai-tools/commit/33b87cdd3f3f26e8ceade75ff99d12219c7c2eb6))
* **chat:** fixed response parsing for markdown responses ([34c4fdd](https://github.com/postalsys/email-ai-tools/commit/34c4fdda3ee7eca3a66d5f469cb4ee7a1f777083))
* **chat:** generate and return chat topic ([47755fb](https://github.com/postalsys/email-ai-tools/commit/47755fb0a8625df3bc43c2dc5b410d419e90bc03))
* **chat:** Include the name and email of the person asking the question in the prompt for context ([79bf33c](https://github.com/postalsys/email-ai-tools/commit/79bf33ca1ccd47e3680e912aebe8bcd243578507))
* **deloy:** Set up automatic publishing ([18e2dc0](https://github.com/postalsys/email-ai-tools/commit/18e2dc00a2c123995f2e67c81c132e4380021dd7))
* **deps:** bumped dependencies ([b53b9c8](https://github.com/postalsys/email-ai-tools/commit/b53b9c86f7fc963ccf261e27b6ece37b1424281a))
* **deps:** bumped deps ([234a0f3](https://github.com/postalsys/email-ai-tools/commit/234a0f36130500efa72afc194b4e73dc86eb4d24))
* **deps:** Bumped deps ([e2eef79](https://github.com/postalsys/email-ai-tools/commit/e2eef79c36da0a500bd11ab9ffe4bb86fd791b7d))
* **deps:** Bumped deps ([1097be6](https://github.com/postalsys/email-ai-tools/commit/1097be6a6241e2b9bfcece2e8bb07fe078889602))
* **deps:** Bumped deps ([7f41de8](https://github.com/postalsys/email-ai-tools/commit/7f41de8776311c89803fd02ee73423e572981f9e))
* **deps:** Bumped deps ([948331a](https://github.com/postalsys/email-ai-tools/commit/948331abdc924392d0a5654b1683e92131ad6154))
* **deps:** Bumped deps ([52bc6d5](https://github.com/postalsys/email-ai-tools/commit/52bc6d56aaa904a0f640086626a927766e316c14))
* **deps:** Bumped deps ([d1ba73e](https://github.com/postalsys/email-ai-tools/commit/d1ba73ee14c3d1cd680a64fba637ae658460dcf3))
* **deps:** Bumped email-text-tools ([05cd642](https://github.com/postalsys/email-ai-tools/commit/05cd642b31778f8bcddeccf2513d99524db5cc84))
* **deps:** bumped nodemailer ([375c5fd](https://github.com/postalsys/email-ai-tools/commit/375c5fd25162880b32205bee155cf694a91bad23))
* **Deps:** fixed deps ([b6a2dea](https://github.com/postalsys/email-ai-tools/commit/b6a2dea7305bbf064e2d0a24e6c31c87180629c3))
* **deps:** Updated undici ([64ec2e7](https://github.com/postalsys/email-ai-tools/commit/64ec2e7148be9d83a255a08f9ab50a934eeacf99))
* **embeddings:** Changed embeddings output structure ([368467c](https://github.com/postalsys/email-ai-tools/commit/368467cabcb21dab9d4819933f6d3027f3cd3f26))
* **embeddings:** remove quoted lines ([fb5dd92](https://github.com/postalsys/email-ai-tools/commit/fb5dd92b834249a0290113df4c42b2f01eb22e84))
* **logging:** Log API url if verbose ([2e2b9d9](https://github.com/postalsys/email-ai-tools/commit/2e2b9d9bc605b3261f420855d5ae2d0ca5878153))
* **package:** updated package-lock ([a892178](https://github.com/postalsys/email-ai-tools/commit/a89217801c7d05a281c031a9ac72593e29febc97))
* **questions:** Tuned sort ordering ([6f6b3f4](https://github.com/postalsys/email-ai-tools/commit/6f6b3f467e70cca1dab82410c07029ca98932d7d))
* Replaced punycode with punycode.js ([5c54d20](https://github.com/postalsys/email-ai-tools/commit/5c54d202c700230fac4ae87899d32bcafa56dfca))

## [1.8.19](https://github.com/postalsys/email-ai-tools/compare/v1.8.18...v1.8.19) (2025-10-09)


### Bug Fixes

* Bumped deps ([59e3b08](https://github.com/postalsys/email-ai-tools/commit/59e3b0844c0cdb8a40206c19ed86528e4d7269c5))

## [1.8.18](https://github.com/postalsys/email-ai-tools/compare/v1.8.17...v1.8.18) (2025-09-29)


### Bug Fixes

* bumped deps ([89c148b](https://github.com/postalsys/email-ai-tools/commit/89c148ba37ee869bfc7c06350efefa7a50fbd630))

## [1.8.17](https://github.com/postalsys/email-ai-tools/compare/v1.8.16...v1.8.17) (2025-09-29)


### Bug Fixes

* Bumped deps ([95056e4](https://github.com/postalsys/email-ai-tools/commit/95056e471721571bc4ed19a7330745a1540d4632))

## [1.8.16](https://github.com/postalsys/email-ai-tools/compare/v1.8.15...v1.8.16) (2025-06-29)


### Bug Fixes

* Bumped deps ([008ae6c](https://github.com/postalsys/email-ai-tools/commit/008ae6c6fa95b4aff85fd8229d97837ea068e0bd))

## [1.8.15](https://github.com/postalsys/email-ai-tools/compare/v1.8.14...v1.8.15) (2025-05-20)


### Bug Fixes

* Bumped deps ([33b87cd](https://github.com/postalsys/email-ai-tools/commit/33b87cdd3f3f26e8ceade75ff99d12219c7c2eb6))

## [1.8.14](https://github.com/postalsys/email-ai-tools/compare/v1.8.13...v1.8.14) (2025-02-22)


### Bug Fixes

* bumped deps ([436db20](https://github.com/postalsys/email-ai-tools/commit/436db20f6c9800a20e10a90622b3a5c94dd611ad))

## [1.8.13](https://github.com/postalsys/email-ai-tools/compare/v1.8.12...v1.8.13) (2025-01-26)


### Bug Fixes

* **deps:** Bumped deps ([e2eef79](https://github.com/postalsys/email-ai-tools/commit/e2eef79c36da0a500bd11ab9ffe4bb86fd791b7d))

## [1.8.12](https://github.com/postalsys/email-ai-tools/compare/v1.8.11...v1.8.12) (2025-01-26)


### Bug Fixes

* **deps:** Bumped deps ([1097be6](https://github.com/postalsys/email-ai-tools/commit/1097be6a6241e2b9bfcece2e8bb07fe078889602))

## [1.8.11](https://github.com/postalsys/email-ai-tools/compare/v1.8.10...v1.8.11) (2024-09-08)


### Bug Fixes

* Replaced punycode with punycode.js ([5c54d20](https://github.com/postalsys/email-ai-tools/commit/5c54d202c700230fac4ae87899d32bcafa56dfca))

## [1.8.10](https://github.com/postalsys/email-ai-tools/compare/v1.8.9...v1.8.10) (2024-08-22)


### Bug Fixes

* **deps:** Bumped email-text-tools ([05cd642](https://github.com/postalsys/email-ai-tools/commit/05cd642b31778f8bcddeccf2513d99524db5cc84))

## [1.8.9](https://github.com/postalsys/email-ai-tools/compare/v1.8.8...v1.8.9) (2024-08-20)


### Bug Fixes

* **deps:** Updated undici ([64ec2e7](https://github.com/postalsys/email-ai-tools/commit/64ec2e7148be9d83a255a08f9ab50a934eeacf99))

## [1.8.8](https://github.com/postalsys/email-ai-tools/compare/v1.8.7...v1.8.8) (2024-07-03)


### Bug Fixes

* better model listing ([05fff58](https://github.com/postalsys/email-ai-tools/commit/05fff589726c39f3b82691d4383e8d9242fc172f))
* bumped deps ([c253ed0](https://github.com/postalsys/email-ai-tools/commit/c253ed026313672adf9432412ab45d0e14870954))

## [1.8.7](https://github.com/postalsys/email-ai-tools/compare/v1.8.6...v1.8.7) (2024-04-12)


### Bug Fixes

* **deps:** Bumped deps ([7f41de8](https://github.com/postalsys/email-ai-tools/commit/7f41de8776311c89803fd02ee73423e572981f9e))

## [1.8.6](https://github.com/postalsys/email-ai-tools/compare/v1.8.5...v1.8.6) (2024-02-29)


### Bug Fixes

* **deps:** Bumped deps ([948331a](https://github.com/postalsys/email-ai-tools/commit/948331abdc924392d0a5654b1683e92131ad6154))

## [1.8.5](https://github.com/postalsys/email-ai-tools/compare/v1.8.4...v1.8.5) (2024-02-18)


### Bug Fixes

* **deps:** bumped deps ([234a0f3](https://github.com/postalsys/email-ai-tools/commit/234a0f36130500efa72afc194b4e73dc86eb4d24))

## [1.8.4](https://github.com/postalsys/email-ai-tools/compare/v1.8.3...v1.8.4) (2024-02-18)


### Bug Fixes

* **Deps:** fixed deps ([b6a2dea](https://github.com/postalsys/email-ai-tools/commit/b6a2dea7305bbf064e2d0a24e6c31c87180629c3))

## [1.8.3](https://github.com/postalsys/email-ai-tools/compare/v1.8.2...v1.8.3) (2024-02-18)


### Bug Fixes

* **deps:** bumped dependencies ([b53b9c8](https://github.com/postalsys/email-ai-tools/commit/b53b9c86f7fc963ccf261e27b6ece37b1424281a))

## [1.8.2](https://github.com/postalsys/email-ai-tools/compare/v1.8.1...v1.8.2) (2024-02-18)


### Bug Fixes

* **deps:** Bumped deps ([52bc6d5](https://github.com/postalsys/email-ai-tools/commit/52bc6d56aaa904a0f640086626a927766e316c14))

## [1.8.1](https://github.com/postalsys/email-ai-tools/compare/v1.8.0...v1.8.1) (2024-02-02)


### Bug Fixes

* **deps:** bumped nodemailer ([375c5fd](https://github.com/postalsys/email-ai-tools/commit/375c5fd25162880b32205bee155cf694a91bad23))

## [1.8.0](https://github.com/postalsys/email-ai-tools/compare/v1.7.2...v1.8.0) (2023-11-27)


### Features

* **list-models:** new method to list available models ([7ddb033](https://github.com/postalsys/email-ai-tools/commit/7ddb0334d1cc7b702533aec004b249ef5b1654b7))

## [1.7.2](https://github.com/postalsys/email-ai-tools/compare/v1.7.1...v1.7.2) (2023-10-31)


### Bug Fixes

* **deps:** Bumped deps ([d1ba73e](https://github.com/postalsys/email-ai-tools/commit/d1ba73ee14c3d1cd680a64fba637ae658460dcf3))

## [1.7.1](https://github.com/postalsys/email-ai-tools/compare/v1.7.0...v1.7.1) (2023-10-26)


### Bug Fixes

* **questions:** Tuned sort ordering ([6f6b3f4](https://github.com/postalsys/email-ai-tools/commit/6f6b3f467e70cca1dab82410c07029ca98932d7d))

## [1.7.0](https://github.com/postalsys/email-ai-tools/compare/v1.6.3...v1.7.0) (2023-10-24)


### Features

* **openai:** Allow to specify base API url ([04ebd3d](https://github.com/postalsys/email-ai-tools/commit/04ebd3d5adfd88ec7a681bbffed4fb302c982846))


### Bug Fixes

* **logging:** Log API url if verbose ([2e2b9d9](https://github.com/postalsys/email-ai-tools/commit/2e2b9d9bc605b3261f420855d5ae2d0ca5878153))

## [1.6.3](https://github.com/postalsys/email-ai-tools/compare/v1.6.2...v1.6.3) (2023-10-20)


### Bug Fixes

* **chat:** generate and return chat topic ([47755fb](https://github.com/postalsys/email-ai-tools/commit/47755fb0a8625df3bc43c2dc5b410d419e90bc03))

## [1.6.2](https://github.com/postalsys/email-ai-tools/compare/v1.6.1...v1.6.2) (2023-10-03)


### Bug Fixes

* **chat:** fixed response parsing for markdown responses ([34c4fdd](https://github.com/postalsys/email-ai-tools/commit/34c4fdda3ee7eca3a66d5f469cb4ee7a1f777083))

## [1.6.1](https://github.com/postalsys/email-ai-tools/compare/v1.6.0...v1.6.1) (2023-10-02)


### Bug Fixes

* **chat:** Include the name and email of the person asking the question in the prompt for context ([79bf33c](https://github.com/postalsys/email-ai-tools/commit/79bf33ca1ccd47e3680e912aebe8bcd243578507))

## [1.6.0](https://github.com/postalsys/email-ai-tools/compare/v1.5.1...v1.6.0) (2023-10-02)


### Features

* **chat:** Added question sorting method ([6b5ce50](https://github.com/postalsys/email-ai-tools/commit/6b5ce506f7d43e03b1dd9f6ae0142c976a4eb88e))

## [1.5.1](https://github.com/postalsys/email-ai-tools/compare/v1.5.0...v1.5.1) (2023-09-27)


### Bug Fixes

* **package:** updated package-lock ([a892178](https://github.com/postalsys/email-ai-tools/commit/a89217801c7d05a281c031a9ac72593e29febc97))

## [1.5.0](https://github.com/postalsys/email-ai-tools/compare/v1.4.1...v1.5.0) (2023-09-27)


### Features

* **embeddings:** Support for embeddings query ([5c40f15](https://github.com/postalsys/email-ai-tools/commit/5c40f1504f969cb39270edf28e06e2ea65681fc1))

## [1.4.1](https://github.com/postalsys/email-ai-tools/compare/v1.4.0...v1.4.1) (2023-09-23)


### Bug Fixes

* **embeddings:** remove quoted lines ([fb5dd92](https://github.com/postalsys/email-ai-tools/commit/fb5dd92b834249a0290113df4c42b2f01eb22e84))

## [1.4.0](https://github.com/postalsys/email-ai-tools/compare/v1.3.4...v1.4.0) (2023-09-20)


### Features

* **models:** Support GTP-3 Instruct ([6a15fc4](https://github.com/postalsys/email-ai-tools/commit/6a15fc4fdda175485fc22b2bc5fa68a281ee65f5))

## [1.3.4](https://github.com/postalsys/email-ai-tools/compare/v1.3.3...v1.3.4) (2023-09-19)


### Bug Fixes

* **embeddings:** Changed embeddings output structure ([368467c](https://github.com/postalsys/email-ai-tools/commit/368467cabcb21dab9d4819933f6d3027f3cd3f26))

## [1.3.3](https://github.com/postalsys/email-ai-tools/compare/v1.3.2...v1.3.3) (2023-09-19)


### Bug Fixes

* **deloy:** Set up automatic publishing ([18e2dc0](https://github.com/postalsys/email-ai-tools/commit/18e2dc00a2c123995f2e67c81c132e4380021dd7))
