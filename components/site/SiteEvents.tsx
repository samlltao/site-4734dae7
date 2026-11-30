'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent, type SiteEventProps } from '../../lib/events';

const ENTRANCE_KEY = 'shipsite:entrance';
const FIRST_DAY_KEY = 'shipsite:first-day';
const today = () => new Date().toISOString().slice(0, 10);

function pageViewProps(): SiteEventProps {
  const props: SiteEventProps = {};
  let entrance = false;
  try {
    if (!sessionStorage.getItem(ENTRANCE_KEY)) {
      sessionStorage.setItem(ENTRANCE_KEY, '1');
      entrance = true;
    }
  } catch { /* storage blocked */ }
  try {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    if (referrer && referrer.host !== window.location.host) entrance = true;
  } catch { /* opaque referrer */ }
  if (!entrance) return props;
  props.entrance = true;
  try {
    const first = localStorage.getItem(FIRST_DAY_KEY);
    const now = today();
    props.returning = !!first && first !== now;
    if (!first) localStorage.setItem(FIRST_DAY_KEY, now);
  } catch { /* storage blocked */ }
  return props;
}

// Reports one page_view per page seen in this browser tab.
export function SiteEvents() {
  const pathname = usePathname();
  const seen = useRef('');
  useEffect(() => {
    const path = pathname || '/';
    if (seen.current === path) return;
    seen.current = path;
    trackEvent('page_view', pageViewProps());
  }, [pathname]);
  return null;
}
