import { describe, it, expect } from 'vitest';
import { contentSchema, savePostSchema } from '@/lib/validation/content';
describe('content structure at the save boundary', () => {
  it.each([
    { type: 'doc', content: [{ type: 'doc', content: [] }] },
    { type: 'doc', content: [{ type: 'text', text: 'Unwrapped' }] },
    {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'heading', attrs: { level: 2 } }] }],
    },
    { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text' }] }] },
    { type: 'doc', content: [{ type: 'heading', attrs: { level: 7 } }] },
    { type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'paragraph' }] }] },
    { type: 'doc', content: [{ type: 'footnoteReference' }] },
  ])('rejects malformed Tiptap structure %j', (document) =>
    expect(contentSchema.safeParse(document).success).toBe(false),
  );
  it('allows an empty page, nested lists, scripts and archival code blocks', () => {
    expect(
      contentSchema.safeParse({
        type: 'doc',
        content: [
          { type: 'paragraph' },
          {
            type: 'bulletList',
            content: [
              {
                type: 'listItem',
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Words' }] }],
              },
            ],
          },
          { type: 'scriptCue', attrs: { speaker: 'HOST', dialogue: 'A line.' } },
          { type: 'codeBlock', content: [{ type: 'text', text: '  Verbatim source\n' }] },
        ],
      }).success,
    ).toBe(true);
  });
  it.each(['work', 'blog'])(
    'accepts primary category %s independently from subtype',
    (category) => {
      const post = savePostSchema.parse({
        category,
        slug: 'a-piece',
        title: 'A piece',
        subtype: 'Script',
        body: { type: 'doc', content: [] },
      });
      expect(post.category).toBe(category);
      expect(post.subtype).toBe('Script');
      expect(post.status).toBe('draft');
    },
  );
  it('rejects an invented primary category', () =>
    expect(
      savePostSchema.safeParse({
        category: 'script',
        slug: 'a-piece',
        title: 'A piece',
        body: { type: 'doc', content: [] },
      }).success,
    ).toBe(false));
});
