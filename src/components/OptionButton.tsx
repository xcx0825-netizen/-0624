interface OptionButtonProps {
  label: string;
  text: string;
  selected?: boolean;
  correct?: boolean;
  wrong?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function OptionButton({ label, text, selected, correct, wrong, disabled, onClick }: OptionButtonProps) {
  const baseClasses = 'w-full rounded-2xl border px-4 py-4 text-left transition duration-200 active:scale-[0.99]';
  const stateClasses = correct
    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-50'
    : wrong
      ? 'border-rose-400 bg-rose-500/15 text-rose-50'
      : selected
        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-50'
        : 'border-white/10 bg-white/5 text-slate-100 hover:border-cyan-300/60 hover:bg-white/10';

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={[baseClasses, stateClasses, disabled ? 'cursor-not-allowed opacity-80' : ''].join(' ')}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/20 text-sm font-semibold">{label}</span>
        <span className="whitespace-pre-wrap text-sm leading-6 sm:text-base">{text}</span>
      </div>
    </button>
  );
}

