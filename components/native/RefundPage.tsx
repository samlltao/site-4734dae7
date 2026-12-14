import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import { Questions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';
import { uiStringsFor } from '../../lib/ui-strings';

export default function RefundPage({route, content, config}: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  return <><SiteHeader config={config} currentPath={route.path}/><main className="site-container inner-page refund-page" id="main">
    <header className="reading-head ss-stack"><div><h1>{content.h1}</h1><p className="lead"><Text value={content.heroText}/></p></div><a className="button button-primary" href="/contact/">{ui.openContact}</a></header>
    <article className="reading-column">{content.sections.map(section => <Section key={section.id} section={section}/>)}<Questions faq={content.faq}/></article>
    <a className="text-action" href="/pricing/">{ui.printPricing}</a>
  </main><SiteFooter config={config}/></>;
}
