import BeadTool from './BeadTool';
import { uiStringsFor } from '../../lib/ui-strings';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { Figure, Section, Questions, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

export function HomePage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main" className="home-shell">
      <div className="tool-stage">
        <div className="site-container">
          <div className="home-intro">
            <h1>{content.h1}</h1>
            <p className="lead"><Text value={content.heroText} /></p>
          </div>
          <BeadTool ui={ui} />
        </div>
      </div>
      <div className="site-container home-copy">
        <p><a className="text-action" href="/photo-to-perler-bead-pattern/">图片转图纸指南：从选图到备料和试印</a></p>
        <div className="home-notes">
          {content.hero && <Figure image={content.hero} />}
          <div>{content.sections.map(section => <Section key={section.id} section={section} />)}</div>
        </div>
        <Questions faq={content.faq} />
        <div className="page-actions">
          {content.ctas.map(cta => <a key={cta.href} href={cta.href}>{cta.label}</a>)}
        </div>
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}
