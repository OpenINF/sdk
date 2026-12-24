/**
 * @file Lay out each signature in the API reference the way Prettier would.
 * @author The OpenINF Authors & Friends
 * @license MIT OR Apache-2.0 OR BlueOak-1.0.0
 * @module {type ES6Module} tools/signature-layout
 */

// The Markdown plugin breaks a signature over several lines by counting its
// parameters, not by measuring it: three short ones are split, with a space
// left at the end of each line, while a union of sixty names stays on one line
// that a reader has to scroll sideways through. The signature is the part of
// a page that is read first, so it is formatted here like the examples below
// it, which are Prettier's work too.
//
// Which fences are signatures is told by what follows them. The plugin writes
// "Defined in:" under each one and under nothing else.

import { format } from 'prettier';

// A type can hold backticks, so a fence ends at a line that starts with three.
const SIGNATURE =
  /^```ts\n((?!```).*(?:\n(?!```).*)*)\n```(?=\n\nDefined in: )/gm;

// What a member is wrapped in to make it a program Prettier can parse, and
// the name a constructor borrows while it is in there: `new Name()` is how a
// reader calls one, and not something a class can declare.
const OPEN = 'declare abstract class Members {';
const NEW = /^new (?=[\w$]+[<(])/;
const NEW_NAME = '__new__';

const options = /** @type {const} */ ({
  parser: 'typescript',
  printWidth: 80,
  singleQuote: true,
});

/**
 * Formats one signature: a declaration as it stands, and a member of a class
 * or an interface from inside a class made for the purpose.
 * @param {string} signature The signature as TypeDoc wrote it.
 * @returns {Promise<string>} The signature laid out to fit, or as it was, less
 *   any trailing spaces, when it is neither.
 */
export async function layOutSignature(signature) {
  try {
    return (await format(signature, options)).trimEnd();
  } catch {
    // Not a declaration on its own. A member is not, so that is tried next.
  }

  try {
    const member = signature.replace(NEW, NEW_NAME);
    const lines = (
      await format(`${OPEN}\n${member}\n}`, {
        ...options,
        // The class indents what is in it, and that is taken off again.
        printWidth: options.printWidth + 2,
      })
    )
      .trimEnd()
      .split('\n')
      .slice(1, -1)
      .map((line) => line.replace(/^ {2}/, ''));

    return lines.join('\n').replace(NEW_NAME, 'new ');
  } catch {
    return signature
      .split('\n')
      .map((line) => line.trimEnd())
      .join('\n');
  }
}

/**
 * Formats every signature of one page.
 * @param {string} markdown A generated page.
 * @returns {Promise<string>} The page, with nothing but its signatures
 *   changed.
 */
export async function layOutSignatures(markdown) {
  let out = '';
  let end = 0;

  for (const match of markdown.matchAll(SIGNATURE)) {
    const laidOut = await layOutSignature(match[1] ?? '');
    out += `${markdown.slice(end, match.index)}\`\`\`ts\n${laidOut}\n\`\`\``;
    end = match.index + match[0].length;
  }

  return out + markdown.slice(end);
}
