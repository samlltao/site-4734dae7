import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import { Questions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';
import { uiStringsFor } from '../../lib/ui-strings';

export default function TermsPage({route, content, config}: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  return <><SiteHeader config={config} currentPath={route.path}/><main className="site-container inner-page terms-page" id="main">
    <article className="reading-column">
      <header className="reading-head"><h1>{content.h1}</h1><p className="lead"><Text value={content.heroText}/></p></header>
      <div className="terms-clauses">{content.sections.map(section => <Section key={section.id} section={section}/>)}</div>
      <Questions faq={content.faq}/><a className="text-action" href="/">{ui.backToTool}</a>
    </article>
  </main><SiteFooter config={config}/></>;
}
