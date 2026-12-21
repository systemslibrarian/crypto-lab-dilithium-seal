import { readFileSync, writeFileSync } from 'node:fs';
import { FURTHER_READING_SOURCE_IDS, source } from '../src/data/sources.ts';

const items = FURTHER_READING_SOURCE_IDS.map((id) => {
  const item = source(id);
  const bibliography = item.bibliography;
  if (!bibliography) throw new Error(`Missing bibliography: ${id}`);
  return `- **${bibliography.exhibits.join(', ')}.** ${bibliography.authors.join(', ')}. *${item.title}*. ${item.publisher}, ${item.published.slice(0, 4)}. [doi:${bibliography.doi}](https://doi.org/${bibliography.doi}). Catalog ${bibliography.catalogId}; DOI checked ${bibliography.checkedUtc}.`;
}).join('\n');
const file = new URL('../README.md', import.meta.url);
const before = readFileSync(file, 'utf8');
const start = '<!-- BEGIN GENERATED FURTHER READING -->';
const end = '<!-- END GENERATED FURTHER READING -->';
if (!before.includes(start) || !before.includes(end)) throw new Error('Missing reading markers');
const after = before.slice(0, before.indexOf(start)) + `${start}\n\n${items}\n\n${end}` + before.slice(before.indexOf(end) + end.length);
if (process.argv[2] === 'write') writeFileSync(file, after);
else if (before !== after) throw new Error('Reading list is stale; run npm run reading:write');
console.log('README reading list matches the source registry.');
