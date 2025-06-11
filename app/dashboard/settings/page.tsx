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
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-8">Settings</h1>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 text-green-600 p-4 rounded-md mb-6">
          {success}
        </div>
      )}

      <div className="grid gap-6">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
            <CardDescription>Manage your profile information</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Avatar Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Profile Picture
                  </label>
                  <div className="flex items-center space-x-4">
                    <div className="h-20 w-20 rounded-full overflow-hidden bg-blue-600 flex items-center justify-center text-white font-medium">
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
                        className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
                      >
                        Change
                      </label>
                      <p className="mt-1 text-xs text-gray-500">
                        JPG, JPEG or PNG. Max 2MB.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                    Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={user?.name}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    required
                  />
                </div>

                {/* Jobs */}
                <div>
                  <label htmlFor="jobs" className="block text-sm font-medium text-gray-700">
                    Job Title
                  </label>
                  <input
                    type="text"
                    id="jobs"
                    value={jobs}
                    placeholder={user?.jobs}
                    readOnly
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-50 text-gray-500 sm:text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {loading ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Connected Accounts */}
        <Card>
          <CardHeader>
            <CardTitle>Connected Accounts</CardTitle>
            <CardDescription>Manage your connected email accounts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {authProviders.map((provider) => (
                <div key={provider.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <div className="font-medium">{provider.provider}</div>
                    <div className="text-sm text-gray-500">{provider.email}</div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {provider.provider === 'local' ? 'Primary Account' : 'Connected Account'}
                  </div>
                </div>
              ))}

              <div className="mt-4">
                <Button
                  onClick={() => setShowGooglePopup(true)}
                  className="w-full sm:w-auto"
                >
                  Connect Google Account
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Hidden canvas for image processing */}
      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => setShowGooglePopup(false)}
          onSuccess={handleGoogleLinkSuccess}
        />
      )}

      {/* Image Preview Modal */}
      <Dialog
        open={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="mx-auto max-w-sm rounded bg-white p-6">
            <Dialog.Title className="text-lg font-medium mb-4">
              Preview Profile Picture
            </Dialog.Title>
            
            <div className="mb-4">
              {tempPreviewUrl && (
                <div className="w-48 h-48 mx-auto rounded-full overflow-hidden">
                  <img
                    src={tempPreviewUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <Button
                onClick={handleCancelPreview}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmPreview}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
              >
                Confirm
              </Button>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
} 