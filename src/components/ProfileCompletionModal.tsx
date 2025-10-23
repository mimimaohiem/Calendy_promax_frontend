import React, { useState, useRef } from 'react';
import { Dialog } from '@headlessui/react';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';

const JOB_OPTIONS = [
    'Personal Trainer / Yoga Instructor',
    'Photographer/Videographer',
    'Stylist',
    'Makeup / Nail / Hair Artist',
    'Tattoo / Piercing Artist',
    'Pet Care',
    'E-Sport Buddy',
    'Language Buddy',
    'Personal Chef',
    'Wellness Expert',
    'Event Planner',
    'Musician / Artist',
    'Tour guy',
    'Home Organizer',
    'Model / Actor',
    'Other'
];

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

interface ProfileCompletionModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function ProfileCompletionModal({ isOpen, onClose }: ProfileCompletionModalProps) {
    const { user, updateUser } = useAuth();
    const [selectedJob, setSelectedJob] = useState(user?.jobs || '');
    const [otherJob, setOtherJob] = useState('');
    const [userName, setUserName] = useState(user?.user_name || '');
    const [avatar, setAvatar] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(
        user?.avatar ? `${process.env.NEXT_PUBLIC_API_URL}/assets/uploads/users/avatars/${user.avatar}` : null
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [usernameError, setUsernameError] = useState<string | null>(null);
    const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Check file type
            if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
                setError('Please select a valid image file (PNG, JPG, or JPEG)');
                return;
            }

            // Check file size (max 2MB)
            if (file.size > 2 * 1024 * 1024) {
                setError('Image size should be less than 2MB');
                return;
            }

            const reader = new FileReader();
            reader.onloadend = () => {
                const img = new Image();
                img.onload = () => {
                    // Create canvas for cropping
                    const canvas = canvasRef.current;
                    if (!canvas) return;

                    const ctx = canvas.getContext('2d');
                    if (!ctx) return;

                    // Set canvas size to 400x400
                    canvas.width = 400;
                    canvas.height = 400;

                    // Calculate dimensions to maintain aspect ratio
                    const size = Math.min(img.width, img.height);
                    const startX = (img.width - size) / 2;
                    const startY = (img.height - size) / 2;

                    // Draw cropped image
                    ctx.drawImage(
                        img,
                        startX, startY, size, size,  // Source rectangle
                        0, 0, 400, 400               // Destination rectangle
                    );

                    // Convert canvas to blob
                    canvas.toBlob((blob) => {
                        if (blob) {
                            // Create a new File object with the blob
                            const croppedFile = new File([blob], 'avatar.png', { 
                                type: 'image/png',
                                lastModified: new Date().getTime()
                            });
                            setAvatar(croppedFile);
                            setPreviewUrl(canvas.toDataURL());
                        }
                    }, 'image/png', 0.9); // Add quality parameter
                };
                img.src = reader.result as string;
            };
            reader.readAsDataURL(file);
        }
    };

    const checkUsername = async (username: string) => {
        if (!username || username.length < 3) {
            setUsernameError('Username must be at least 3 characters long');
            setUsernameAvailable(false);
            return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
            setUsernameError('Username can only contain letters, numbers, hyphens, and underscores');
            setUsernameAvailable(false);
            return;
        }

        try {
            const response = await authApi.checkUsername(username);
            if (response.status === 'success') {
                if (response.data.available) {
                    setUsernameError(null);
                    setUsernameAvailable(true);
                } else {
                    setUsernameError('Username already taken');
                    setUsernameAvailable(false);
                }
            }
        } catch (error: any) {
            setUsernameError('Error checking username availability');
            setUsernameAvailable(false);
        }
    };

    const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setUserName(value);
        setUsernameError(null);
        setUsernameAvailable(null);
        
        if (value.length >= 3) {
            // Debounce the API call
            const timeoutId = setTimeout(() => {
                checkUsername(value);
            }, 500);
            
            return () => clearTimeout(timeoutId);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const formData = new FormData();
            // If "Other" is selected, use the custom job input
            const jobValue = selectedJob === 'Other' ? otherJob : selectedJob;
            formData.append('jobs', jobValue);
            formData.append('user_name', userName);
            
            if (avatar) {
                // Ensure the file is properly named and has the correct type
                const fileToUpload = new File([avatar], 'avatar.png', {
                    type: 'image/png',
                    lastModified: new Date().getTime()
                });
                formData.append('avatar', fileToUpload);
            }

            const response = await authApi.completeProfile(formData);
            console.log('Profile completion response:', response.data);

            if (response.data.status === 'success') {
                updateUser(response.data.data);
                onClose();
                window.location.reload();
            } else {
                setError(response.data.message || 'Failed to complete profile');
            }
        } catch (err: any) {
            console.error('Profile completion error:', err);
            setError(err.response?.data?.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    };

    // Prevent closing if profile is incomplete
    const handleClose = () => {
        if (!user?.profile_completed) {
            return;
        }
        onClose();
    };

    return (
        <Dialog 
            open={isOpen} 
            onClose={handleClose} 
            className="relative z-50"
        >
            <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
            
            <div className="fixed inset-0 flex items-center justify-center p-4">
                <Dialog.Panel className="mx-auto max-w-sm rounded bg-white p-6">
                    <Dialog.Title className="text-lg font-medium mb-4">
                        Complete Your Profile
                    </Dialog.Title>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                You are ?
                            </label>
                            <select
                                value={selectedJob}
                                onChange={(e) => setSelectedJob(e.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                required
                            >
                                <option value="">Select your job</option>
                                {JOB_OPTIONS.map((job) => (
                                    <option key={job} value={job}>
                                        {job}
                                    </option>
                                ))}
                            </select>

                            {selectedJob === 'Other' && (
                                <input
                                    type="text"
                                    value={otherJob}
                                    onChange={(e) => setOtherJob(e.target.value)}
                                    placeholder="Please specify your job"
                                    className="mt-2 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                                    required
                                />
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Username
                            </label>
                            <input
                                type="text"
                                value={userName}
                                onChange={handleUsernameChange}
                                placeholder="Enter your unique username"
                                className={`mt-1 block w-full rounded-md shadow-sm focus:ring-indigo-500 sm:text-sm ${
                                    usernameError ? 'border-red-300 focus:border-red-500' : 
                                    usernameAvailable ? 'border-green-300 focus:border-green-500' : 
                                    'border-gray-300 focus:border-indigo-500'
                                }`}
                                required
                            />
                            {usernameError && (
                                <p className="mt-1 text-xs text-red-500">{usernameError}</p>
                            )}
                            {usernameAvailable && (
                                <p className="mt-1 text-xs text-green-500">✓ Username available</p>
                            )}
                            <p className="mt-1 text-xs text-gray-500">
                                This will be used to create your unique profile URL
                            </p>
                        </div>

                        {/* <div>
                            <label className="block text-sm font-medium text-gray-700">
                                Profile Picture
                            </label>
                            <div className="mt-1 flex items-center space-x-4">
                                <div className="h-20 w-20 rounded-full overflow-hidden bg-gray-100">
                                    {previewUrl ? (
                                        <img
                                            src={previewUrl}
                                            alt="Preview"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center text-gray-400">
                                            No image
                                        </div>
                                    )}
                                </div>
                                <input
                                    type="file"
                                    accept=".png,.jpg,.jpeg"
                                    onChange={handleAvatarChange}
                                    className="block w-full text-sm text-gray-500
                                        file:mr-4 file:py-2 file:px-4
                                        file:rounded-md file:border-0
                                        file:text-sm file:font-semibold
                                        file:bg-indigo-50 file:text-indigo-700
                                        hover:file:bg-indigo-100"
                                />
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                                Accepted formats: PNG, JPG, JPEG (max 2MB)
                            </p>
                        </div> */}

                        {error && (
                            <div className="text-red-500 text-sm">{error}</div>
                        )}

                        <div className="flex justify-end space-x-3">
                            {user?.profile_completed && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={loading || (selectedJob === 'Other' && !otherJob) || !userName || !usernameAvailable}
                                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {loading ? 'Saving...' : 'Save Profile'}
                            </button>
                        </div>
                    </form>

                    {/* Hidden canvas for image processing */}
                    <canvas ref={canvasRef} style={{ display: 'none' }} />
                </Dialog.Panel>
            </div>
        </Dialog>
    );
} 