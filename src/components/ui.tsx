import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { useEffect, useState } from 'react';

type Variant = 'primary' | 'outline' | 'good' | 'bad' | 'brand';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent',
  outline: 'border-2 border-line text-ink bg-transparent',
  good: 'bg-good text-on-accent',
  bad: 'bg-bad text-on-accent',
  brand: 'bg-brand text-ink',
};

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`min-h-14 rounded-2xl px-5 text-[17px] font-extrabold transition active:scale-[0.98] disabled:opacity-40 ${variants[variant]} ${className}`}
    />
  );
}

export function Tile({ children, onClick, selected, disabled, className = '' }: {
  children: ReactNode; onClick?: () => void; selected?: boolean; disabled?: boolean; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full rounded-3xl border bg-surface p-4 text-left transition hover:bg-elevated disabled:opacity-55 disabled:hover:bg-surface ${
        selected ? 'border-2 border-accent' : 'border-line'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function IconBadge({ children, color, size = 48 }: { children: ReactNode; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size, borderRadius: size * 0.32, background: `${color}29`, color }}
    >
      {children}
    </span>
  );
}

export function Pill({ children, color, onClick }: { children: ReactNode; color: string; onClick?: () => void }) {
  const cls = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold';
  const style = { background: `${color}29`, color };
  return onClick ? (
    <button type="button" className={cls} style={style} onClick={onClick}>{children}</button>
  ) : (
    <span className={cls} style={style}>{children}</span>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="px-1 pb-2.5 pt-6 text-xs font-extrabold uppercase tracking-[0.14em] text-faint">{children}</div>;
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto min-h-dvh w-full max-w-xl px-4 pb-10 pt-6 sm:px-5 ${className}`}>{children}</div>;
}

export function NameListEditor({ names, onChange, hint = 'Add a name', max = 30 }: {
  names: string[]; onChange: (names: string[]) => void; hint?: string; max?: number;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => setError(''), [text]);
  const add = () => {
    const name = text.trim();
    if (!name || names.length >= max) return;
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) return setError(`"${name}" is already on the list`);
    onChange([...names, name]);
    setText('');
  };
  return (
    <div>
      <form className="flex gap-2.5" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input
          value={text}
          maxLength={20}
          onChange={(e) => setText(e.target.value)}
          placeholder={hint}
          className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink placeholder:text-faint focus:outline-2 focus:outline-accent"
        />
        <button type="submit" aria-label="Add" className="size-14 shrink-0 rounded-2xl bg-accent text-2xl font-black text-on-accent">+</button>
      </form>
      {error && <p className="mt-2 text-sm text-warn">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {names.map((n) => (
          <span key={n} className="inline-flex items-center gap-2 rounded-xl border border-line bg-elevated py-1.5 pl-3 pr-1.5 font-semibold">
            {n}
            <button type="button" aria-label={`Remove ${n}`} onClick={() => onChange(names.filter((x) => x !== n))}
              className="size-6 rounded-lg text-subtle hover:bg-surface">×</button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Stepper({ label, value, step = 1, min, max, onChange }: {
  label: string; value: number; step?: number; min: number; max: number; onChange: (v: number) => void;
}) {
  const btn = 'size-10 rounded-full border-2 border-line text-xl font-bold disabled:opacity-30';
  return (
    <div className="flex items-center gap-2 py-1.5">
      <span className="flex-1 font-semibold">{label}</span>
      <button type="button" className={btn} disabled={value - step < min} onClick={() => onChange(value - step)}>−</button>
      <span className="w-11 text-center text-lg font-extrabold">{value}</span>
      <button type="button" className={btn} disabled={value + step > max} onClick={() => onChange(value + step)}>+</button>
    </div>
  );
}

export function Confirm({ title, body, ok, onOk, onCancel }: { title: string; body: string; ok: string; onOk: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-6">
        <h2 className="text-xl font-extrabold">{title}</h2>
        <p className="mt-2 text-subtle">{body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={onOk}>{ok}</Button>
        </div>
      </div>
    </div>
  );
}
