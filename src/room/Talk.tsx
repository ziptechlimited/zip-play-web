// Talking to each other when you're not in the same place: room chat, quick
// reactions, and a voice call link the host shares (WhatsApp, Meet or Zoom).
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import { CHAT_MAX_LENGTH, REACTIONS, callApp, parseCallLink, type RoomView } from '@shared/engine';
import { ERROR_TEXT, nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';

/** The id this device chats as (the device's own seat in pass and play). */
const selfId = (view: RoomView) => view.seats?.controller ?? view.me.id;

/** One-tap "Join the call" bar, shown while the host has shared a link. */
export function CallBar({ view }: { view: RoomView }) {
  if (!view.callLink) return null;
  const app = callApp(view.callLink);
  return (
    <a href={view.callLink} target="_blank" rel="noopener noreferrer"
      className="mb-4 flex items-center gap-3 rounded-2xl bg-good/15 px-4 py-3 font-semibold text-good hover:bg-good/25">
      <Phone size={18} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">Voice call on {app === 'call' ? 'a call app' : app}</span>
      <span className="shrink-0 rounded-full bg-good px-3 py-1 text-sm font-extrabold text-on-accent">Join</span>
    </a>
  );
}

/** Floating chat button (with unread count and a peek at new messages), the chat sheet, and flying reactions. */
export function Talk({ view }: { view: RoomView }) {
  const { chat } = useRoom();
  const [open, setOpen] = useState(false);
  const me = selfId(view);
  const [seen, setSeen] = useState(chat.length);
  const [peek, setPeek] = useState<string | null>(null);
  const last = chat[chat.length - 1];

  // While open everything is read; when closed, count what others sent since.
  useEffect(() => {
    if (open) setSeen(chat.length);
  }, [open, chat.length]);
  // History can shrink (rejoining a room): never count it as unread.
  useEffect(() => {
    if (chat.length < seen) setSeen(chat.length);
  }, [chat.length, seen]);
  const unread = open ? 0 : chat.slice(seen).filter((m) => m.from !== me).length;

  // A short peek at a new message from someone else, while the sheet is closed.
  useEffect(() => {
    if (!last || open || last.from === me || Date.now() - last.at > 10_000) return;
    setPeek(last.id);
    const t = setTimeout(() => setPeek((p) => (p === last.id ? null : p)), 4000);
    return () => clearTimeout(t);
  }, [last, open, me]);

  // Only people (not computer players) can chat or share a call.
  const people = view.players.filter((p) => !p.bot && !p.owner).length;
  if (people < 2 && chat.length === 0 && !view.callLink) return <Reactions view={view} />;

  const peeked = peek && last?.id === peek ? last : null;
  return (
    <>
      <Reactions view={view} />
      <div className="fixed bottom-5 right-5 z-40 flex max-w-[calc(100vw-2.5rem)] items-end gap-2">
        {peeked && (
          <button type="button" onClick={() => setOpen(true)}
            className="mb-1 max-w-64 truncate rounded-2xl rounded-br-sm bg-elevated px-3 py-2 text-left text-sm shadow-lg animate-pop-in">
            <span className="font-bold">{peeked.name}: </span>{peeked.text}
          </button>
        )}
        <button type="button" onClick={() => setOpen(true)} aria-label={unread ? `Chat, ${unread} new` : 'Chat'}
          className="relative inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-lg active:scale-95">
          <MessageCircle size={26} />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 min-w-6 rounded-full bg-bad px-1.5 py-0.5 text-center text-xs font-black text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </div>
      {open && <ChatSheet view={view} onClose={() => setOpen(false)} />}
    </>
  );
}

function ChatSheet({ view, onClose }: { view: RoomView; onClose: () => void }) {
  const { chat, sendChat, react, send } = useRoom();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const me = selfId(view);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);
  useLayoutEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [chat.length]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const res = await sendChat(t);
    if (res.ok) {
      setText('');
      setError(null);
    } else setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-fade-in sm:items-center sm:p-5" role="dialog" aria-modal="true"
      aria-label="Room chat" onClick={onClose}>
      <div className="flex h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl bg-surface animate-sheet-up sm:h-[80dvh] sm:rounded-3xl sm:animate-pop-in"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-5 py-3">
          <h2 className="flex-1 text-xl font-extrabold">Chat</h2>
          {view.me.isHost && (
            <label className="flex items-center gap-2 text-sm text-subtle">
              <input type="checkbox" checked={view.chatOn} onChange={(e) => void send('room:setChat', { on: e.target.checked })}
                className="size-4 accent-[var(--accent)]" />
              Chat on
            </label>
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 rounded-full p-2 text-subtle hover:bg-elevated"><X /></button>
        </div>

        {view.me.isHost && view.muteOut !== null && (
          <label className="flex items-start gap-3 border-b border-line px-5 py-3">
            <input type="checkbox" checked={view.muteOut} onChange={(e) => void send('room:muteOut', { on: e.target.checked })}
              className="mt-1 size-4 accent-[var(--accent)]" />
            <span>
              <span className="block font-bold">Mute players who are out</span>
              <span className="block text-sm text-subtle">Until the game ends, so they can't give roles away. They can still react.</span>
            </span>
          </label>
        )}

        <CallSection view={view} />

        <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {chat.length === 0 && (
            <p className="mt-6 text-center text-subtle">
              {view.chatOn ? 'No messages yet. Say hi, or send a reaction.' : 'The host has turned chat off.'}
            </p>
          )}
          <ul className="grid gap-2">
            {chat.map((m, i) => {
              const mine = m.from === me;
              const grouped = chat[i - 1]?.from === m.from && m.at - chat[i - 1].at < 60_000;
              return (
                <li key={m.id} className={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
                  {!mine && (grouped ? <span className="w-8 shrink-0" /> : <Avatar avatar={m.avatar} seed={m.from} size={32} />)}
                  <div className={`max-w-[78%] rounded-2xl px-3 py-2 ${mine ? 'rounded-br-sm bg-accent text-on-accent' : 'rounded-bl-sm bg-elevated'}`}>
                    {!mine && !grouped && <div className="text-xs font-bold text-subtle">{m.name}</div>}
                    <div className="whitespace-pre-wrap break-words">{m.text}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-line px-4 pb-5 pt-3">
          <div className="mb-2 flex justify-between gap-1">
            {REACTIONS.map((emoji) => (
              <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={() => void react(emoji)}
                className="flex-1 rounded-xl py-1.5 text-2xl hover:bg-elevated active:scale-90">{emoji}</button>
            ))}
          </div>
          {view.chatOn && view.me.muted ? (
            <p className="text-center text-sm text-subtle">You're out, so the host muted you until the game ends. Reactions still work.</p>
          ) : view.chatOn ? (
            <form onSubmit={submit} className="flex gap-2">
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={CHAT_MAX_LENGTH} placeholder="Message the room"
                aria-label="Message" enterKeyHint="send" autoComplete="off"
                className="min-w-0 flex-1 rounded-2xl border border-line bg-elevated px-4 py-3 outline-none focus:border-accent" />
              <button type="submit" aria-label="Send" disabled={!text.trim()}
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-on-accent disabled:opacity-40">
                <Send size={20} />
              </button>
            </form>
          ) : (
            <p className="text-center text-sm text-subtle">Chat is off. Reactions still work.</p>
          )}
          {error && <p className="mt-2 text-sm text-bad">{error}</p>}
        </div>
      </div>
    </div>
  );
}

/** Join button for everyone; the host can paste or remove the link. Never in public rooms. */
function CallSection({ view }: { view: RoomView }) {
  const { send } = useRoom();
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);
  if (view.isPublic) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!parseCallLink(link)) return setError('Paste a WhatsApp, Google Meet or Zoom call link.');
    const res = await send('room:setCall', { link });
    if (!res.ok) return setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
    setEditing(false);
    setLink('');
    setError(null);
  };

  if (view.callLink && !editing) {
    const app = callApp(view.callLink);
    return (
      <div className="flex items-center gap-2 border-b border-line px-5 py-3">
        <a href={view.callLink} target="_blank" rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-good py-3 font-extrabold text-on-accent">
          <Phone size={18} /> Join the {app === 'call' ? '' : `${app} `}call
        </a>
        {view.me.isHost && (
          <button type="button" onClick={() => void send('room:setCall', { link: null })}
            className="rounded-2xl px-3 py-3 text-sm font-semibold text-subtle hover:bg-elevated">Remove</button>
        )}
      </div>
    );
  }
  if (!view.me.isHost) return null;
  if (!editing) {
    return (
      <button type="button" onClick={() => setEditing(true)}
        className="mx-5 mt-3 flex items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-3 text-left text-sm text-subtle hover:bg-elevated">
        <Phone size={18} className="shrink-0" />
        <span>Playing apart? <b className="text-ink">Share a voice call link</b> so everyone can join with one tap.</span>
      </button>
    );
  }
  return (
    <form onSubmit={save} className="border-b border-line px-5 py-3">
      <p className="text-sm text-subtle">
        In WhatsApp: <b className="text-ink">Calls → Create call link → Copy link</b>. Google Meet and Zoom links work too.
      </p>
      <div className="mt-2 flex gap-2">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://call.whatsapp.com/…" aria-label="Call link"
          inputMode="url" autoComplete="off" autoFocus
          className="min-w-0 flex-1 rounded-2xl border border-line bg-elevated px-4 py-2.5 outline-none focus:border-accent" />
        <button type="submit" className="rounded-2xl bg-accent px-4 font-extrabold text-on-accent">Share</button>
      </div>
      {error && <p className="mt-2 text-sm text-bad">{error}</p>}
      <button type="button" onClick={() => { setEditing(false); setError(null); }} className="mt-1 text-sm text-subtle underline">Cancel</button>
    </form>
  );
}

/** Reactions float up the side of the screen for a couple of seconds. */
function Reactions({ view }: { view: RoomView }) {
  const { reactions } = useRoom();
  if (reactions.length === 0) return null;
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-24 right-4 z-40 flex flex-col items-end gap-1">
      {reactions.map((r) => (
        <div key={r.key} className="flex items-center gap-1.5 animate-react-up">
          <span className="rounded-full bg-black/40 px-2 py-0.5 text-xs font-bold">{nameOf(view, r.from)}</span>
          <span className="text-4xl">{r.emoji}</span>
        </div>
      ))}
    </div>
  );
}
