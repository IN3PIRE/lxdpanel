import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  UserCircleIcon,
  EnvelopeIcon,
  LockClosedIcon,
  SunIcon,
  MoonIcon,
  BellIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import api from '@/utils/api';

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const [isDark, setIsDark] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const theme = localStorage.getItem('theme');
    setIsDark(theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches));
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({ username: user.username, email: user.email });
    }
  }, [user]);

  const toggleTheme = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    localStorage.setItem('theme', newDark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', newDark);
    toast.success(`Theme switched to ${newDark ? 'dark' : 'light'} mode`);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProfileLoading(true);
    try {
      const { data } = await api.put('/auth/profile', {
        username: profileForm.username,
      });
      setUser(data);
      toast.success('Profile updated successfully');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update profile';
      toast.error(message);
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: Record<string, string> = {};
    if (!passwordForm.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }
    if (!passwordForm.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordForm.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setPasswordErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    setIsPasswordLoading(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed successfully');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to change password';
      toast.error(message);
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
          Settings
        </h1>
        <p className="text-surface-500 dark:text-surface-400 mt-1">
          Manage your account settings and preferences
        </p>
      </div>

      <Card header={
        <div className="flex items-center gap-2">
          <UserCircleIcon className="w-5 h-5 text-primary-500" />
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Profile</h2>
        </div>
      }>
        <form onSubmit={handleProfileUpdate} className="space-y-4">
          <Input
            label="Username"
            placeholder="Your username"
            value={profileForm.username}
            onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
            icon={<UserCircleIcon className="w-4 h-4" />}
          />
          <Input
            label="Email"
            type="email"
            placeholder="Your email"
            value={profileForm.email}
            disabled
            icon={<EnvelopeIcon className="w-4 h-4" />}
          />
          <div className="flex justify-end">
            <Button type="submit" isLoading={isProfileLoading}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <Card header={
        <div className="flex items-center gap-2">
          <LockClosedIcon className="w-5 h-5 text-primary-500" />
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Change Password</h2>
        </div>
      }>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            placeholder="Enter current password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            error={passwordErrors.currentPassword}
            icon={<LockClosedIcon className="w-4 h-4" />}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="At least 8 characters"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            error={passwordErrors.newPassword}
            icon={<LockClosedIcon className="w-4 h-4" />}
          />
          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Repeat new password"
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            error={passwordErrors.confirmPassword}
            icon={<LockClosedIcon className="w-4 h-4" />}
          />
          <div className="flex justify-end">
            <Button type="submit" isLoading={isPasswordLoading}>
              Change Password
            </Button>
          </div>
        </form>
      </Card>

      <Card header={
        <div className="flex items-center gap-2">
          {isDark ? (
            <MoonIcon className="w-5 h-5 text-primary-500" />
          ) : (
            <SunIcon className="w-5 h-5 text-primary-500" />
          )}
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Appearance</h2>
        </div>
      }>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100">Theme</p>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
              Switch between light and dark mode
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isDark ? 'bg-primary-600' : 'bg-surface-300'
            }`}
            role="switch"
            aria-checked={isDark}
          >
            <span
              className={`inline-flex items-center justify-center h-4 w-4 transform rounded-full bg-white transition-transform ${
                isDark ? 'translate-x-6' : 'translate-x-1'
              }`}
            >
              {isDark ? (
                <MoonIcon className="w-3 h-3 text-surface-800" />
              ) : (
                <SunIcon className="w-3 h-3 text-yellow-500" />
              )}
            </span>
          </button>
        </div>
      </Card>

      <Card header={
        <div className="flex items-center gap-2">
          <BellIcon className="w-5 h-5 text-primary-500" />
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Notifications</h2>
        </div>
      }>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-900 dark:text-surface-100">Email Notifications</p>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                Receive notifications about container events via email
              </p>
            </div>
            <div className="w-11 h-6 rounded-full bg-surface-200 dark:bg-surface-700 flex items-center justify-center text-xs text-surface-400">
              <span className="text-xs text-surface-500 dark:text-surface-500">Soon</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-surface-900 dark:text-surface-100">Container Alerts</p>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                Get alerts when containers change state
              </p>
            </div>
            <div className="w-11 h-6 rounded-full bg-surface-200 dark:bg-surface-700 flex items-center justify-center text-xs text-surface-400">
              <span className="text-xs text-surface-500 dark:text-surface-500">Soon</span>
            </div>
          </div>
        </div>
      </Card>

      <Card header={
        <div className="flex items-center gap-2">
          <ArrowRightOnRectangleIcon className="w-5 h-5 text-red-500" />
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Danger Zone</h2>
        </div>
      }>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100">Sign out</p>
            <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
              Sign out of your account on this device
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>
      </Card>
    </div>
  );
}
