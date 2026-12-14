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
            <Figure image={{src:'/images/crop-margins.png',alt:'修整图片边缘与裁切范围'}} />
            <Figure image={{src:'/images/bead-groups.png',alt:'按颜色分组的拼豆图案'}} />
            <Figure image={{src:'/images/cross-axis.png',alt:'横纵轴校准示意'}} />
            <Figure image={{src:'/images/board-registration.png',alt:'拼豆板定位与拼接示意'}} />
          </div>
          <p><Text value={example.body} /></p>
        </section>}
        {content.sections
          .filter(section => section !== example)
          .map(section => <Section key={section.id} section={section} />)}
        <section className="copy-section">
          <h2>开工前常见问题</h2>
          <Questions faq={content.faq} />
        </section>
        <Actions ctas={content.ctas} />
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}
