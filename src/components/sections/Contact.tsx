import { useId, useState, type FormEvent } from 'react';
import { SectionHeader } from '../ui/SectionHeader';
import { Reveal } from '../ui/Reveal';
import { submitContact, trackEvent } from '../../lib/api';
import type { Profile } from '../../types';

interface ContactProps {
  profile: Profile;
  /** True when the API did not answer, so the form is likely to wait on a cold start. */
  offline: boolean;
}

type Status = 'idle' | 'sending' | 'sent' | 'error';
type Field = 'name' | 'email' | 'message';

const FIELDS: Field[] = ['name', 'email', 'message'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the backend's rules, so an obviously incomplete form never makes the round trip. */
export function validate(values: Record<Field, string>): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  if (!values.name.trim()) errors.name = 'Please tell me your name.';
  if (!values.email.trim()) errors.email = 'I need an email address to reply to.';
  else if (!EMAIL_PATTERN.test(values.email.trim()))
    errors.email = 'That email address does not look right.';
  if (values.message.trim().length < 10)
    errors.message = 'Please write at least a sentence or two.';
  return errors;
}

export function Contact({ profile, offline }: ContactProps) {
  const formId = useId();
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [slow, setSlow] = useState(false);

  const fieldId = (field: string) => `${formId}-${field}`;
  const errorId = (field: string) => `${formId}-${field}-error`;

  function focusFirstError(form: HTMLFormElement, errors: Record<string, string>) {
    const first = FIELDS.find((field) => errors[field]);
    if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? ''),
    };

    const errors = validate(values);
    if (Object.keys(errors).length > 0) {
      setStatus('error');
      setMessage('A few details need fixing before this can be sent.');
      setFieldErrors(errors);
      focusFirstError(form, errors);
      return;
    }

    setStatus('sending');
    setSlow(false);
    setMessage('');
    setFieldErrors({});

    const result = await submitContact(
      { ...values, website: String(data.get('website') ?? '') },
      { onSlow: () => setSlow(true) }
    );
    setSlow(false);

    if (result.ok) {
      setStatus('sent');
      setMessage('Message sent. I will get back to you.');
      form.reset();
      trackEvent('contact_submit');
      return;
    }

    setStatus('error');
    setMessage(result.message);
    setFieldErrors(result.fields ?? {});
    focusFirstError(form, result.fields ?? {});
  }

  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent('Hello from your portfolio')}`;

  const links = [
    { label: 'Email', value: profile.email, href: `mailto:${profile.email}` },
    { label: 'Phone', value: profile.phone, href: `tel:${profile.phone.replace(/\s/g, '')}` },
    { label: 'LinkedIn', value: 'victor-kimanga', href: profile.linkedinUrl },
    { label: 'GitHub', value: '10krhinooo', href: profile.githubUrl },
  ];

  return (
    <section id="contact" className="scroll-mt-20 py-20 md:py-28">
      <div className="container-page">
        <SectionHeader
          span="contact.open"
          title="Let's build something"
          description="Open to backend roles, contract work, and interesting problems."
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <Reveal>
            <ul className="grid gap-3">
              {links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target={link.href.startsWith('http') ? '_blank' : undefined}
                    rel={link.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                    onClick={() => trackEvent('contact_link', link.label.toLowerCase())}
                    className="brut brut-press flex items-center justify-between gap-4 p-5"
                  >
                    <span>
                      <span className="label mb-1 block">{link.label}</span>
                      <span className="mono text-sm break-all">{link.value}</span>
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-signal">
                      →
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal index={1}>
            <form onSubmit={handleSubmit} className="brut p-6 md:p-8" noValidate>
              <div className="grid gap-5">
                {offline && (
                  <p className="mono border-2 border-dashed border-line/40 p-3 text-xs leading-relaxed text-muted">
                    The API looks to be asleep, so sending may take a few seconds while it wakes. In
                    a hurry?{' '}
                    <a href={mailto} className="text-signal underline underline-offset-4">
                      Email me directly
                    </a>
                    .
                  </p>
                )}

                <div>
                  <label htmlFor={fieldId('name')} className="label mb-2 block">
                    Your name
                  </label>
                  <input
                    id={fieldId('name')}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? errorId('name') : undefined}
                    className="w-full border-2 border-line bg-paper px-4 py-3 outline-none focus:border-signal"
                  />
                  {fieldErrors.name && (
                    <p id={errorId('name')} className="mono mt-1.5 text-xs text-alert">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={fieldId('email')} className="label mb-2 block">
                    Email address
                  </label>
                  <input
                    id={fieldId('email')}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? errorId('email') : undefined}
                    className="w-full border-2 border-line bg-paper px-4 py-3 outline-none focus:border-signal"
                  />
                  {fieldErrors.email && (
                    <p id={errorId('email')} className="mono mt-1.5 text-xs text-alert">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor={fieldId('message')} className="label mb-2 block">
                    Message
                  </label>
                  <textarea
                    id={fieldId('message')}
                    name="message"
                    rows={5}
                    required
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? errorId('message') : undefined}
                    className="w-full resize-y border-2 border-line bg-paper px-4 py-3 outline-none focus:border-signal"
                  />
                  {fieldErrors.message && (
                    <p id={errorId('message')} className="mono mt-1.5 text-xs text-alert">
                      {fieldErrors.message}
                    </p>
                  )}
                </div>

                {/* Honeypot. Hidden from people and from screen readers, irresistible to bots. */}
                <div aria-hidden="true" className="absolute h-px w-px overflow-hidden opacity-0">
                  <label htmlFor={fieldId('website')}>Leave this field empty</label>
                  {/* autoComplete off: a browser autofilling a field called "website" would
                      otherwise trip the honeypot and silently discard a real message. */}
                  <input
                    id={fieldId('website')}
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="brut-sm brut-press mono bg-signal px-6 py-4 text-xs tracking-[0.12em] text-on-signal uppercase disabled:opacity-60"
                >
                  {status === 'sending'
                    ? slow
                      ? 'Waking the server...'
                      : 'Sending'
                    : 'Send message'}
                </button>

                <p
                  role="status"
                  aria-live="polite"
                  className={
                    status === 'error' ? 'mono text-xs text-alert' : 'mono text-xs text-signal'
                  }
                >
                  {status === 'sending' && slow
                    ? 'The server was asleep and is starting up. This can take up to fifteen seconds.'
                    : message}
                </p>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
