// One helper for every key action the site reports (owner-accounts.md, "Events").
// It queues the event for the page, sends it to the platforms the page loads,
// and posts it to the site's own Worker so the owner's data view has it.
export type SiteEventProps = Record<string, string | number | boolean>;

type QueuedEvent = { name: string; path: string; at: string };

type AnalyticsWindow = Window & {
  __shipsiteEvents?: QueuedEvent[];
  gtag?: (...args: unknown[]) => void;
  plausible?: (name: string, options?: unknown) => void;
  clarity?: (...args: unknown[]) => void;
};

export function trackEvent(name: string, props: SiteEventProps = {}): void {
  if (typeof window === 'undefined') return;
  const w = window as AnalyticsWindow;
  const path = window.location.pathname || '/';
  const at = new Date().toISOString();
  if (Array.isArray(w.__shipsiteEvents)) w.__shipsiteEvents.push({ name, path, at });
  else w.__shipsiteEvents = [{ name, path, at }];

  const body = JSON.stringify({ name, path, props });
  const post = () => {
    void fetch('/api/_site/events', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  };
  try {
    if (typeof navigator.sendBeacon === 'function' && navigator.sendBeacon('/api/_site/events', body)) {
      // queued by the browser
    } else post();
  } catch {
    post();
  }

  try { if (typeof w.gtag === 'function') w.gtag('event', name, props); } catch { /* analytics blocked */ }
  try { if (typeof w.plausible === 'function') w.plausible(name, { props }); } catch { /* analytics blocked */ }
  try {
    if (typeof w.clarity === 'function') { w.clarity('event', name); w.clarity('set', 'funnel_step', name); }
  } catch { /* analytics blocked */ }
}
