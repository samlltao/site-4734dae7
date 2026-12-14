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
        <section className="copy-section" id="getting-started">
          <h2>从选图到打印，三步核对</h2>
          <ol>
            <li>选择图片并生成网格，先确认主体轮廓和拼板可用针位是否合适。</li>
            <li>对照手头的 MARD 或其他色卡，按色号核实材料清单中的各色数量。</li>
            <li>下载校准页和基础分板图试印后，分别测量横向与纵向尺寸，再开始拼制。</li>
          </ol>
        </section>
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
