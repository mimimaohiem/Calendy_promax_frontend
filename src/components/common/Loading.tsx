import { cn } from '@/utils/cn';

interface LoadingProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  fullscreen?: boolean;
}

export function Loading({ size = 'md', className, fullscreen = false }: LoadingProps) {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  };

  const spinnerColor = 'border-[#669999] border-t-transparent';

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
        <div
          className={cn(
            'animate-spin rounded-full border-2 shadow-lg',
            spinnerColor,
            sizes[size],
            className
          )}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center">
      <div
        className={cn(
          'animate-spin rounded-full border-2 shadow',
          spinnerColor,
          sizes[size],
          className
        )}
      />
    </div>
  );
} 