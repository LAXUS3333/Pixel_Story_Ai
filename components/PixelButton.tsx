import React from 'react';
import { playPixelSound } from '../utils/retroSound';

interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'cyan' | 'yellow';
  enableSound?: boolean;
}

export const PixelButton: React.FC<PixelButtonProps> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  enableSound = true,
  onClick,
  ...props 
}) => {
  const colors = {
    primary: 'bg-emerald-400 text-black border-white hover:bg-emerald-300 shadow-[4px_4px_0px_0px_#10b981]',
    secondary: 'bg-gray-800 text-white border-white hover:bg-gray-700 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.4)]',
    danger: 'bg-rose-600 text-white border-white hover:bg-rose-500 shadow-[4px_4px_0px_0px_#be123c]',
    cyan: 'bg-cyan-400 text-black border-white hover:bg-cyan-300 shadow-[4px_4px_0px_0px_#0284c7]',
    yellow: 'bg-amber-300 text-black border-white hover:bg-amber-200 shadow-[4px_4px_0px_0px_#d97706]',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (enableSound && !props.disabled) {
      playPixelSound('click');
    }
    if (onClick) {
      onClick(e);
    }
  };

  return (
    <button 
      className={`
        relative inline-flex items-center justify-center gap-2 px-5 py-2.5
        font-pixel text-xl uppercase tracking-wider select-none cursor-pointer
        border-3 border-solid
        active:translate-y-[2px] active:translate-x-[2px] active:shadow-none
        transition-all duration-75
        disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
        ${colors[variant]}
        ${className}
      `}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
};

