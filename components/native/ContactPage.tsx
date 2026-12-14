import { uiStringsFor } from '../../lib/ui-strings';
import { SiteFooter, SiteHeader } from '../site/SiteChrome';
import ContactForm from './ContactForm';
import { Questions, Section, Text } from './PageParts';
import type { NativeRouteProps } from './registry';

export default function ContactPage({route, content, config}: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  return <><SiteHeader config={config} currentPath={route.path}/><main className="site-container inner-page contact-page" id="main">
    <article className="ss-stack reading-column">
      <header className="reading-head"><h1>{content.h1}</h1><p className="lead"><Text value={content.heroText}/></p>
        <a className="text-action contact-form-jump" href="#contact-form">{ui.openContact}</a>
      </header>
      <ContactForm ui={ui}/>
      <div className="contact-information">
        {content.sections.map(section => <Section key={section.id} section={section}/>)}
        <a className="text-action" href="/">{ui.backToTool}</a>
      </div>
    </article>
    <Questions faq={content.faq}/>
  </main><SiteFooter config={config}/></>;
}
