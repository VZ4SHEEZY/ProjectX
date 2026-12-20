import React from 'react';

interface PhosphorButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'tactile';
  href?: string;
}

export const PhosphorButton: React.FC<PhosphorButtonProps> = ({
  variant = 'primary',
  href,
  className = '',
  children,
  ...rest
}) => {
  const cls = `xp-phosphor-btn xp-phosphor-btn--${variant} ${className}`;
  if (href) {
    return (
      <a href={href} className={cls}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
};