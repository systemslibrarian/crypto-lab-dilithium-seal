import { FURTHER_READING_SOURCE_IDS, source } from '../data/sources';

export function renderFurtherReading(container: HTMLElement): void {
  const list = document.createElement('ul');
  list.setAttribute('role', 'list');
  for (const id of FURTHER_READING_SOURCE_IDS) {
    const item = source(id);
    const bibliography = item.bibliography;
    if (!bibliography) throw new Error(`Missing reading bibliography: ${id}`);

    const entry = document.createElement('li');
    entry.setAttribute('role', 'listitem');
    entry.dataset.paperId = bibliography.catalogId;
    const label = document.createElement('strong');
    label.textContent = `${bibliography.exhibits.join(', ')}. `;
    const link = document.createElement('a');
    link.href = `https://doi.org/${bibliography.doi}`;
    link.textContent = `doi:${bibliography.doi}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    entry.append(label, `${bibliography.authors.join(', ')}. ${item.title}. ${item.publisher}, ${item.published.slice(0, 4)}. `, link);
    list.append(entry);
  }
  container.replaceChildren(list);
}
