import BeadTool from './BeadTool';
import { uiStringsFor } from '../../lib/ui-strings';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { Actions, Figure, Section, Questions, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

export function HomePage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const example = content.sections.find(section => section.id === 'apple-example');
  return <>
    <SiteHeader config={config} currentPath={route.path} />
    <main id="main" className="home-shell">
      <div className="tool-stage" id="workbench" tabIndex={-1}>
        <div className="site-container">
          <div className="home-intro">
            <h1>{content.h1}</h1>
            <p className="lead"><Text value={content.heroText} /></p>
          </div>
          <BeadTool ui={ui} />
        </div>
      </div>
      <div className="site-container home-copy">
        {example && <section className="copy-section" id={example.id}>
          <h2>{example.title}</h2>
          <div className="ss-grid">
            {content.gallery?.map(image => <Figure key={image.src} image={image} />)}
          </div>
          <p><Text value={example.body} /></p>
        </section>}
        {content.sections.filter(section => section !== example && section.id !== 'full-guide').map(section => section.steps ? <section className="copy-section" id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          <p><Text value={section.body} /></p>
          <details>
            <summary>查看细节</summary>
            {section.steps.map(step => <div key={step.title}><h3>{step.title}</h3><p><Text value={step.body} /></p></div>)}
          </details>
        </section> : <Section key={section.id} section={section} />)}
        <section className="copy-section">
          <h2>开工前常见问题</h2>
          <Questions faq={content.faq} />
        </section>
        {content.sections.filter(section => section.id === 'full-guide').map(section => <Section key={section.id} section={section} />)}
        <Actions ctas={content.ctas} />
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}
