import { uiStringsFor } from '../../lib/ui-strings';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { Questions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const plans = content.sections.find(section => section.id === 'plans');
  const freeCta = content.ctas.find(cta => cta.href === '/' && cta.action !== 'checkout');

  return <>
    <SiteHeader config={config} currentPath={route.path} hideToolAction />
    <main className="site-container inner-page pricing-page" id="main">
      <header className="pricing-head">
        <h1>{content.h1}</h1>
        <p className="lead"><Text value={content.heroText} /></p>
      </header>
      {plans && <section className="copy-section" id={plans.id}>
        <h2>{plans.title}</h2>
        <p><Text value={plans.body} /></p>
        <div className="price-grid">
          {plans.items?.map((plan, index) => <article className="price-option" key={plan.title}>
            {plan.status && <span className="availability">{plan.status}</span>}
            <h3>{plan.title}</h3>
            {plan.price && <p className="price-amount">{plan.price}{plan.priceLabel && <span>{plan.priceLabel}</span>}</p>}
            <ul><li><Text value={plan.body} /></li></ul>
            {index === 0 && freeCta && <a className="button primary" href={freeCta.href}>{freeCta.label}</a>}
          </article>)}
        </div>
      </section>}
      <div className="pricing-detail">
        {content.sections.filter(section => section !== plans).map(section => section.id === 'faq' ? <section className="copy-section" id={section.id} key={section.id}>
          <h2>{section.title}</h2>
          <p><Text value={section.body} /></p>
          <Questions faq={content.faq} />
        </section> : <Section key={section.id} section={section} />)}
      </div>
      <a className="text-action" href="/refund/">{ui.refundPolicy}</a>
      <p><a className="text-action" href="/photo-to-perler-bead-pattern/#review-print-and-split">图片转图纸指南：检查分板与打印顺序</a></p>
    </main>
    <SiteFooter config={config} />
  </>;
}
