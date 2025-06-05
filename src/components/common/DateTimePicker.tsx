import React from 'react';
import { cn } from '@/utils/cn';

interface DateTimePickerProps {
  name: string;
  value: string | null;
  onChange: (value: string | null) => void;
  required?: boolean;
  className?: string;
  error?: string;
  label?: string;
}

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
  name,
  value,
  onChange,
  required,
  className,
  error,
  label,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value || null);
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <input
        type="datetime-local"
        name={name}
        value={value || ''}
        onChange={handleChange}
        required={required}
        className={cn(
          'w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
          error ? 'border-red-500' : 'border-gray-300',
          className
        )}
      />
      {error && (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}; 