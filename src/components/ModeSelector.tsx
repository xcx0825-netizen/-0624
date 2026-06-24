interface ModeSelectorProps {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}

export function ModeSelector({ value, options, onChange }: ModeSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={[
            'rounded-2xl border px-3 py-3 text-sm font-medium transition active:scale-[0.99]',
            value === option.value
              ? 'border-cyan-400 bg-cyan-400/15 text-cyan-100 shadow-soft'
              : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/20 hover:bg-white/10',
          ].join(' ')}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

