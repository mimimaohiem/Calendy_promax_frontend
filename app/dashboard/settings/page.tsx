'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { authApi } from '@/lib/api';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/common';
import { Loading } from '@/components/common';
import GoogleLinkPopup from '@/components/dashboard/GoogleLinkPopup';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showGooglePopup, setShowGooglePopup] = useState(false);
  const [authProviders, setAuthProviders] = useState<any[]>([]);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setIsLoading(true);
      const response = await authApi.getUser();
      if (response.status === 'success' && response.data) {
        updateUser(response.data);
        setAuthProviders(response.data.auth_providers || []);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
      setError('Failed to load user data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLinkSuccess = () => {
    setShowGooglePopup(false);
    loadUserData();
  };

  if (isLoading) {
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
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <div className="mt-1 text-gray-900">{user?.name}</div>
              </div>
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

      {showGooglePopup && (
        <GoogleLinkPopup
          onClose={() => setShowGooglePopup(false)}
          onSuccess={handleGoogleLinkSuccess}
        />
      )}
    </div>
  );
} 