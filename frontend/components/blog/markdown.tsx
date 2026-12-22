import React from 'react';

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderInline(text: string): React.ReactNode[] {
  // escape first, then apply a tiny safe subset
  const escaped = escapeHtml(text);
  // links [text](https://...)
  const parts: React.ReactNode[] = [];
  let rest = escaped;
  let key = 0;
  const linkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(rest)) !== null) {
    if (m.index > last) parts.push(...renderEmphasis(rest.slice(last, m.index), key++));
    parts.push(
      <a key={`l-${key++}`} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline underline-offset-2 hover:text-blue-800">
        {m[1]}
      </a>
    );
    last = m.index + m[0].length;
  }
  if (last < rest.length) parts.push(...renderEmphasis(rest.slice(last), key++));
  return parts.length ? parts : [''];
}

function renderEmphasis(text: string, keyBase: number): React.ReactNode[] {
  // bold **text** and italic *text* and inline code `code`
  const out: React.ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(<span key={`t-${keyBase}-${k++}`} dangerouslySetInnerHTML={undefined}>{decodeBasic(text.slice(last, m.index))}</span>);
    const token = m[0];
    if (token.startsWith('`')) {
      out.push(<code key={`c-${keyBase}-${k++}`} className="px-1.5 py-0.5 bg-gray-100 rounded text-[0.9em]">{decodeBasic(token.slice(1, -1))}</code>);
    } else if (token.startsWith('**')) {
      out.push(<strong key={`b-${keyBase}-${k++}`}>{decodeBasic(token.slice(2, -2))}</strong>);
    } else {
      out.push(<em key={`i-${keyBase}-${k++}`}>{decodeBasic(token.slice(1, -1))}</em>);
    }
    last = m.index + token.length;
  }
  if (last < text.length) out.push(<span key={`t-${keyBase}-${k++}`}>{decodeBasic(text.slice(last))}</span>);
  return out.length ? out : [decodeBasic(text)];
}

function decodeBasic(s: string) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
}

export function MarkdownPreview({ content }: { content: string }) {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    // image ![alt](https://...) (https only)
    const img = line.trim().match(/^!\[([^\]]+)\]\((https:\/\/[^\s)]+)\)\s*$/);
    if (img) {
      const alt = decodeBasic(escapeHtml(img[1]));
      const src = img[2];
      blocks.push(
        <figure key={key++} className="my-6">
          <img src={src} alt={alt} loading="lazy" decoding="async" className="w-full max-w-3xl rounded-lg border border-gray-200" />
          <figcaption className="mt-2 text-sm text-gray-500">{alt}</figcaption>
        </figure>
      );
      i++; continue;
    }

    // code fence
    if (line.trim().startsWith('```')) {
      i++;
      const code: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) { code.push(lines[i]); i++; }
      if (i < lines.length) i++;
      blocks.push(<pre key={key++} className="my-4 overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm text-gray-100"><code>{code.join('\n')}</code></pre>);
      continue;
    }

    // heading
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const children = renderInline(h[2]);
      if (level === 1) blocks.push(<h1 key={key++} className="mt-8 mb-4 text-3xl font-bold text-charcoal">{children}</h1>);
      else if (level === 2) blocks.push(<h2 key={key++} className="mt-8 mb-3 text-2xl font-bold text-charcoal">{children}</h2>);
      else blocks.push(<h3 key={key++} className="mt-6 mb-2 text-xl font-semibold text-charcoal">{children}</h3>);
      i++; continue;
    }

    // blockquote
    if (line.startsWith('> ')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) { quote.push(lines[i].slice(2)); i++; }
      blocks.push(<blockquote key={key++} className="my-4 border-l-4 border-blue-200 pl-4 text-gray-600 italic">{renderInline(quote.join(' '))}</blockquote>);
      continue;
    }

    // unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s+/, '')); i++; }
      blocks.push(<ul key={key++} className="my-4 list-disc pl-6 space-y-2 text-gray-700">{items.map((it, idx) => <li key={idx}>{renderInline(it)}</li>)}</ul>);
      continue;
    }

    // ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s+/, '')); i++; }
      blocks.push(<ol key={key++} className="my-4 list-decimal pl-6 space-y-2 text-gray-700">{items.map((it, idx) => <li key={idx}>{renderInline(it)}</li>)}</ol>);
      continue;
    }

    // paragraph
    const para: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !lines[i].startsWith('#') && !lines[i].startsWith('```') && !lines[i].startsWith('> ') && !/^[-*]\s+/.test(lines[i]) && !/^\d+\.\s+/.test(lines[i])) {
      para.push(lines[i]); i++;
    }
    blocks.push(<p key={key++} className="my-4 leading-relaxed text-gray-700">{renderInline(para.join(' '))}</p>);
  }

  if (blocks.length === 0) return <p className="text-gray-400 italic">Nothing to preview yet.</p>;
  return <div className="prose-like">{blocks}</div>;
}
