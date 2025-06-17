import { useState } from 'react';
import { Button } from '@/components/common';
import { cn } from '@/utils/cn';

interface EventActivationPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (selectedEvents: number[]) => void;
  events: Array<{
    id: number;
    name: string;
    isActive: boolean;
  }>;
}

export default function EventActivationPopup({
  isOpen,
  onClose,
  onSave,
  events
}: EventActivationPopupProps) {
  const [selectedEvents, setSelectedEvents] = useState<number[]>(
    events.filter(e => e.isActive).map(e => e.id)
  );

  const handleToggleEvent = (eventId: number) => {
    setSelectedEvents(prev => 
      prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Activate Events</h2>
        <p className="text-sm text-gray-600 mb-4">
          Select which events you want to activate. Only selected events will be changed.
        </p>
        
        <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
          {events.map(event => (
            <div
              key={event.id}
              className={cn(
                "flex items-center p-2 rounded cursor-pointer",
                selectedEvents.includes(event.id)
                  ? "bg-blue-50 border border-blue-200"
                  : "hover:bg-gray-50"
              )}
              onClick={() => handleToggleEvent(event.id)}
            >
              <input
                type="checkbox"
                checked={selectedEvents.includes(event.id)}
                onChange={() => handleToggleEvent(event.id)}
                className="mr-2"
              />
              <span className="text-sm">{event.name}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-2">
          <Button
            variant="secondary"
            className="btn-secondary"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            className="btn-primary"
            onClick={() => onSave(selectedEvents)}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
} 