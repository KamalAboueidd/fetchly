import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Send, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { ASSISTANT_URL } from '../../config';

type ChannelId = 'email' | 'whatsapp' | 'x' | 'github' | 'linkedin';

interface ChannelOption {
  id: ChannelId;
  label: string;
  inputType: 'email' | 'tel' | 'text';
  placeholder: string;
  hint: string;
}

const CHANNELS: ChannelOption[] = [
  {
    id: 'email',
    label: 'Email',
    inputType: 'email',
    placeholder: 'you@example.com',
    hint: 'We will reply directly to your email address.',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp / Phone',
    inputType: 'tel',
    placeholder: '+20 1XX XXX XXXX',
    hint: 'Include your country code so we can reach you easily.',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    inputType: 'text',
    placeholder: '@yourhandle',
    hint: 'Make sure your DMs are open or include a public handle.',
  },
  {
    id: 'github',
    label: 'GitHub',
    inputType: 'text',
    placeholder: 'github.com/username',
    hint: 'Great for API suggestions, PRs, or bug reports.',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    inputType: 'text',
    placeholder: 'linkedin.com/in/username',
    hint: 'Best for collaborations, teams, or partnerships.',
  },
];

const TOPICS = [
  'Suggest a new public API',
  'Report a broken API or bug',
  'Feature request / feedback',
  'Collaboration or partnership',
  'General question',
];

const RECIPIENT_EMAIL = 'kamalaboueidd@gmail.com';
const CONTACT_ENDPOINT = `${ASSISTANT_URL}/contact`;

interface MinimalDropdownProps {
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
  ariaLabel: string;
  className?: string;
}

const MinimalDropdown: React.FC<MinimalDropdownProps> = ({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) {
      document.addEventListener('mousedown', onOutside);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = options.find((o) => o.id === value) ?? options[0];

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--text)]/30 text-sm font-medium text-[var(--text)] flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <span className="truncate">{current.label}</span>
        <ChevronDown
          size={15}
          className={`text-[var(--text-muted)] flex-shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_12px_32px_rgba(0,0,0,0.08)] p-1.5 z-40"
        >
          {options.map((opt) => {
            const active = opt.id === value;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg)] text-[var(--text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg)]/60 hover:text-[var(--text)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check size={14} className="text-[var(--accent)] flex-shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ContactForm: React.FC = () => {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [channelId, setChannelId] = useState<ChannelId>('email');
  const [contactValue, setContactValue] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const topicParam = params.get('topic')?.toLowerCase();
    const apiParam = params.get('api');
    const idParam = params.get('id');

    if (topicParam === 'bug' || topicParam === 'report') {
      setTopic(TOPICS[1]);
    } else if (topicParam === 'suggest') {
      setTopic(TOPICS[0]);
    } else if (topicParam === 'feature') {
      setTopic(TOPICS[2]);
    }

    if (apiParam) {
      const label = idParam ? `${apiParam} (${idParam})` : apiParam;
      setMessage(`Reporting an issue with ${label}:\n\n`);
    }
  }, []);

  const activeChannel = CHANNELS.find((c) => c.id === channelId) ?? CHANNELS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot) return;

    const cleanName = name.trim();
    const cleanContact = contactValue.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanContact || !cleanMessage) {
      setErrorText('Please fill in your name, contact details, and message.');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setErrorText('');

    try {
      const res = await fetch(CONTACT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          topic,
          preferred_channel: activeChannel.label,
          contact: cleanContact,
          message: cleanMessage,
          _honey: honeypot,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      setStatus('success');
    } catch {
      setStatus('error');
      setErrorText('Could not send right now. You can retry or send directly via your email app below.');
    }
  };

  const resetForm = () => {
    setName('');
    setContactValue('');
    setMessage('');
    setStatus('idle');
    setErrorText('');
  };

  const mailtoHref = `mailto:${RECIPIENT_EMAIL}?subject=${encodeURIComponent(
    `[Fetchly] ${topic}`
  )}&body=${encodeURIComponent(
    `Name: ${name}\nContact (${activeChannel.label}): ${contactValue}\n\n${message}`
  )}`;

  if (status === 'success') {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10 text-center space-y-4">
        <div className="text-emerald-600 flex items-center justify-center mx-auto">
          <Check size={28} strokeWidth={2.5} />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)]">
          Message sent
        </h2>
        <p className="text-sm sm:text-[15px] text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
          Thanks, <strong className="text-[var(--text)]">{name}</strong>. Your message has been delivered to Kamal&apos;s inbox and we&apos;ll get back to you via{' '}
          <strong className="text-[var(--text)]">{activeChannel.label}</strong> ({contactValue}).
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]/30 transition-colors cursor-pointer"
          >
            <span>Send another message</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-5"
      noValidate
    >
      {/* Hidden honeypot for spam bots */}
      <input
        type="text"
        name="_honey"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {/* Row 1: Name & Topic */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="block text-xs font-semibold text-[var(--text)]">
            Your Name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Omar Hassan"
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text)]">
            Topic
          </label>
          <MinimalDropdown
            value={topic}
            options={TOPICS.map((t) => ({ id: t, label: t }))}
            onChange={setTopic}
            ariaLabel="Select message topic"
          />
        </div>
      </div>

      {/* Row 2: Preferred Contact Channel Dropdown + Matching Input */}
      <div className="space-y-1.5">
        <label htmlFor="contact-value" className="block text-xs font-semibold text-[var(--text)]">
          How should we reply to you?
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <MinimalDropdown
            value={channelId}
            options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))}
            onChange={(id) => {
              setChannelId(id as ChannelId);
              setContactValue('');
            }}
            ariaLabel="Select preferred contact method"
            className="sm:col-span-5"
          />
          <input
            id="contact-value"
            type={activeChannel.inputType}
            required
            value={contactValue}
            onChange={(e) => setContactValue(e.target.value)}
            placeholder={activeChannel.placeholder}
            className="sm:col-span-7 w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40 transition-colors"
          />
        </div>
        <p className="text-[11.5px] text-[var(--text-muted)]">
          {activeChannel.hint}
        </p>
      </div>

      {/* Row 3: Message */}
      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="block text-xs font-semibold text-[var(--text)]">
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what's on your mind — an API you'd like added, a bug you spotted, or an idea to share..."
          className="w-full p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40 transition-colors resize-y min-h-[120px]"
        />
      </div>

      {/* Error state — clean text only, zero background or border */}
      {status === 'error' && (
        <div className="text-xs text-red-600 flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            <AlertCircle size={14} className="flex-shrink-0" />
            <span>{errorText}</span>
          </div>
          <a
            href={mailtoHref}
            className="font-semibold underline whitespace-nowrap hover:opacity-80"
          >
            Open Email App ↗
          </a>
        </div>
      )}

      {/* Submit Row */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-[11.5px] text-[var(--text-muted)] flex items-center gap-1.5">
          <Mail size={13} className="text-[var(--accent)] flex-shrink-0" />
          <span>Delivered directly to <span className="font-mono text-[var(--text)]">{RECIPIENT_EMAIL}</span></span>
        </p>

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#111111] text-white text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          {status === 'submitting' ? (
            <>
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send size={14} />
              <span>Send Message</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default ContactForm;
