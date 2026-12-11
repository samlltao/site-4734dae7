import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import { Actions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

export default function PhotoGuidePage({ route, content, config }: NativeRouteProps) {
  return <>
    <SiteHeader config={config} currentPath={route.path} hideToolAction />
    <main className="site-container inner-page" id="main">
      <header className="reading-head">
        <h1>{content.h1}</h1>
        <p className="lead"><Text value={content.heroText} /></p>
        <Actions ctas={content.ctas} />
      </header>
      <div className="policy-grid">
        <nav className="policy-index" aria-label="指南目录">
          <ul>{content.sections.map(section => <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>)}</ul>
        </nav>
        <article className="policy-sections">
          {content.sections.map(section => <Section key={section.id} section={section} />)}
          <div className="page-actions">
            <a href="/pricing/">查看打印套件价格</a>
            <a href="/privacy/">了解图片如何处理</a>
          </div>
        </article>
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}
