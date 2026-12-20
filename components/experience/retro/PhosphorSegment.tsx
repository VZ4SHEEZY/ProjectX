import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  emoji?: string;
}

interface PhosphorSegmentProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  'aria-label': string;
}

export function PhosphorSegment<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: PhosphorSegmentProps<T>) {
  return (
    <div className="xp-segment" role="tablist" aria-label={ariaLabel}>
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={value === opt.value}
          className="xp-segment__btn"
          onClick={() => onChange(opt.value)}
        >
          {opt.emoji && <span aria-hidden>{opt.emoji}</span>}
          {opt.label}
        </button>
      ))}
    </div>
  );
}