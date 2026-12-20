import React from 'react';

const STEPS = [
  { id: 'upload', label: 'Create / upload', emoji: '📤' },
  { id: 'edit', label: 'Edit', emoji: '✂️' },
  { id: 'drip', label: 'Customize Drip', emoji: '🫧' },
  { id: 'classify', label: 'Classify', emoji: '🔞' },
  { id: 'audience', label: 'Audience', emoji: '👥' },
  { id: 'preview', label: 'Preview states', emoji: '👀' },
  { id: 'publish', label: 'Publish', emoji: '🚀' },
] as const;

interface Props {
  activeStep?: (typeof STEPS)[number]['id'];
  onStepClick?: (id: (typeof STEPS)[number]['id']) => void;
  onOpenComposer?: () => void;
}

export const CreatorPublishJourney: React.FC<Props> = ({
  activeStep = 'upload',
  onStepClick,
  onOpenComposer,
}) => (
  <section className="pw-journey" data-testid="creator-publish-journey" aria-label="Publishing journey">
    <p className="text-[10px] uppercase tracking-widest text-[#39FF14]">Mobile publishing flow</p>
    <p className="text-xs text-gray-400">
      NSFW and premium gates stay server-side — previews must not leak restricted bytes to unauthorized viewers.
    </p>
    <div className="pw-journey__steps">
      {STEPS.map(step => {
        const done = STEPS.findIndex(s => s.id === activeStep) >= STEPS.findIndex(s => s.id === step.id);
        return (
          <button
            key={step.id}
            type="button"
            className={`pw-journey__step ${done ? 'pw-journey__step--done' : ''}`}
            onClick={() => {
              onStepClick?.(step.id);
              if (step.id === 'upload') onOpenComposer?.();
            }}
          >
            <span aria-hidden>{step.emoji}</span>
            <br />
            {step.label}
          </button>
        );
      })}
    </div>
  </section>
);