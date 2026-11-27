import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { authApi } from '../../../api/auth';
import { getApiErrorMessage } from '../../../api/client';
import { Button } from '../../../components/Button/Button';
import { ErrorMessage } from '../../../components/ErrorMessage/ErrorMessage';
import './AccountSettings.css';

export function DashboardAccountSettings() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [city, setCity] = useState(user?.city || '');
  const [emailNotifications, setEmailNotifications] = useState(user?.email_notifications ?? true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhoneNumber(user.phone_number || '');
      setCity(user.city || '');
      setEmailNotifications(user.email_notifications ?? true);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrMsg(null);
    try {
      await authApi.updateProfile({
        full_name: fullName,
        phone_number: phoneNumber,
        city,
        email_notifications: emailNotifications,
      });
      await refreshUser();
      setSavedMsg('Account settings updated successfully.');
    } catch (err) {
      setErrMsg(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="dash-section">
      {savedMsg && <div className="dash-alert-banner dash-alert-banner--success">{savedMsg}</div>}
      {errMsg && <ErrorMessage message={errMsg} />}

      <div className="dash-panel space-y-4 max-w-2xl">
        <h2 className="dash-panel__title">Account Information</h2>
        <div className="dash-form-grid">
          <div>
            <label className="dash-field-label">Email Address</label>
            <input type="email" value={user?.email || ''} disabled className="dash-input w-full opacity-70" />
          </div>
          <div>
            <label className="dash-field-label">Role</label>
            <input type="text" value={user?.role || ''} disabled className="dash-input w-full opacity-70" />
          </div>
          <div>
            <label className="dash-field-label">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">Phone Number</label>
            <input
              type="text"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="dash-input w-full"
            />
          </div>
          <div>
            <label className="dash-field-label">City / Municipality</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="dash-input w-full"
            />
          </div>
          <div className="flex items-center pt-6 text-xs font-bold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
              />
              Receive Email Notifications
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" isLoading={saving}>
            Save Account Settings
          </Button>
        </div>
      </div>
    </form>
  );
}

