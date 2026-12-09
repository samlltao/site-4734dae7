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
            <h3>{plan.title}</h3>
            {index > 0 && <span className="availability">{ui.salesPaused}</span>}
            <p><Text value={plan.body} /></p>
            {index === 0 && freeCta && <a className="button button-primary" href={freeCta.href}>{freeCta.label}</a>}
          </article>)}
        </div>
      </section>}
      <div className="pricing-detail">
        {content.sections.filter(section => section !== plans).map(section => <Section key={section.id} section={section} />)}
        <Questions faq={content.faq} />
      </div>
      <a className="text-action" href="/refund/">{ui.refundPolicy}</a>
    </main>
    <SiteFooter config={config} />
  </>;
}
