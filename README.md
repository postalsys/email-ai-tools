# email-ai-tools

Summarize and risk-score email messages with an OpenAI-compatible chat model. This is the library behind the AI processing feature of [EmailEngine](https://emailengine.app/).

## Install

```
npm install @postalsys/email-ai-tools
```

Node.js 22.22.2, 24.15.0 or later, no native dependencies. Ships ES module and CommonJS builds with type declarations: `import { generateSummary } from '@postalsys/email-ai-tools'` and `require('@postalsys/email-ai-tools')` both work.

## generateSummary(message, apiToken, options)

Sends one email to the chat completions endpoint and returns what the model reported about it.

```js
const { generateSummary } = require('@postalsys/email-ai-tools');

const { result, usage } = await generateSummary(
    {
        subject: 'Meeting tomorrow at 2pm',
        from: { name: 'Jane Doe', address: 'jane@example.com' },
        date: 'Mon, 17 Oct 2022 09:42:07 +0300',
        headers: [{ key: 'authentication-results', value: 'mx.example.com; spf=pass; dkim=pass; dmarc=pass' }],
        attachments: [{ filename: 'agenda.pdf', contentType: 'application/pdf' }],
        text: 'Can we go through the Q4 roadmap tomorrow at 2pm in room A?'
    },
    process.env.OPENAI_API_KEY
);

console.log(result);
// {
//   summary: 'Jane asks to review the Q4 roadmap tomorrow at 2pm in room A.',
//   sentiment: 'positive',
//   shouldReply: true,
//   riskAssessment: { risk: 1, signals: [] },
//   events: [{ description: 'Q4 roadmap review', type: 'meeting', startTime: '2022-10-18T14:00:00', location: 'room A' }],
//   actions: [{ description: 'Confirm the meeting' }]
// }

console.log(usage);
// { id: 'chatcmpl-...', model: 'gpt-6-luna', servedModel: 'gpt-6-luna-2026-09-22', tokens: 812, promptTokens: 790, completionTokens: 22, time: 1430, charactersRemoved: 0 }
```

### Message

| Property      | Description                                                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `subject`     | Decoded subject line. Falls back to the `subject` header                                                                                             |
| `from`        | Sender, as a string or as `{ name, address }`. Falls back to the `from` header                                                                       |
| `date`        | `Date` object or the raw header value. Falls back to the `date` header                                                                               |
| `headers`     | Array of `{ key, value }` objects; `value` may be a string or a list of strings. Encoded words are decoded. Only whitelisted headers reach the model |
| `attachments` | Array of `{ filename, contentType }` objects. Other properties are ignored                                                                           |
| `text`        | Plain text body                                                                                                                                      |
| `html`        | HTML body. Read in place of `text` whenever it has any text, because that is the part a mail client shows                                            |

The whitelisted headers are `from`, `reply-to`, `to`, `cc`, `bcc`, `date`, `subject`, `in-reply-to`, `references`, `list-id`, `auto-submitted`, `precedence` and `authentication-results`. Of the authentication results only the topmost value, the one added by the receiving server, is passed on. Add more with `options.allowedHeaders`.

### Options

| Option                        | Default                              | Description                                                                                                                                              |
| ----------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `baseApiUrl`                  | `https://api.openai.com`             | Base URL of an OpenAI-compatible API, including any path prefix the service mounts it under, for example `https://<resource>.openai.azure.com/openai/v1` |
| `gptModel`                    | `DEFAULT_MODEL`                      | Model name                                                                                                                                               |
| `instructions`                | `DEFAULT_INSTRUCTIONS`               | The analysis instructions, including the JSON properties to return. Replaces the default block as a whole                                                |
| `systemPrompt`                | `DEFAULT_SYSTEM_PROMPT`              | The role and the untrusted-data rule at the top of the system message                                                                                    |
| `maxTokens`                   | `30000`                              | Budget for the whole prompt as an estimated token count. The email text is cut to fit                                                                    |
| `maxCompletionTokens`         | `4000`, `16000` from `medium` effort | Most tokens the answer may take, reasoning included, sent as `max_completion_tokens`. An answer cut short fails with `finishReason: "length"`            |
| `reasoningEffort`             | `low` for reasoning models           | Sent as `reasoning_effort`. Reasoning models are GPT-5 and later, gpt-oss and the o-series; others get nothing unless a value is given                   |
| `temperature`                 |                                      | Sampling temperature                                                                                                                                     |
| `topP`                        |                                      | Nucleus sampling cutoff                                                                                                                                  |
| `jsonMode`                    | `true`                               | Asks for a JSON object response (`response_format`)                                                                                                      |
| `user`                        |                                      | End-user identifier passed to the API                                                                                                                    |
| `allowedHeaders`              |                                      | Header names to pass on in addition to the whitelist                                                                                                     |
| `trustedAuthservIds`          |                                      | Names of the servers whose `Authentication-Results` header counts as verified, hosts under them included                                                 |
| `acceptUnnamedAuthentication` | `false`                              | Whether an `Authentication-Results` header without an authserv-id counts as verified                                                                     |
| `dispatcher`                  | the module's own agent               | undici dispatcher the request goes through, for example a `ProxyAgent`                                                                                   |
| `signal`                      |                                      | `AbortSignal` that cancels the request and any rate limit wait                                                                                           |
| `verbose`                     | `false`                              | Logs the request and the response to stderr and includes the fitted text as `usage.text`                                                                 |

A parameter the backend refuses with a 400 that names it (`response_format`, `reasoning_effort`, `temperature`, `top_p`, `max_completion_tokens`, `max_tokens`) is dropped, the request is repeated, and the refusal is remembered for that endpoint and model. A refused `max_completion_tokens` is sent as `max_tokens` first, so a server that predates the newer name still limits the answer. That is what makes one configuration work across OpenAI's reasoning models, its chat models, which reject `reasoning_effort`, and compatible servers that know neither. The sampling parameters are not even sent to a model that is reasoning, since every such model refuses them; with the effort set to `none` they are sent again.

### What the model sees, and what code checks first

The email is untrusted input, and the library does not leave its verdict to the model alone:

- **The model reads the part the recipient sees.** When a message has an HTML part, that is what is read, however long the plain text beside it: a sender writes both, and a plain part no mail client shows is where text meant only for the model would go. The plain text is read only when there is no HTML, or the HTML has no text at all.
- **Hidden text is kept out of the body.** An element hidden by what it carries itself (its `style` attribute: `display:none`, `visibility:hidden`, a font size below a pixel, an opacity of zero; or the `hidden` attribute), scripts, styles and comments are dropped before the HTML is converted. Text hidden any other way (by the message's style sheets, or a block-level box of no height that clips its content) is taken out of the body too, and handed to the model apart from it, in a `hiddenText` field of its own (at most 50 entries of 1,000 characters), which the model is told never to follow nor present as the message: a wrong reading of a sheet then never takes text a reader sees away from the model, and hidden text can never pass for the body. Zero-width, soft-hyphen and bidirectional control characters are removed from the text. The model reads what the recipient sees. An element hidden only by an inherited property (visibility, font size) is kept when something inside it sets that property again, as email templates do with a `font-size:0` wrapper, and a table or a form control counts as setting the font size again, as browsers do. A box of no height counts only on a block-level element, never on the root, the body, a fieldset, a dialog or a form control, and is kept when something inside it is positioned `absolute` or `fixed` or the clipping is undone. A negative text indent is not treated as hiding: it moves the first line only. A value counts as hiding only when it plainly is one (`none`, an exact zero); any other value, one computed with `calc()` or `var()`, a keyword or one a browser rejects, keeps the text, and declarations are split where CSS splits them.
- **The document is built the way a browser builds it.** The HTML is parsed with parse5, the parser that follows the HTML standard browsers implement, so paragraphs close, tables get their `tbody`, stray content moves out of tables and raw text stays text exactly where a mail client does it. Nesting past 500 levels is left out.
- **Style sheets count only when they can be read faithfully**, and what they hide goes to `hiddenText`, never lost. The message's own `<style>` rules are weighed with the `style` attributes the way a mail client weighs them: by specificity, then by their place in the sheet, the attribute after the rules, and `!important` declarations after all of those. Removing text a reader sees would be worse than leaving in text they do not, so the sheets count for nothing, and only `style` attributes do, whenever a rule that could show an element again cannot be read: a pseudo-class or a sibling combinator, a selector on the root or body's children (a webmail shows the message inside a page of its own), a media query that does not hold for every reader, another at-rule, an `@import` or a linked style sheet, a sheet in a conditional comment or in `noscript`, an escaped property name, SVG or MathML, more than 100 such rules, or matching them all would cost more than a fixed budget. A document in quirks mode is shown in quirks mode by a client that renders it as its own page and in standards mode by a webmail, so there mixed-case class or id names and a paragraph around a table leave the sheets unread too, as does a document cut short. When the sheets are not read, a `style` attribute still hides only when nothing unread could override it (no `!`, no `@import`, no linked sheet), and the `hidden` attribute only when no sheet sets a display.
- **Conditional comments are read as the clients read them.** Outlook-only content (`<!--[if mso]>...<![endif]-->`) is kept, parsed on its own so nothing it leaves open reaches past it, unless it opens a comment of its own, and the downlevel-revealed form email builders write (`<!--[if !mso]><!-->...<!--<![endif]-->`) keeps the content between its two comments. Comments end where a browser ends them.
- **The work is bounded.** At most 1 MB of HTML and 128 KB of style sheets is read, elements nested more than 500 deep are left out (as the text converter would leave them out), so is what comes after the first 250,000 nodes or 2 MB of attributes the parser creates, and the style sheet rules are applied only while the estimated cost of matching them stays under a fixed budget. A hostile message costs about as much as an ordinary large one.
- **Signals are collected in code**, on the full message and before anything is removed, and the ones that carry a floor are passed to the model as `signals`: an executable or double-extension attachment (by extension or content type, after the name is normalised), an attachment a browser runs code from (HTML, SVG), a link whose text names a different host than its target (links read the way a browser does, hidden links included, image alt text counted as link text), a lookalike domain mixing scripts (a Cyrillic letter inside `paypal.com`, in unicode, punycode or percent encoding), a display name that reads as an address on another domain, a reply address on another domain, and a verified authentication failure. Each carries a quoted, cleaned detail.
- **The risk score has a floor.** After the model answers, `riskAssessment.risk` is raised to the floor of the signals found (4 for an executable attachment or a lookalike domain, 3 for a link mismatch, a scriptable attachment, a display name address or a failed authentication, 2 for a reply address elsewhere), the assessment says what was found, and `riskAssessment.signals` lists the codes. That list is always what the code found, an empty one when nothing was, whatever the model wrote there. A model talked into "risk 1" by text inside the message still delivers a 4 when the attachment is an executable. When the model's answer cannot be parsed, or the prompt cannot be fitted into the token budget, the error carries the signals.
- **Authentication results are parsed, and trusted only when the server that wrote them is.** The topmost `Authentication-Results` header becomes an `authentication` block with the SPF, DKIM, DMARC and ARC results and a `verified` flag, and is kept out of `headers` so the model never reads it as text a sender could have written; the ARC results header is not passed on at all. The parser handles nested comments and quoted strings, and lets a failure win when a method is repeated. `verified` is true when the header's authserv-id is one of `options.trustedAuthservIds` or a host under one, or when the header carries no authserv-id and `options.acceptUnnamedAuthentication` is set (Microsoft 365 writes such headers). The default instructions tell the model that an unverified or missing verdict means unknown, not failed. The library sees headers by name, not by position, so it cannot tell whether the topmost header was written by the receiving server or arrived with the message: the caller decides what to trust accordingly, and should not trust a name a sender could guess.

`generateSummary()` returns every signal it found, including the ones without a floor (hidden content left out of the body, invisible characters removed, and `unreadableHtml` when the reader's view of the HTML could not be built and the HTML was converted as it is), as a third property, `signals`, each with its `code`, `detail` and `floor`.

### Prompt layout

The system message carries the role, the rule that the email is untrusted data, the instructions and a description of the input format. The user message is a single JSON object with the email: `subject`, `from`, `date`, `headers`, `attachments` and `text`. Nothing of the email is mixed into the instructions.

### Result

`result` is the JSON object the model returned, with `null` and empty values removed. The properties the default instructions ask for are normalized: `sentiment` is lower-cased and must be one of `positive`, `neutral` or `negative`, `shouldReply` is a boolean, `riskAssessment.risk` is an integer from 1 to 5, `summary` and `riskAssessment.assessment` are cut at 1000 characters, and `events` and `actions` are arrays of at most 50 objects whose values are strings (cut the same way), numbers or booleans. A value that cannot be made to fit is dropped.

With the default instructions, only the documented properties are passed on: `summary`, `sentiment`, `shouldReply`, `riskAssessment` with `risk`, `assessment` and `signals`, `events` with `description`, `type`, `startTime`, `endTime` and `location`, and `actions` with `description` and `dueDate`. A property the model was not asked for is one the message asked it to write, and a consumer cannot tell it from a checked fact. Properties that custom `instructions` ask for are passed on, within bounds at every level: strings cut at 1000 characters, lists at 50 entries, objects at 50 properties and nesting at four levels.

### Using the result safely

Text in the email can steer what the model writes. Treat the result as a hint about the message, never as a decision:

- `riskAssessment.risk` is advisory. The floors make a low score impossible when code found something, but a message with no signal can still talk the model into a 1. Never use a low score to let a message through a check you would otherwise apply
- `summary`, `assessment` and the text of `events` and `actions` contain words the sender chose. Escape them before you render them as HTML, and do not pass them to another model as instructions

`usage` holds the request id, the model name requested and the one the API reports it served, the token counts, the request time in milliseconds and how many characters were cut from the text to fit the budget.

### Errors

The promise rejects with an `Error` carrying `statusCode` and, when the API gave one, `code`. A 429 is retried up to five times honoring `Retry-After`. A response without a JSON object fails with `Failed to parse output from OpenAI API`, `textContent` holding the output and `finishReason` the reason the model stopped. A prompt that does not fit the budget even without any text fails with the code `PROMPT_TOO_LONG` before any request is made.

## listModels(apiToken, options)

Lists the models the endpoint serves, newest family first, each with a display name.

```js
const { listModels } = require('@postalsys/email-ai-tools');

const { models } = await listModels(process.env.OPENAI_API_KEY);
// [{ id: 'gpt-6-astra', name: 'GPT-6 Astra', ... }, { id: 'gpt-6-luna', name: 'GPT-6 Luna', ... }, ...]
```

Each entry carries a short `description` and a `recommended` flag for the models that suit email triage (capable enough, cheap enough to run on every message); `describeModel(id)` gives the same for any name. Models that are not chat models are left out unless `chatOnly: false` is set. On OpenAI's own endpoint the names are known, so embeddings, speech, images, video, moderation, the legacy completion models and specialised variants such as codex or search are all dropped; on another endpoint the names are whatever the operator pulled, so only embeddings, speech and reranking models are. `baseApiUrl`, `dispatcher`, `signal` and `verbose` work as above.

## Other exports

- `DEFAULT_MODEL`, `DEFAULT_REASONING_EFFORT`, `DEFAULT_MAX_TOKENS`, `DEFAULT_SYSTEM_PROMPT` and `DEFAULT_INSTRUCTIONS`, for a UI that lets the operator edit the instructions, pick the model or set the budget
- `REASONING_EFFORTS`, the effort levels a UI can offer (`none`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`), of which each model family supports a subset
- `ALLOWED_HEADERS`, the header whitelist, for a caller that decides which headers to fetch for the summary
- `describeModel(id)`, a short description and a recommended flag for a model name

## Upgrading from 1.x

- `generateSummary()` returns `{ result, usage }`. The request id, token count and model name are no longer merged into the model's own output; read them from `usage`
- The analysis instructions live in the system message and are overridden with `options.instructions`. `options.userPrompt` and `DEFAULT_USER_PROMPT` are gone
- Header values are decoded and lists are flattened, and `subject`, `from` and `date` are passed to the model as their own properties
- The default model is `gpt-6-luna`, the default instructions no longer ask for `replyText`, and reasoning models get `reasoning_effort: "low"`
- `riskAnalysis()`, `generateEmbeddings()`, `getChunkEmbeddings()`, `embeddingsQuery()` and `questionQuery()` were removed, along with the completions endpoint branch for `gpt-3.5-turbo-instruct`

## License

MIT
