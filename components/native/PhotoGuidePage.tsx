import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import { Actions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

const patterns = [
  { limit: 8, detail: '苹果外轮廓清楚，高光集中成较大的浅色块。' },
  { limit: 16, detail: '保留相同的整体轮廓，果皮边缘与高光周围多了过渡色。' },
];

function ColorLimitComparison({ usageSummary }: { usageSummary?: string }) {
  return <div className="ss-stack">
    <figure>
      <img src="/examples/red-apple.jpg" alt="红苹果原图：白色背景，果皮上有浅色反光" width={2418} height={2192} loading="lazy" decoding="async" />
      <figcaption>原图：《Red Apple》，Abhijit Tembhekar，<a href="https://commons.wikimedia.org/wiki/File:Red_Apple.jpg">Wikimedia Commons 原图</a>，<a href="https://creativecommons.org/licenses/by/2.0/">署名许可 CC BY 2.0</a>。</figcaption>
    </figure>
    <p>两版均使用完整原图（不裁切）、48 × 44 格和 MARD 221 色卡。</p>
    <div className="ss-grid">
      {patterns.map(({ limit, detail }) => <figure key={limit}>
        <img src={`/images/red-apple-limit-${limit}.png`} alt={`红苹果的 ${limit} 色网格图纸`} width={516} height={534} loading="lazy" decoding="async" />
        <figcaption><strong>最多 {limit} 色 · 图纸实际 {limit} 色</strong><br />{detail}</figcaption>
      </figure>)}
    </div>
    {usageSummary && <p>{usageSummary}</p>}
    <p>两张图纸均为原图的像素化改编示意。色数和用量由生成的网格统计，并非实体试印实测。</p>
  </div>;
}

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
          {content.sections.map(section => section.id === 'compare-color-limits'
            ? <section key={section.id} id={section.id} className="copy-section">
                <h2>{section.title}</h2>
                <Text value={section.body} />
                <ColorLimitComparison usageSummary={section.items?.[1]?.body} />
              </section>
            : <Section key={section.id} section={section} />)}
          <div className="page-actions">
            <a className="button primary" href="/">选择图片开始制作图纸</a>
            <a href="/pricing/">查看打印套件价格</a>
            <a href="/privacy/">了解图片如何处理</a>
          </div>
        </article>
      </div>
    </main>
    <SiteFooter config={config} />
  </>;
}
