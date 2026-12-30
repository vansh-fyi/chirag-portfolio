import type { ContentNode } from './types';
export function plainText(node: ContentNode): string {
  if (node.type === 'text') return node.text || '';
  if (node.type === 'scriptCue')
    return ['cueType', 'speaker', 'dialogue', 'visual', 'note']
      .map((k) => String(node.attrs?.[k] || ''))
      .join(' ');
  if (node.type === 'note') return String(node.attrs?.text || '');
  return (node.content || [])
    .map(plainText)
    .join(
      node.type === 'paragraph' || node.type === 'heading' || node.type === 'codeBlock' ? '' : ' ',
    );
}
export function wordCount(node: ContentNode | string): number {
  const text = typeof node === 'string' ? node : plainText(node);
  return text.trim().split(/\s+/u).filter(Boolean).length;
}
export function readingTime(node: ContentNode | string): number {
  return Math.max(1, Math.ceil(wordCount(node) / 200));
}
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
const PLACEHOLDER_SLUG = /^piece-[a-z0-9]{6}$/;
/** A usable web address for any title, including ones with no Latin letters. */
export function slugForTitle(title: string): string {
  return (
    slugify(title).slice(0, 170).replace(/-$/, '') || `piece-${crypto.randomUUID().slice(0, 6)}`
  );
}
/** True while the address was generated from the title, so it may keep following the title. */
export function isAutomaticSlug(slug: string, title: string): boolean {
  const base = slugify(title).slice(0, 170).replace(/-$/, '');
  return (
    !slug ||
    PLACEHOLDER_SLUG.test(slug) ||
    slug === base ||
    (Boolean(base) &&
      slug.startsWith(`${base}-`) &&
      /^[a-z0-9]{4}$/.test(slug.slice(base.length + 1)))
  );
}
