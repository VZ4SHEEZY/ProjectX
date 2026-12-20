import React from 'react';

interface OsWindowProps {
  title: string;
  emoji?: string;
  children: React.ReactNode;
  className?: string;
  'data-testid'?: string;
}

export const OsWindow: React.FC<OsWindowProps> = ({
  title,
  emoji,
  children,
  className = '',
  'data-testid': testId,
}) => (
  <div className={`xp-os-window ${className}`} data-testid={testId}>
    <div className="xp-os-titlebar">
      <div className="xp-os-traffic" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <p className="xp-os-title">
        {emoji && <span className="xp-os-emoji">{emoji}</span>}
        {title}
      </p>
    </div>
    <div className="xp-os-body">{children}</div>
  </div>
);