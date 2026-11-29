import { uiStringsFor } from '../../lib/ui-strings';
import { SiteHeader, SiteFooter } from '../site/SiteChrome';
import { Questions, Section } from './PageParts';
import type { NativeRouteProps } from './registry';

export default function PricingPage({route, content, config}: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const comparison = content.sections.findIndex(section => Boolean(section.table));
  const plans = comparison >= 0 ? content.sections.slice(0, comparison) : [];
  const sections = content.sections.slice(plans.length);
  return <><SiteHeader config={config} currentPath={route.path}/><main className="site-container inner-page pricing-page" id="main">
    <header className="pricing-head"><h1>{content.h1}</h1><p className="lead">{content.heroText}</p></header>
    <div className="price-grid">
      {plans.map((section,index) => <article className="price-option" key={section.id}>
        <Section section={section}/>
        {content.ctas.filter(cta => index === 0 ? cta.href === '/' : cta.href !== '/').map(cta => {
          const checkout = cta.action === 'checkout' || cta.href.startsWith('/api/pay/checkout');
          if (checkout && !config.publicSalesAllowed) return <span className="availability" key={cta.href}>{ui.salesPaused}</span>;
          return <a className={index === 0 ? 'button button-primary' : 'button button-secondary'} key={cta.href} href={cta.href} data-shipsite-checkout={checkout ? '' : undefined} data-product={checkout ? cta.product ?? new URL(cta.href, 'https://local.invalid').searchParams.get('plan') : undefined}>{cta.label}</a>;
        })}
      </article>)}
    </div>
    <div className="pricing-detail">{sections.map(section => <Section key={section.id} section={section}/>)}<Questions faq={content.faq}/></div>
    <a className="text-action" href="/refund/">{ui.refundPolicy}</a>
  </main><SiteFooter config={config}/></>;
}
