// "/use client";

// import { useState } from 'react';
// import { useRouter } from 'next/navigation'; // Corrected import for App Router
// import { eventTypeApi } from '@/lib/api';
// import { useAuth } from '@/contexts/AuthContext';
// import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';

// interface AvailabilityRule {
//   daysOfWeek: number[]; // 0 for Sunday, 1 for Monday, etc.
//   startTime: string; // HH:mm
//   endTime: string; // HH:mm
// }

// export default function CreateEventTypeForm() {
//   const router = useRouter();
//   const { user } = useAuth();
//   const [eventName, setEventName] = useState('');
//   const [duration, setDuration] = useState(30);
//   const [location, setLocation] = useState('');
//   const [description, setDescription] = useState('');
//   const [eventLink, setEventLink] = useState('');
//   // Simplified availability for MVP - a single rule
//   const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5]); // Default Mon-Fri
//   const [startTime, setStartTime] = useState('09:00');
//   const [endTime, setEndTime] = useState('17:00');
//   const [showGooglePopup, setShowGooglePopup] = useState(false);

//   const [error, setError] = useState('');
//   const [successMessage, setSuccessMessage] = useState('');
//   const [isLoading, setIsLoading] = useState(false);

//   const [availabilityRules, setAvailabilityRules] = useState<{
//     [key: string]: {
//       start: string;
//       end: string;
//     }[];
//   }>({});

//   const handleDayToggle = (day: number) => {
//     setDaysOfWeek(prev => 
//       prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
//     );
//   };

//   const handleAddRule = () => {
//     const newRule = {
//       start: startTime,
//       end: endTime
//     };

//     setAvailabilityRules(prev => {
//       const newRules = { ...prev };
//       daysOfWeek.forEach(day => {
//         if (!newRules[day]) {
//           newRules[day] = [];
//         }
//         newRules[day].push(newRule);
//       });
//       return newRules;
//     });

//     // Reset form
//     setDaysOfWeek([]);
//     setStartTime('09:00');
//     setEndTime('17:00');
//   };

//   const handleRemoveRule = (day: string, index: number) => {
//     setAvailabilityRules(prev => {
//       const newRules = { ...prev };
//       newRules[day] = newRules[day].filter((_, i) => i !== index);
//       if (newRules[day].length === 0) {
//         delete newRules[day];
//       }
//       return newRules;
//     });
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');
//     setSuccessMessage('');
//     setIsLoading(true);

//     if (!eventName.trim() || !eventLink.trim()) {
//         setError('Event name and link are required.');
//         setIsLoading(false);
//         return;
//     }
    
//     // Basic validation for start/end time format (HH:mm)
//     const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
//     if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
//         setError('Please use HH:mm format for start and end times.');
//         setIsLoading(false);
//         return;
//     }

//     if (new Date(`1970/01/01 ${startTime}`) >= new Date(`1970/01/01 ${endTime}`)) {
//         setError('Start time must be before end time.');
//         setIsLoading(false);
//         return;
//     }

//     try {
//       const response = await eventTypeApi.create({
//         name: eventName,
//         duration,
//         location,
//         description,
//         type: 'one_on_one',
//         availability_rules: {
//           weekly: daysOfWeek.map(day => ({
//             day,
//             available: true,
//             ranges: [{
//               start: startTime,
//               end: endTime
//             }]
//           })),
//           date_specific: [],
//           holidays: [],
//           timezone: 'Asia/Bangkok'
//         }
//       });

//       if (response.status === 'success') {
//         setSuccessMessage(response.message || 'Event type created successfully!');
//         // Clear form or redirect
//         setEventName('');
//         setDuration(30);
//         setLocation('');
//         setDescription('');
//         setEventLink('');
//         setDaysOfWeek([1,2,3,4,5]);
//         setStartTime('09:00');
//         setEndTime('17:00');
//         router.push('/dashboard/event-types');
//       } else {
//         setError(response.message || 'Failed to create event type');
//       }
//     } catch (error) {
//       console.error('Error creating event type:', error);
//       setError(error instanceof Error ? error.message : 'An error occurred while creating the event type');
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

//   const handleLocationClick = () => {
//     if (!user?.auth_providers?.some(provider => provider.provider === 'google')) {
//       setShowGooglePopup(true);
//       return;
//     }
//   };

//   return (
//     <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-lg shadow-md w-full max-w-2xl mx-auto">
//       <h2 className="text-2xl font-bold text-center text-gray-800">Create New Event Type</h2>
      
//       {error && <p className="text-red-500 text-sm text-center bg-red-100 p-3 rounded-md">{error}</p>}
//       {successMessage && <p className="text-green-500 text-sm text-center bg-green-100 p-3 rounded-md">{successMessage}</p>}

//       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//         <div>
//           <label htmlFor="eventName" className="block text-sm font-medium text-gray-700">Event Name*</label>
//           <input id="eventName" type="text" required value={eventName} onChange={(e) => setEventName(e.target.value)}
//             className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
//         </div>
//         <div>
//           <label htmlFor="eventLink" className="block text-sm font-medium text-gray-700">Event Link Slug* (e.g., 30min-chat)</label>
//           <input id="eventLink" type="text" required value={eventLink} onChange={(e) => setEventLink(e.target.value)}
//             className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
//         </div>
//       </div>

//       <div>
//         <label htmlFor="duration" className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
//         <select id="duration" value={duration} onChange={(e) => setDuration(parseInt(e.target.value))}
//           className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500">
//           <option value={15}>15 minutes</option>
//           <option value={30}>30 minutes</option>
//           <option value={45}>45 minutes</option>
//           <option value={60}>60 minutes</option>
//         </select>
//       </div>

//       <div>
//         <label htmlFor="location" className="block text-sm font-medium text-gray-700">Location (e.g., Zoom, Phone, In-person)</label>
//         <input 
//           id="location" 
//           type="text" 
//           value={location} 
//           onChange={(e) => setLocation(e.target.value)}
//           onClick={handleLocationClick}
//           className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 ${
//             !user?.auth_providers?.some(provider => provider.provider === 'google') ? 'cursor-not-allowed opacity-50' : ''
//           }`}
//           disabled={!user?.auth_providers?.some(provider => provider.provider === 'google')}
//         />
//         {!user?.auth_providers?.some(provider => provider.provider === 'google') && (
//           <p className="mt-1 text-sm text-gray-500">Link your Google account to use Google Calendar locations</p>
//         )}
//       </div>

//       <div>
//         <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description/Instructions</label>
//         <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)}
//           rows={3}
//           className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
//       </div>

//       <div>
//         <p className="block text-sm font-medium text-gray-700 mb-1">Availability</p>
//         <div className="mb-2">
//             <label className="block text-xs text-gray-600">Days of the week:</label>
//             <div className="flex space-x-2 mt-1">
//                 {weekDays.map((dayName, index) => (
//                     <button key={index} type="button" onClick={() => handleDayToggle(index)}
//                         className={`px-3 py-1 border rounded-md text-sm ${daysOfWeek.includes(index) ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
//                         {dayName}
//                     </button>
//                 ))}
//             </div>
//         </div>
//         <div className="grid grid-cols-2 gap-4">
//             <div>
//                 <label htmlFor="startTime" className="block text-xs text-gray-600">Start Time (HH:mm)</label>
//                 <input id="startTime" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required
//                     className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
//             </div>
//             <div>
//                 <label htmlFor="endTime" className="block text-xs text-gray-600">End Time (HH:mm)</label>
//                 <input id="endTime" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required
//                     className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500" />
//             </div>
//         </div>
//       </div>

//       <div>
//         <button type="submit" disabled={isLoading}
//           className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50">
//           {isLoading ? 'Creating...' : 'Create Event Type'}
//         </button>
//       </div>
//        <div className="text-center">
//             <button type="button" onClick={() => router.push('/dashboard')}
//                 className="text-sm text-indigo-600 hover:text-indigo-500">
//                 Back to Dashboard
//             </button>
//         </div>

//       {showGooglePopup && (
//         <GoogleLinkPopup
//           onClose={() => setShowGooglePopup(false)}
//           onSuccess={() => {
//             setShowGooglePopup(false);
//           }}
//         />
//       )}
//     </form>
//   );
// }

