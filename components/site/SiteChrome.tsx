'use client';
import { usePathname } from 'next/navigation';
import type { SiteConfig } from '../../lib/site-config';
import { uiStringsFor } from '../../lib/ui-strings';

type HeaderProps = { config: SiteConfig; currentPath?: string; hideToolAction?: boolean };
export function SiteHeader({ config, currentPath, hideToolAction = false }: HeaderProps) {
  const routePath = usePathname();
  const pathname = currentPath ?? routePath ?? '/';
  const ui = uiStringsFor(config.language);
  const showToolAction = pathname !== '/' && !hideToolAction;
  const links = config.nav.filter(link => link.href !== '/');
  const contact = (config.footerGroups ?? []).flatMap(group => group.links).find(link => link.href === '/contact/');
  if (contact && !links.some(link => link.href === contact.href)) links.push(contact);
  const navLinks = links.map(link => <a key={link.href} href={link.href} aria-current={link.href === pathname ? 'page' : undefined}>{link.label}</a>);
  return <>
    <a className="skip-link" href="#main">{ui.skip}</a>
    <header className="site-header"><div className="site-container header-inner">
      <a className="brand" href="/" aria-current={pathname === '/' ? 'page' : undefined}>{config.brandLogo && <img width={32} height={32} src={config.brandLogo} alt="" />}<span>{config.brandName}</span></a>
      <nav className="main-nav" aria-label={ui.mainNavigation}>{navLinks}</nav>
      {showToolAction && <a className="header-action text-action" href="/">{ui.backToTool}</a>}
      <details className="phone-menu"><summary>{ui.menu}</summary><nav aria-label={ui.mainNavigation}>{navLinks}{showToolAction && <a href="/">{ui.backToTool}</a>}</nav></details>
    </div></header>
  </>;
}
export function SiteFooter({ config }: { config: SiteConfig }) {
  const ui = uiStringsFor(config.language);
  return <footer className="site-footer"><div className="site-container footer-grid">
    <div className="footer-brand"><a className="brand" href="/">{config.brandLogo && <img width={32} height={32} src={config.brandLogo} alt="" />}{config.brandName}</a><p>{config.footerNote}</p></div>
    {(config.footerGroups ?? []).map(group => <nav key={group.title} aria-label={group.title}><h2>{group.title}</h2><ul>{group.links.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></nav>)}
    <a className="footer-credit" href="https://shipsite.ai/">{ui.footerPowered}</a>
  </div></footer>;
}
