'use client';
import type { Citation } from '@/types';

function inline(text: string, citations: Citation[], onSource: (c: Citation) => void) {
  return text.split(/(\[\d+\]|\*\*[^*]+\*\*)/g).map((part, i) => {
    const match = /^\[(\d+)\]$/.exec(part);
    const citation = match && citations.find(c => c.n === Number(match[1]));
    if (citation) return <button key={i} className="citation-pill" onClick={() => onSource(citation)} aria-label={'Open source ' + citation.n}>[{citation.n}]</button>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <span key={i}>{part}</span>;
  });
}
export default function RichText({ text, citations = [], onSource }: {
  text: string; citations?: Citation[]; onSource: (c: Citation) => void;
}) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trim().startsWith('\x60\x60\x60')) {
      const code: string[] = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith('\x60\x60\x60')) code.push(lines[i++]);
      i++; blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>); continue;
    }
    if (/^#{1,4}\s/.test(line)) {
      blocks.push(<h3 key={i}>{inline(line.replace(/^#{1,4}\s+/, ''), citations, onSource)}</h3>); i++; continue;
    }
    if (/^\s*(?:[-*]|\d+\.)\s+/.test(line)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^\s*(?:[-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(<li key={i}>{inline(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, ''), citations, onSource)}</li>); i++;
      }
      blocks.push(<ul key={'list-' + i}>{items}</ul>); continue;
    }
    if (line.includes('|') && i + 1 < lines.length && /^[\s|:-]+$/.test(lines[i + 1])) {
      const cells = (v: string) => v.trim().replace(/^\||\|$/g, '').split('|').map(s => s.trim());
      const header = cells(line); i += 2; const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|')) rows.push(cells(lines[i++]));
      blocks.push(<div className="table-wrap" key={'table-' + i}><table><thead><tr>{header.map((c, n) => <th key={n}>{inline(c, citations, onSource)}</th>)}</tr></thead>
        <tbody>{rows.map((r, n) => <tr key={n}>{r.map((c, j) => <td key={j}>{inline(c, citations, onSource)}</td>)}</tr>)}</tbody></table></div>); continue;
    }
    const para: string[] = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(?:#{1,4}\s|\s*(?:[-*]|\d+\.)\s+|\x60\x60\x60)/.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={'p-' + i}>{inline(para.join('\n'), citations, onSource)}</p>);
  }
  return <div className="rich-text">{blocks}</div>;
}
