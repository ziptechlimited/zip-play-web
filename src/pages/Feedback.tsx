import { useState } from 'react';
import { ArrowLeft, Bug, Lightbulb, MessageCircleHeart, Star } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { SERVER_URL } from '../lib/room';
import { Button, Page } from '../components/ui';

type Kind = 'experience' | 'idea' | 'bug';

const KINDS: { id: Kind; label: string; icon: typeof Bug; prompt: string; placeholder: string }[] = [
  { id: 'experience', label: 'How was it?', icon: MessageCircleHeart, prompt: 'Tell us how your game night went.', placeholder: 'What did you love? What felt off?' },
  { id: 'idea', label: 'Game idea', icon: Lightbulb, prompt: 'Which games would you like to see in ZipPlay?', placeholder: 'e.g. Ludo, Whot, a Nollywood quiz pack…' },
  { id: 'bug', label: 'Report a bug', icon: Bug, prompt: 'What went wrong? The more detail, the faster we can fix it.', placeholder: 'What you did, what you expected, and what happened instead.' },
];

const ERRORS: Record<string, string> = {
  bad_message: 'Write at least a few words (up to 2,000 characters).',
  bad_contact: "That email doesn't look right. Leave it empty if you'd rather not say.",
  rate_limited: "You've sent a lot of feedback just now. Try again in a few minutes.",
  offline: "Can't reach the ZipPlay server. Try again shortly.",
};

/** Feedback on the experience, game ideas, and bug reports. Read by the ZipTech team on /admin. */
export default function Feedback() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { token, user } = useAuth();
  const [kind, setKind] = useState<Kind>((['experience', 'idea', 'bug'] as Kind[]).find((k) => k === params.get('kind')) ?? 'experience');
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const k = KINDS.find((x) => x.id === kind)!;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch(`${SERVER_URL}/feedback`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          kind, message: message.trim(), rating: kind === 'experience' && rating ? rating : undefined, contact: contact.trim() || undefined,
          platform: 'web', device: `${navigator.userAgent} · ${innerWidth}×${innerHeight}`.slice(0, 200),
        }),
      });
      const j = await r.json();
      if (!j.ok) setError(ERRORS[j.error] ?? ERRORS.offline);
      else setSent(true);
    } catch {
      setError(ERRORS.offline);
    }
    setBusy(false);
  };

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Send feedback</h1>
      {sent ? (
        <>
          <p className="mt-3 text-lg">Thank you! 🙌 The ZipTech team reads every message.</p>
          {contact.trim() && <p className="mt-2 text-subtle">We'll reply to {contact.trim()} if we need more detail.</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate('/')}>Back to ZipPlay</Button>
            <Button variant="outline" onClick={() => { setSent(false); setMessage(''); setRating(0); }}>Send more</Button>
          </div>
        </>
      ) : (
        <form className="mt-5 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!busy && message.trim().length >= 3) void submit(); }}>
          <div role="radiogroup" aria-label="Feedback type" className="grid grid-cols-3 gap-2">
            {KINDS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => { setKind(id); setError(''); }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-sm font-bold ${kind === id ? 'border-accent bg-accent/15' : 'border-line bg-surface'}`}>
                <Icon size={22} />{label}
              </button>
            ))}
          </div>
          <p className="text-subtle">{k.prompt}</p>
          {kind === 'experience' && (
            <div role="radiogroup" aria-label="Rating" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="p-1">
                  <Star size={32} className={n <= rating ? 'fill-[#f5b301] text-[#f5b301]' : 'text-faint'} />
                </button>
              ))}
            </div>
          )}
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={6} placeholder={k.placeholder} aria-label="Your feedback"
            className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
          <label className="grid gap-1.5">
            <span className="text-sm font-semibold text-subtle">Email (optional, if you'd like a reply)</span>
            <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} placeholder={user?.email ?? 'you@example.com'} autoComplete="email"
              className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
          </label>
          {kind === 'bug' && <p className="text-sm text-faint">We'll include your browser and screen size to help us reproduce it.</p>}
          {error && <p className="text-warn">{error}</p>}
          <Button type="submit" disabled={busy || message.trim().length < 3}>{busy ? 'Sending…' : 'Send'}</Button>
        </form>
      )}
    </Page>
  );
}
