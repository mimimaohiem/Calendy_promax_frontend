'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';
import { Dialog } from '@headlessui/react';
import imageCompression from 'browser-image-compression';

export default function SettingsPage() {
  const { user, updateUser, loading: authLoading } = useAuth();
  console.log('SettingsPage: Initializing component. User from AuthContext:', user);
  const [name, setName] = useState(user?.name || '');
  const [jobs, setJobs] = useState(user?.jobs || '');
  const [userName, setUserName] = useState(user?.user_name || '');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user?.avatar ? `${process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '')}/assets/uploads/users/avatars/${user.avatar}` : null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const [authProviders, setAuthProviders] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [tempPreviewUrl, setTempPreviewUrl] = useState<string | null>(null);
  const [telegramChatId, setTelegramChatId] = useState(user?.telegram_chat_id || '');
  const [showTelegramInstructions, setShowTelegramInstructions] = useState(false);
  const [isGettingChatId, setIsGettingChatId] = useState(false);

  useEffect(() => {
    console.log('SettingsPage useEffect: User state changed to:', user);
    if (user) {
      setName(user.name || '');
      setJobs(user.jobs || '');
      setUserName(user.user_name || '');
      setTelegramChatId(user.telegram_chat_id || '');
      setPreviewUrl(user.avatar ? `${apiUrl}/assets/uploads/users/avatars/${user.avatar}` : null);
      setAuthProviders(user.auth_providers || []);
    }
  }, [user, apiUrl]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('handleAvatarChange: File selected:', file);
    if (file) {
      // Check file type
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        setError('Please select a valid image file (PNG, JPG, or JPEG)');
        return;
      }
      // Always resize to max 800px
      let processedFile = file;
      try {
        processedFile = await imageCompression(file, {
          maxSizeMB: 2,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        });
      } catch (err) {
        setError('Image compression failed');
        return;
      }
      // Check width/height after compression
      const img = new window.Image();
      img.onload = () => {
        if (img.width > 800 || img.height > 800) {
          setError('Image dimensions must be less than 800x800px');
          return;
        }
        setAvatar(processedFile);
        // Create preview
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(processedFile);
      };
      img.onerror = () => setError('Invalid image file');
      img.src = URL.createObjectURL(processedFile);
    }
  };

  const handleConfirmPreview = () => {
    console.log('handleConfirmPreview: tempPreviewUrl', tempPreviewUrl);
    if (tempPreviewUrl) {
      setPreviewUrl(tempPreviewUrl);
      console.log('setPreviewUrl after confirm:', tempPreviewUrl);
      
      // Process image for upload
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = 400;
        canvas.height = 400;

        const size = Math.min(img.width, img.height);
        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;

        ctx.drawImage(
          img,
          startX, startY, size, size,
          0, 0, 400, 400
        );

        canvas.toBlob((blob) => {
          if (blob) {
            const croppedFile = new File([blob], 'avatar.png', {
              type: 'image/png',
              lastModified: new Date().getTime()
            });
            console.log('Cropped file created:', croppedFile);
            setAvatar(croppedFile);
          }
        }, 'image/png', 0.9);
      };
      img.src = tempPreviewUrl;
    }
    setShowPreviewModal(false);
  };

  const handleCancelPreview = () => {
    console.log('handleCancelPreview');
    setTempPreviewUrl(null);
    setShowPreviewModal(false);
  };

  const handleGetChatId = () => {
    setIsGettingChatId(true);
    
    // Tạo deep link để mở Telegram bot
    const botUsername = 'LiblotBot';
    const deepLink = `https://t.me/${botUsername}?start`;
    
    // Mở Telegram
    window.open(deepLink, '_blank');
    
    // Hiển thị hướng dẫn
    setShowTelegramInstructions(true);
    
    // Tự động ẩn loading sau 3 giây
    setTimeout(() => {
      setIsGettingChatId(false);
    }, 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('jobs', jobs);
      formData.append('user_name', userName);
      
      if (telegramChatId) {
        formData.append('telegram_chat_id', telegramChatId);
      }
      
      if (avatar) {
        formData.append('avatar', avatar);
      }

      const response = await authApi.updateProfile(formData);
      console.log('Profile update response:', response.data);

      if (response.data.status === 'success') {
        updateUser(response.data.data);
        setSuccess('Profile updated successfully');
        window.location.reload();
      } else {
        setError(response.data.message || 'Failed to update profile');
      }
    } catch (err: any) {
      console.error('Profile update error:', err);
      setError(err.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLinkSuccess = () => {
    console.log('handleGoogleLinkSuccess');
    setShowGooglePopup(false);
    loadUserData();
  };

  const loadUserData = async () => {
    console.log('loadUserData: Fetching user data');
    try {
      const response = await authApi.getUser();
      if (response.status === 'success' && response.data) {
        console.log('loadUserData: User data fetched successfully:', response.data);
        updateUser(response.data);
        setAuthProviders(response.data.auth_providers || []);
      }
    } catch (error) {
      console.error('loadUserData: Failed to load user data:', error);
      setError('Failed to load user data');
    }
  };

  if (loading || authLoading) {
    return (
      

      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-black">Settings</h1>
        <p className="mt-2 text-base text-gray-600">
          Manage your account settings and preferences
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 border border-red-200">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-4 border border-green-200">
          <div className="text-sm text-green-700">{success}</div>
        </div>
      )}

      <div className="grid gap-8">
        {/* Profile Settings */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-gray-200 bg-gray-50/50">
            <CardTitle className="text-xl font-semibold text-gray-900">Profile Settings</CardTitle>
            <CardDescription className="text-base text-gray-600">Manage your profile information and preferences</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Avatar Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Profile Picture
                  </label>
                  <div className="flex items-center space-x-6">
                    <div className="h-24 w-24 rounded-full overflow-hidden bg-[#00223E]/10 flex items-center justify-center text-[#00223E] font-medium text-xl">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={name}
                          className="h-full w-full object-cover"
                        />
                      ) : user?.avatar ? (
                        <img
                          src={`${apiUrl}/assets/uploads/users/avatars/${user.avatar}`}
                          alt={user.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <input
                        type="file"
                        onChange={handleAvatarChange}
                        accept="image/jpeg,image/jpg,image/png"
                        className="hidden"
                        id="avatar-upload"
                      />
                      <label
                        htmlFor="avatar-upload"
                        className="btn btn-secondary"
                      >
                        Change Photo
                      </label>
                      {/* <p className="mt-2 text-sm text-gray-500">
                        PNG, JPEG, JPG.
                      </p> */}
                    </div>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={user?.name}
                    className="input"
                    required
                  />
                </div>

                {/* Jobs */}
                <div>
                  <label htmlFor="jobs" className="block text-sm font-medium text-gray-700 mb-1">
                    Job Title
                  </label>
                  <input
                    type="text"
                    id="jobs"
                    value={jobs}
                    onChange={(e) => setJobs(e.target.value)}
                    placeholder={user?.jobs}
                    className="input"
                    readOnly
                  />
                </div>

                {/* Username */}
                <div>
                  <label htmlFor="userName" className="block text-sm font-medium text-gray-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    id="userName"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder={user?.user_name}
                    className="input"
                    required
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    This will be used to create your unique profile URL
                  </p>
                </div>

                {/* Telegram Connection - COMMENTED OUT - Now using group notifications */}
                {/* <div>
                  <label htmlFor="telegramChatId" className="block text-sm font-medium text-gray-700 mb-1">
                    Telegram Chat ID
                  </label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      id="telegramChatId"
                      value={telegramChatId}
                      onChange={(e) => setTelegramChatId(e.target.value)}
                      placeholder="Enter your Telegram Chat ID"
                      className="input"
                    />
                    <div className="flex items-center space-x-4">
                      <button
                        type="button"
                        onClick={() => setShowTelegramInstructions(!showTelegramInstructions)}
                        className="text-sm text-blue-600 hover:text-blue-800 underline"
                      >
                        {showTelegramInstructions ? 'Hide' : 'How to get Telegram Chat ID?'}
                      </button>
                      
                      <button
                        type="button"
                        onClick={handleGetChatId}
                        disabled={isGettingChatId}
                        className="text-sm text-green-600 hover:text-green-800 underline font-medium disabled:opacity-50"
                      >
                        {isGettingChatId ? '⏳ Opening Telegram...' : '🤖 Get Chat ID Automatically'}
                      </button>
                    </div>
                  </div>
                  
                  {showTelegramInstructions && (
                    <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">📱 How to get your Telegram Chat ID:</h4>
                      
                      <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded">
                        <h5 className="font-medium text-green-900 mb-1">🚀 Quick Method (Recommended):</h5>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-green-800">
                          <li>Click the <strong>"🤖 Get Chat ID Automatically"</strong> button above</li>
                          <li>Telegram will open automatically with @LiblotBot</li>
                          <li><strong>Type "/start"</strong> in the chat and send it</li>
                          <li>Bot will reply with your Chat ID</li>
                          <li>Copy the Chat ID and paste it in the field above</li>
                        </ol>
                      </div>

                      <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded">
                        <h5 className="font-medium text-blue-900 mb-1">📱 Manual Method:</h5>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                          <li>Open Telegram app on your phone or computer</li>
                          <li>Search for <strong>@LiblotBot</strong> and start a chat</li>
                          <li>Send <strong>/start</strong> to the bot</li>
                          <li>The bot will reply with your Chat ID (a number like 123456789)</li>
                          <li>Copy that number and paste it in the field above</li>
                        </ol>
                      </div>

                      <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                        <strong>💡 Why do we need this?</strong><br/>
                        This allows us to send you instant notifications when someone books your events, so you can quickly confirm or reject bookings.
                      </div>
                    </div>
                  )}
                  
                  {telegramChatId && (
                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-800">
                      ✅ Telegram connected! You'll receive booking notifications.
                    </div>
                  )}
                </div> */}

                {/* Save Button */}
                <div>
                  <Button
                    type="submit"
                    className="btn btn-primary px-6 py-3 whitespace-nowrap"
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Connected Accounts */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-gray-200 bg-gray-50/50">
            <CardTitle className="text-xl font-semibold text-gray-900">Connected Accounts</CardTitle>
            <CardDescription className="text-base text-gray-600">Manage your linked social accounts</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-gray-200 last:border-b-0">
                <div className="flex items-center space-x-3">
                  <svg className="w-6 h-6 text-gray-700" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  <span className="text-gray-900 font-medium">Google Calendar</span>
                </div>
                {user?.auth_providers?.some(p => p.provider === 'google') ? (
                  <span className="text-green-600 text-sm font-medium">Connected</span>
                ) : (
                  <Button
                    onClick={() => setShowGooglePopup(true)}
                    className="btn btn-primary py-2 px-4 text-sm"
                  >
                    Connect
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Avatar Preview Modal */}
      <Dialog open={showPreviewModal} onClose={handleCancelPreview} className="relative z-50">
        <div className="fixed inset-0 bg-black/50" aria-hidden="true" />

        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <Dialog.Title className="text-lg font-medium text-gray-900 mb-4">Crop Profile Picture</Dialog.Title>
            <div className="flex justify-center mb-4">
              <canvas ref={canvasRef} className="max-w-full h-auto border border-gray-200 rounded-lg" style={{ maxWidth: '200px', maxHeight: '200px' }}></canvas>
            </div>
            <p className="text-sm text-gray-500 mb-6 text-center">Adjust the image to fit the square crop area.</p>
            <div className="flex space-x-4 justify-end">
              <Button onClick={handleCancelPreview} className="btn btn-secondary py-2 px-4">Cancel</Button>
              <Button onClick={handleConfirmPreview} className="btn btn-primary py-2 px-4">Confirm Crop</Button>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* Google Link Popup - Conditionally rendered */}
      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => setShowGooglePopup(false)}
          onSuccess={handleGoogleLinkSuccess}
        />
      )}
    </div>
  );
} 