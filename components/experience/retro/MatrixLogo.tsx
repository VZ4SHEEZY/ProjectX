import React from 'react';

/** Preserves CYBER//DOPE phosphor identity for experience preview shell. */
export const MatrixLogo: React.FC<{ href?: string; className?: string }> = ({
  href = '/experience-preview',
  className = '',
}) => (
  <a href={href} className={`xp-matrix-logo ${className}`} data-testid="experience-preview-logo">
    <span className="xp-matrix-logo__ghost" aria-hidden>
      CYBER//DOPE
    </span>
    <span className="xp-matrix-logo__primary">CYBER//DOPE</span>
  </a>
);