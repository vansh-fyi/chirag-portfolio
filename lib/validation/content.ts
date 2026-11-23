import { z } from 'zod';
import { isSafeContentUrl } from '@/lib/content/urls';
import type { ContentNode } from '@/lib/content/types';
const safeUrl = z.string().max(2048).refine(isSafeContentUrl, 'Unsafe link');
const attrs = z.record(
  z.string(),
  z.union([z.string().max(10000), z.number().finite(), z.boolean(), z.null()]),
);
const cellTypes = ['tableCell', 'tableHeader'];
const columnWidths = z.array(z.number().int().min(0).max(10000)).max(100);
const cellAttrs = z
  .object({
    colspan: z.number().int().min(1).max(100).optional(),
    rowspan: z.number().int().min(1).max(100).optional(),
    colwidth: columnWidths.nullable().optional(),
    align: z.enum(['left', 'center', 'right']).nullable().optional(),
  })
  .strict();
const node: z.ZodType<ContentNode> = z.lazy(() =>
  z
    .object({
      type: z.enum([
        'doc',
        'text',
        'paragraph',
        'heading',
        'bulletList',
        'orderedList',
        'listItem',
        'blockquote',
        'hardBreak',
        'horizontalRule',
        'image',
        'callout',
        'scriptCue',
        'note',
        'footnote',
        'endnote',
        'codeBlock',
        'table',
        'tableRow',
        'tableHeader',
        'tableCell',
      ]),
      text: z.string().max(200000).optional(),
      attrs: z.record(z.string(), z.union([attrs.valueType, columnWidths])).optional(),
      marks: z
        .array(
          z
            .object({
              type: z.enum(['bold', 'italic', 'underline', 'strike', 'code', 'link']),
              attrs: attrs.optional(),
            })
            .strict()
            .superRefine((m, ctx) => {
              if (m.type === 'link' && !safeUrl.safeParse(m.attrs?.href).success)
                ctx.addIssue({ code: 'custom', message: 'Unsafe link' });
            }),
        )
        .max(10)
        .optional(),
      content: z.array(node).max(5000).optional(),
    })
    .strict()
    .superRefine((n, ctx) => {
      const inline = new Set(['text', 'hardBreak', 'note', 'footnote', 'endnote']);
      const blocks = new Set([
        'paragraph',
        'heading',
        'bulletList',
        'orderedList',
        'blockquote',
        'horizontalRule',
        'image',
        'callout',
        'scriptCue',
        'codeBlock',
        'table',
      ]);
      const children = n.content || [];
      const allowed =
        n.type === 'doc' ||
        n.type === 'blockquote' ||
        n.type === 'callout' ||
        n.type === 'listItem' ||
        cellTypes.includes(n.type)
          ? blocks
          : n.type === 'paragraph' || n.type === 'heading'
            ? inline
            : n.type === 'bulletList' || n.type === 'orderedList'
              ? new Set(['listItem'])
              : n.type === 'table'
                ? new Set(['tableRow'])
                : n.type === 'tableRow'
                  ? new Set(cellTypes)
                  : n.type === 'codeBlock'
                    ? new Set(['text'])
                    : new Set<string>();
      if (children.some((child) => !allowed.has(child.type)))
        ctx.addIssue({ code: 'custom', message: `Invalid children in ${n.type}` });
      if (!cellTypes.includes(n.type) && !attrs.optional().safeParse(n.attrs).success)
        ctx.addIssue({ code: 'custom', message: 'Invalid node attributes' });
      if (
        cellTypes.includes(n.type) &&
        (!children.length || !cellAttrs.optional().safeParse(n.attrs).success)
      )
        ctx.addIssue({ code: 'custom', message: 'Invalid table cell' });
      if ((n.type === 'table' || n.type === 'tableRow') && !children.length)
        ctx.addIssue({ code: 'custom', message: 'Table rows and tables require content' });
      if (n.type === 'text' && typeof n.text !== 'string')
        ctx.addIssue({ code: 'custom', message: 'Text nodes require text' });
      if (n.type === 'heading' && ![1, 2, 3, 4, 5, 6].includes(Number(n.attrs?.level)))
        ctx.addIssue({ code: 'custom', message: 'Heading level must be between 1 and 6' });
      if (
        n.type === 'note' &&
        !z
          .object({
            id: z.string().min(1).max(200),
            kind: z.enum(['footnote', 'endnote']),
            text: z.string().max(10000),
          })
          .strict()
          .safeParse(n.attrs).success
      )
        ctx.addIssue({ code: 'custom', message: 'Invalid note' });
      if (n.type === 'image' && !z.uuid().safeParse(n.attrs?.mediaId).success)
        ctx.addIssue({
          code: 'custom',
          message: 'Images require a mediaId from the media library.',
        });
    }),
);
// Bound the raw value iteratively before Zod's recursive node parser runs.
const boundedDocument = z.unknown().superRefine((value, ctx) => {
  const stack: { value: unknown; depth: number }[] = [{ value, depth: 0 }];
  let count = 0;
  let budget = 0;
  const notes = new Set<string>();
  while (stack.length) {
    const item = stack.pop()!;
    const v = item.value;
    if (++count > 100000 || item.depth > 40) {
      ctx.addIssue({ code: 'custom', message: 'Document too complex' });
      return;
    }
    if (typeof v === 'string') {
      budget += v.length;
      if (budget > 2000000) {
        ctx.addIssue({ code: 'custom', message: 'Document too large' });
        return;
      }
    }
    if (v && typeof v === 'object') {
      if (
        !Array.isArray(v) &&
        'type' in v &&
        v.type === 'note' &&
        'attrs' in v &&
        v.attrs &&
        typeof v.attrs === 'object' &&
        'id' in v.attrs &&
        typeof v.attrs.id === 'string'
      ) {
        if (notes.has(v.attrs.id)) {
          ctx.addIssue({ code: 'custom', message: 'Note IDs must be unique' });
          return;
        }
        notes.add(v.attrs.id);
      }
      const entries = Array.isArray(v) ? v : Object.values(v);
      if (entries.length > 10000) {
        ctx.addIssue({ code: 'custom', message: 'Document too complex' });
        return;
      }
      for (const child of entries) stack.push({ value: child, depth: item.depth + 1 });
    }
  }
});
export const contentSchema = boundedDocument.pipe(
  node.refine((n) => n.type === 'doc' && Array.isArray(n.content), 'Expected a document'),
);
export const slugSchema = z
  .string()
  .min(1)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const savePostSchema = z
  .object({
    id: z.uuid().optional(),
    expected_updated_at: z.iso.datetime({ offset: true }).optional(),
    category: z.enum(['work', 'blog']),
    subtype: z.string().max(100).default(''),
    status: z.enum(['draft', 'published', 'archived']).default('draft'),
    slug: slugSchema,
    title: z.string().trim().min(1).max(300),
    dek: z.string().max(2000).default(''),
    excerpt: z.string().max(2000).default(''),
    body: contentSchema,
    cover_media_id: z.uuid().nullable().default(null),
    cover_caption: z.string().max(2000).default(''),
    published_at: z.iso.datetime({ offset: true }).nullable().default(null),
    seo_title: z.string().max(300).default(''),
    seo_description: z.string().max(500).default(''),
    featured: z.boolean().default(false),
    sort_order: z.number().int().min(-100000).max(100000).default(0),
    tag_ids: z.array(z.uuid()).max(50).default([]),
  })
  .strict()
  .refine(
    (v) => !v.id || Boolean(v.expected_updated_at),
    'Reload this document before saving: its version is missing.',
  );
export const mediaMetadataSchema = z
  .object({ id: z.uuid(), alt: z.string().max(2000), caption: z.string().max(2000) })
  .strict();
export const tagSchema = z
  .object({ id: z.uuid().optional(), name: z.string().trim().min(1).max(80), slug: slugSchema })
  .strict();
export { slugify } from '@/lib/content/metrics';
