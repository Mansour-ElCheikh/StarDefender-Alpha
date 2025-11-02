import React from 'react';

interface ArcadeButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  primary?: boolean;
  // FIX: Add disabled prop to allow disabling the button.
  disabled?: boolean;
}

export const ArcadeButton: React.FC<ArcadeButtonProps> = ({
  onClick,
  children,
  className = '',
  primary = false,
  disabled = false,
}) => {
  const baseClasses =
    'w-full px-4 py-2 font-black uppercase tracking-wider text-2xl border-2 transition-all duration-200 text-center';

  // Primary style is the yellow, active button
  const primaryClasses =
    'bg-yellow-400 text-black border-yellow-400 shadow-[0_0_20px_theme("colors.yellow.400")] hover:bg-yellow-500';

  // Default style is the inactive, cyan button from the intro screen
  const secondaryClasses =
    'bg-black/50 border-cyan-400 text-cyan-400 hover:bg-cyan-400 hover:text-black';

  // FIX: Add classes for the disabled state.
  const disabledClasses = 'disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${primary ? primaryClasses : secondaryClasses} ${disabledClasses} ${className}`}
    >
      {children}
    </button>
  );
};
