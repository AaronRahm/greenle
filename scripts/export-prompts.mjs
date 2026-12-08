import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const promptDirectory = path.join(root, 'prompts');
const files = (await readdir(promptDirectory))
  .filter(name => /^\d{3}-.+\.txt$/.test(name)).sort();
const earlierMessages = JSON.parse(await readFile(
  path.join(promptDirectory, 'earlier-session-messages.json'), 'utf8'
));
const sections = [Buffer.from(
  'GREENLE — VERBATIM USER PROMPT RECORD\n\n' +
  'Numbered source files are reproduced without rewriting their text.\n' +
  'Four earlier operational/continuation messages were recovered from the\n' +
  'visible conversation and inserted at their original chronological positions.\n' +
  'Setup confirmations are preserved as received. Headers and separators are\n' +
  'archive metadata. This record does not imply that each message earned a\n' +
  'revision cycle; only verified post-baseline commits and pushes do that.\n'
)];
let messageCount = 0;
for (const file of files) {
  sections.push(Buffer.from(`\n\n===== prompts/${file} =====\n\n`));
  sections.push(await readFile(path.join(promptDirectory, file)));
  messageCount++;
  for (const message of earlierMessages.filter(item => item.afterNumber === Number(file.slice(0, 3)))) {
    sections.push(Buffer.from('\n\n===== Earlier session message (not a revision cycle) =====\n\n'));
    sections.push(Buffer.from(message.text));
    messageCount++;
  }
}
sections.push(Buffer.from('\n\n===== END OF PROMPT RECORD =====\n'));
await writeFile(path.join(root, 'PROMPT-RECORD.txt'), Buffer.concat(sections));
console.log(`Exported ${messageCount} messages from ${files.length} numbered prompt files and ${earlierMessages.length} earlier session messages.`);
