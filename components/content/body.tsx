import { Fragment, type ReactNode } from 'react';
import { MediaImage } from '@/components/ui/media-image';
import { isSafeContentUrl } from '@/lib/content/urls';
import type { ContentDocument, ContentNode } from '@/lib/content/types';
import { writingTableClass } from '@/design-system/writing-table';
export const articleBodyClass =
  'text-base leading-relaxed sm:text-lg [&_p]:mb-6 [&_h1]:mt-10 [&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-xl [&_h3]:font-bold [&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:text-lg [&_h4]:font-bold [&_h5]:mt-4 [&_h5]:font-bold [&_h6]:mt-3 [&_h6]:font-bold [&_ul]:mb-6 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:mb-6 [&_ol]:ml-6 [&_ol]:list-decimal [&_a]:underline [&_a]:underline-offset-4 [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-focus [&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:whitespace-pre-wrap [&_pre]:break-words [&_pre]:font-mono [&_pre]:text-sm';
const value = (n: ContentNode, key: string) => String(n.attrs?.[key] ?? '');
export function ScriptCue({
  cueType,
  speaker,
  dialogue,
  visual,
  note,
}: {
  cueType: string;
  speaker: string;
  dialogue: string;
  visual?: string;
  note?: string;
}) {
  return (
    <aside className="my-7 border-l-4 border-ink bg-line/20 p-4 font-mono text-sm leading-relaxed sm:p-5">
      <div>[SCRIPT CUE · {cueType}]</div>
      <div className="whitespace-pre-wrap wrap-anywhere">
        <strong>
          {speaker}
          {speaker ? ': ' : ''}
        </strong>
        {dialogue}
      </div>
      {visual && (
        <div className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm text-secondary">
          {visual}
        </div>
      )}
      {note && (
        <div className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm italic text-muted">
          {note}
        </div>
      )}
    </aside>
  );
}
export function PullQuote({ children }: { children: ReactNode }) {
  return (
    <blockquote className="my-8 border-l-2 border-ink pl-5 text-lg italic leading-relaxed sm:text-xl">
      {children}
    </blockquote>
  );
}
export function Callout({ children }: { children: ReactNode }) {
  return (
    <aside className="my-6 rounded-lg border border-line-strong/40 bg-line/30 p-4 text-base leading-relaxed">
      {children}
    </aside>
  );
}
export function ContentDivider() {
  return <hr className="my-10 border-line-strong/40" />;
}
export function ImageCaption({ children }: { children: ReactNode }) {
  return (
    <figcaption className="mt-2 text-center text-sm italic text-secondary opacity-80">
      {children}
    </figcaption>
  );
}
function safeLink(url: string) {
  return isSafeContentUrl(url) ? url : undefined;
}
export function ArticleBody({ document }: { document: ContentDocument }) {
  const notes: ContentNode[] = [];
  const collect = (n: ContentNode) => {
    if (['note', 'footnote', 'endnote'].includes(n.type)) notes.push(n);
    n.content?.forEach(collect);
  };
  collect(document);
  const render = (n: ContentNode, index: number): ReactNode => {
    const children = n.content?.map(render);
    let text: ReactNode = n.text || '';
    if (n.type === 'text') {
      for (const [i, m] of (n.marks || []).entries()) {
        if (m.type === 'bold') text = <strong key={i}>{text}</strong>;
        else if (m.type === 'italic') text = <em key={i}>{text}</em>;
        else if (m.type === 'underline') text = <u key={i}>{text}</u>;
        else if (m.type === 'strike') text = <s key={i}>{text}</s>;
        else if (m.type === 'code')
          text = (
            <code key={i} className="font-mono text-sm">
              {text}
            </code>
          );
        else if (m.type === 'link')
          text = (
            <a key={i} href={safeLink(String(m.attrs?.href || ''))} rel="noopener noreferrer">
              {text}
            </a>
          );
      }
      return <Fragment key={index}>{text}</Fragment>;
    }
    switch (n.type) {
      case 'doc':
        return <Fragment key={index}>{children}</Fragment>;
      case 'paragraph':
        return <p key={index}>{children}</p>;
      case 'heading': {
        const level = Number(n.attrs?.level);
        const Tag = ([2, 3, 4, 5, 6].includes(level) ? `h${level}` : 'h2') as 'h2';
        return <Tag key={index}>{children}</Tag>;
      }
      case 'bulletList':
        return <ul key={index}>{children}</ul>;
      case 'orderedList':
        return (
          <ol key={index} start={Number(n.attrs?.start) || 1}>
            {children}
          </ol>
        );
      case 'listItem':
        return <li key={index}>{children}</li>;
      case 'hardBreak':
        return <br key={index} />;
      case 'horizontalRule':
        return <ContentDivider key={index} />;
      case 'blockquote':
        return <PullQuote key={index}>{children}</PullQuote>;
      case 'callout':
        return <Callout key={index}>{children}</Callout>;
      case 'codeBlock':
        return (
          <pre key={index}>
            <code>{children}</code>
          </pre>
        );
      case 'table':
        return (
          <table key={index} className={`my-8 ${writingTableClass}`}>
            <tbody>{children}</tbody>
          </table>
        );
      case 'tableRow':
        return <tr key={index}>{children}</tr>;
      case 'tableHeader':
      case 'tableCell': {
        const Cell = n.type === 'tableHeader' ? 'th' : 'td';
        return (
          <Cell
            key={index}
            colSpan={Number(n.attrs?.colspan) || 1}
            rowSpan={Number(n.attrs?.rowspan) || 1}
            className={
              n.attrs?.align === 'center'
                ? 'text-center'
                : n.attrs?.align === 'right'
                  ? 'text-right'
                  : 'text-left'
            }
          >
            {children}
          </Cell>
        );
      }
      case 'scriptCue':
        return (
          <ScriptCue
            key={index}
            cueType={value(n, 'cueType')}
            speaker={value(n, 'speaker')}
            dialogue={value(n, 'dialogue')}
            visual={value(n, 'visual')}
            note={value(n, 'note')}
          />
        );
      case 'image': {
        const id = value(n, 'mediaId');
        if (!/^[a-f0-9-]{36}$/i.test(id)) return null;
        return (
          <figure key={index} className="my-8">
            <MediaImage
              mediaId={id}
              alt={value(n, 'alt')}
              width={Number(n.attrs?.width) || 1376}
              height={Number(n.attrs?.height) || 768}
              sizes="(max-width:768px) 90vw, 720px"
              className="h-auto max-h-96 w-full object-contain"
            />
            {value(n, 'caption') && <ImageCaption>{value(n, 'caption')}</ImageCaption>}
          </figure>
        );
      }
      case 'note':
      case 'footnote':
      case 'endnote': {
        const idx = notes.indexOf(n) + 1,
          id = value(n, 'id');
        return (
          <sup key={index} id={`ref-${id}`}>
            <a href={`#note-${id}`} aria-label={`Note ${idx}`}>
              [{idx}]
            </a>
          </sup>
        );
      }
      default:
        return null;
    }
  };
  return (
    <div className={articleBodyClass}>
      {render(document, 0)}
      {notes.length > 0 && (
        <section aria-label="Notes" className="mt-12 border-t border-line/50 pt-6">
          <h2 className="text-lg font-bold">Notes</h2>
          <ol>
            {notes.map((n, i) => (
              <li id={`note-${value(n, 'id')}`} key={value(n, 'id')} className="text-sm">
                {value(n, 'text')}{' '}
                <a href={`#ref-${value(n, 'id')}`} aria-label={`Back to note ${i + 1} reference`}>
                  ↩
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
