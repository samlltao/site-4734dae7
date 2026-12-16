import type { ReactNode } from 'react';
import type { PageContent, PageImage, PageSection, PageTable } from '../../lib/content';
export function Text({value}: {value:string}) {
  return value.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g).map((part,i) => {
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link && /^(\/(?!\/)|https?:\/\/|mailto:|#)/.test(link[2])) return <a key={i} href={link[2]}>{link[1]}</a>;
    if(part.startsWith('**') && part.endsWith('**') && part.length>4) return <strong key={i}>{part.slice(2,-2)}</strong>;
    return part;
  });
}
export function Figure({image}:{image:PageImage}) {
  return <figure><img src={image.src} alt={image.alt} loading="lazy" decoding="async"/>{(image.caption || image.credit) && <figcaption>{image.caption} {image.sourceUrl ? <a href={image.sourceUrl}>{image.credit}</a> : image.credit}</figcaption>}</figure>;
}
export function Table({table}:{table:PageTable}) {
  return <div className="table-frame ss-scroll"><table>{table.caption && <caption>{table.caption}</caption>}<thead><tr>{table.columns.map((c,i)=><th key={i} scope="col"><Text value={c}/></th>)}</tr></thead><tbody>{table.rows.map((r,i)=><tr key={i}>{r.cells.map((c,j)=>j===0?<th key={j} scope="row"><Text value={c}/></th>:<td key={j}><Text value={c}/></td>)}</tr>)}</tbody></table>{table.lastCheckedAt && <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt.slice(0,10)}</time>}</div>;
}
export function Section({section, afterBody}:{section:PageSection;afterBody?:ReactNode}) {
  return <section className="copy-section" id={section.id}><h2>{section.title}</h2>{section.body.split(/\n\s*\n/).map((p,i)=>p&&<p key={i}><Text value={p}/></p>)}{afterBody}{section.image&&<Figure image={section.image}/>} {section.steps&&<ol>{section.steps.map(s=><li key={s.title}><h3>{s.title}</h3><p><Text value={s.body}/></p>{s.image&&<Figure image={s.image}/>}</li>)}</ol>}{section.items?.map(s=>{const points=s.body.split(/\n+/).filter(Boolean);return <div key={s.title}><h3>{s.title}</h3>{points.length>1?<ul>{points.map((point,i)=><li key={i}><Text value={point}/></li>)}</ul>:<p><Text value={s.body}/></p>}</div>})}{section.table&&<Table table={section.table}/>}</section>;
}
export function Questions({faq}:{faq?:PageContent['faq']}) {
  return faq?.length ? <div className="questions">{faq.map(({question,answer})=><details key={question}><summary>{question}</summary><p><Text value={answer}/></p></details>)}</div> : null;
}
export function Actions({ctas}:{ctas:PageContent['ctas']}) { return <div className="page-actions">{ctas.map(c=><a key={c.href} className={c.primary?'button primary':undefined} href={c.href}>{c.label}</a>)}</div>; }
