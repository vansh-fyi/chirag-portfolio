/**
 * Tidies HTML from Google Docs, Word and web pages before the editor reads it. The editor's
 * schema drops everything it does not know; this handles what it would misread.
 */
export function cleanHtml(html: string): { html: string; droppedImages: number } {
  // Copied from this editor: already in the right shape.
  if (html.includes('data-pm-slice')) return { html, droppedImages: 0 };
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Google Docs wraps the whole clipboard in a <b> that is not bold.
  doc
    .querySelectorAll('b[id^="docs-internal-guid"]')
    .forEach((b) => b.replaceWith(...b.childNodes));
  doc.querySelectorAll('style,script,meta,title').forEach((node) => node.remove());
  let droppedImages = 0;
  doc.querySelectorAll('img:not([mediaid])').forEach((img) => {
    droppedImages++;
    img.remove();
  });
  return { html: doc.body.innerHTML, droppedImages };
}

/** Word footnotes and endnotes arrive as links to a list at the end. Make them real notes. */
export function convertWordNotes(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const used = new Set<Element>();
  doc
    .querySelectorAll<HTMLAnchorElement>('a[href*="footnote-"],a[href*="endnote-"]')
    .forEach((a) => {
      const id = a.getAttribute('href')!.slice(1);
      if (id.includes('note-ref-')) return;
      const item = doc.getElementById(id);
      if (!item) return;
      item.querySelectorAll('a[href*="note-ref-"]').forEach((back) => back.remove());
      const note = doc.createElement('span');
      note.setAttribute('data-note', '');
      note.setAttribute('kind', id.includes('endnote-') ? 'endnote' : 'footnote');
      note.setAttribute('text', (item.textContent || '').trim());
      (a.closest('sup') || a).replaceWith(note);
      used.add(item);
    });
  used.forEach((item) => {
    const list = item.parentElement;
    item.remove();
    if (list && !list.children.length) list.remove();
  });
  return doc.body.innerHTML;
}
