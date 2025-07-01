import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { Loading } from './Loading';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center rounded-md font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variants = {
      primary: 'bg-gradient-to-r from-[#FFFAAB] via-[#00223E] via-[#FFC46C] via-[#B55534] to-[#669999] text-white shadow-sm hover:brightness-110 focus:ring-[#A259FF] hover:shadow-md',
      secondary: 'bg-gray-100/80 backdrop-blur-md text-black-800 hover:bg-gray-200/80 focus:ring-gray-400',
      outline: 'bg-gradient-to-r from-[#00223E] via-[#00223E] via-[#FFC46C] via-[#B55534] to-[#669999] text-white shadow-sm hover:brightness-110 focus:ring-[#669999] hover:shadow-md',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2 text-base',
      lg: 'px-6 py-3 text-lg'
    };

    return (
      <button
        ref={ref}
        disabled={isLoading || props.disabled}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          'transform hover:scale-[1.02] active:scale-[0.98]',
          className
        )}
        {...props}
      >
        {isLoading ? (
          <div className="mr-2">
            <Loading size="sm" />
          </div>
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button }; 