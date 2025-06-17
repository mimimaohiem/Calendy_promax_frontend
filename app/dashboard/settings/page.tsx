'use client';

import React, { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';
import { Dialog } from '@headlessui/react';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [jobs, setJobs] = useState(user?.jobs || '');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const [authProviders, setAuthProviders] = useState<any[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [tempPreviewUrl, setTempPreviewUrl] = useState<string | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file type
      if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
        setError('Please select a valid image file (PNG, JPG, or JPEG)');
        return;
      }

      // Check file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        setError('Image size should be less than 2MB');
        return;
      }

      // Create preview immediately
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempPreviewUrl(reader.result as string);
        setShowPreviewModal(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmPreview = () => {
    if (tempPreviewUrl) {
      setPreviewUrl(tempPreviewUrl);
      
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
            setAvatar(croppedFile);
          }
        }, 'image/png', 0.9);
      };
      img.src = tempPreviewUrl;
    }
    setShowPreviewModal(false);
  };

  const handleCancelPreview = () => {
    setTempPreviewUrl(null);
    setShowPreviewModal(false);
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
    setShowGooglePopup(false);
    loadUserData();
  };

  const loadUserData = async () => {
    try {
      const response = await authApi.getUser();
      if (response.status === 'success' && response.data) {
        updateUser(response.data);
        setAuthProviders(response.data.auth_providers || []);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
      setError('Failed to load user data');
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="mt-2 text-base text-white">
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
            <CardDescription className="text-gray-600">Manage your profile information and preferences</CardDescription>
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
                    <div className="h-24 w-24 rounded-full overflow-hidden bg-[#7C3AED]/10 flex items-center justify-center text-[#7C3AED] font-medium text-xl">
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
                      <p className="mt-2 text-sm text-gray-500">
                        JPG, JPEG or PNG. Max 2MB.
                      </p>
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

                <div className="pt-4">
                  <Button
                    type="submit"
                    className="btn btn-primary w-full sm:w-auto"
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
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
            <CardDescription className="text-gray-600">Manage your connected accounts and integrations</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-white flex items-center justify-center">
                    <svg className="w-6 h-6 text-[#4285F4]" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-900">Google Calendar</h3>
                    <p className="text-sm text-gray-500">Connect your Google Calendar to sync events</p>
                  </div>
                </div>
                <Button
                  onClick={() => setShowGooglePopup(true)}
                  className="btn btn-primary"
                >
                  {authProviders.includes('google') ? 'Reconnect' : 'Connect'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Avatar Preview Modal */}
      <Dialog
        open={showPreviewModal}
        onClose={handleCancelPreview}
        className="fixed inset-0 z-50 overflow-y-auto"
      >
        <div className="flex min-h-screen items-center justify-center p-4">
          <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-sm" />

          <div className="relative bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <Dialog.Title className="text-lg font-medium text-gray-900 mb-4">
              Preview Profile Picture
            </Dialog.Title>

            <div className="mb-6">
              {tempPreviewUrl && (
                <div className="relative aspect-square w-full max-w-[300px] mx-auto rounded-full overflow-hidden">
                  <img
                    src={tempPreviewUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            <div className="flex justify-end space-x-3">
              <Button
                onClick={handleCancelPreview}
                className="btn btn-secondary"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmPreview}
                className="btn btn-primary"
              >
                Confirm
              </Button>
            </div>
          </div>
        </div>
      </Dialog>

      {/* Google Link Popup */}
      {showGooglePopup && (
        <GoogleLinkPopup
          onSuccess={handleGoogleLinkSuccess}
          onClose={() => setShowGooglePopup(false)}
        />
      )}
    </div>
  );
} 