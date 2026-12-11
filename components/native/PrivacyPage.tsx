import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import { Questions, Section, Text } from './PageParts';
import { uiStringsFor } from '../../lib/ui-strings';
import type { NativeRouteProps } from './registry';

export default function PrivacyPage({route, content, config}: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  return <><SiteHeader config={config} currentPath={route.path}/><main className="site-container inner-page privacy-page" id="main">
    <header className="reading-head"><h1>{content.h1}</h1><p className="lead"><Text value={content.heroText}/></p></header>
    <div className="policy-grid">
      <nav className="policy-index" aria-label={ui.privacySections}><ul>{content.sections.map(section => <li key={section.id}><a href={'#' + section.id}>{section.title}</a></li>)}</ul></nav>
      <article className="policy-sections">{content.sections.map(section => <Section key={section.id} section={section}/>)}<Questions faq={content.faq}/><a className="text-action" href="/contact/">{ui.openContact}</a><p><a className="text-action" href="/photo-to-perler-bead-pattern/">图片转图纸指南：用自己的图片制作图纸</a></p></article>
    </div>
  </main><SiteFooter config={config}/></>;
}
