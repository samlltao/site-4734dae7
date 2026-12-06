'use client';
import { useState, type FormEvent } from 'react';
import type { UiStrings } from '../../lib/ui-strings';

export default function ContactForm({ui}: {ui: UiStrings}) {
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get('email') ?? '').trim();
    const message = String(fields.get('message') ?? '').trim();
    if (!email || !message) { setStatus(ui.contactInvalid); return; }
    setSending(true);
    setStatus(ui.contactSending);
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, message, name: String(fields.get('name') ?? '').trim()}),
      });
      if (!response.ok) { setStatus(response.status === 400 ? ui.contactInvalid : ui.contactFailed); return; }
      form.reset();
      setStatus(ui.contactSent);
    } catch { setStatus(ui.contactFailed); }
    finally { setSending(false); }
  }
  return <form id="contact-form" className="contact-form" data-shipsite-contact action="/api/_site/contact" method="post" onSubmit={submit}>
    <label className="form-field"><span>{ui.contactOptionalName}</span><input name="name" autoComplete="name" maxLength={100}/></label>
    <label className="form-field"><span>{ui.contactReplyEmail}</span><input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
    <label className="form-field"><span>{ui.contactYourMessage}</span><textarea name="message" required rows={6} maxLength={4000}/></label>
    <button className="button button-primary" disabled={sending} type="submit">{sending ? ui.contactSending : ui.contactSubmitLabel}</button>
    <p className="form-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
  </form>;
}
