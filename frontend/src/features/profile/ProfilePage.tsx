
import { useEffect, useState } from 'react';
import {
  MapPin,
  UserRound,
  Pencil,
  Save,
  X,
  LoaderCircle,
} from 'lucide-react';

import type {
  profile_response,
  profile_update,
} from '@solo101/contracts';

import {
  getProfileById,
  updateProfile,
} from '../../services/mock/profileService';

export default function ProfilePage() {
  const [profile, setProfile] = useState<profile_response | null>(null);
  const [formData, setFormData] = useState<profile_update>({
    display_name: '',
    bio: '',
    city: null,
    region: null,
    country_code: null,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load the current user's profile.
  useEffect(() => {
    async function loadProfile() {
      try {
        const result = await getProfileById('user-001');

        if (!result) {
          setError('Could not find your profile.');
          return;
        }

        setProfile(result);

        setFormData({
          display_name: result.display_name,
          bio: result.bio,
          city: result.city,
          region: result.region,
          country_code: result.country_code,
        });
      } catch {
        setError('Something went wrong while loading your profile.');
      } finally {
        setIsLoading(false);
      }
    }

    void loadProfile();
  }, []);

  // Update an individual form field.
  function handleChange(
    field: keyof profile_update,
    value: string,
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value || null,
    }));
  }

  // Save the profile changes.
  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!formData.display_name.trim()) {
      setError('Display name cannot be empty.');
      return;
    }

    if (!profile) return;

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const updated = await updateProfile(profile.id, {
        ...formData,
        display_name: formData.display_name.trim(),
        bio: formData.bio.trim(),
      });

      if (!updated) {
        setError('Unable to update your profile.');
        return;
      }

      setProfile(updated);
      setFormData({
        display_name: updated.display_name,
        bio: updated.bio,
        city: updated.city,
        region: updated.region,
        country_code: updated.country_code,
      });

      setIsEditing(false);
      setSuccess('Your profile has been updated successfully.');
    } catch {
      setError('Something went wrong while saving your profile.');
    } finally {
      setIsSaving(false);
    }
  }

  // Cancel editing and restore the saved values.
  function handleCancel() {
    if (!profile) return;

    setFormData({
      display_name: profile.display_name,
      bio: profile.bio,
      city: profile.city,
      region: profile.region,
      country_code: profile.country_code,
    });

    setIsEditing(false);
    setError('');
    setSuccess('');
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">
          Loading profile...
        </span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-medium">Unable to load profile</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {error || 'Please try again later.'}
        </p>
      </div>
    );
  }

  const initials = profile.display_name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const location = [
    profile.city,
    profile.region,
    profile.country_code,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold">My Profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your personal information.
          </p>
        </div>

        {!isEditing && (
          <button
            onClick={() => {
              setIsEditing(true);
              setSuccess('');
              setError('');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Pencil className="h-4 w-4" />
            Edit Profile
          </button>
        )}
      </div>

      {/* Feedback messages */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400"
        >
          {success}
        </div>
      )}

      {/* Profile information */}
      <div className="overflow-hidden rounded-xl border bg-card">

        {/* Profile header */}
        <div className="flex flex-col items-center gap-4 border-b p-6 sm:flex-row sm:p-8">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl font-bold text-primary">
            {initials || <UserRound className="h-8 w-8" />}
          </div>

          <div className="text-center sm:text-left">
            <h3 className="text-xl font-bold">
              {profile.display_name}
            </h3>

            <p className="mt-1 flex items-center justify-center gap-1 text-sm text-muted-foreground sm:justify-start">
              <MapPin className="h-4 w-4" />
              {location || 'Location not provided'}
            </p>
          </div>
        </div>

        {/* Profile details */}
        <form onSubmit={handleSave} className="space-y-6 p-6 sm:p-8">

          <div className="space-y-2">
            <label
              htmlFor="display_name"
              className="text-sm font-medium"
            >
              Display Name
            </label>

            <input
              id="display_name"
              type="text"
              value={formData.display_name}
              onChange={(event) =>
                handleChange('display_name', event.target.value)
              }
              disabled={!isEditing}
              required
              maxLength={100}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="bio"
              className="text-sm font-medium"
            >
              About Me
            </label>

            <textarea
              id="bio"
              value={formData.bio}
              onChange={(event) =>
                handleChange('bio', event.target.value)
              }
              disabled={!isEditing}
              rows={4}
              maxLength={500}
              placeholder="Tell others a little about yourself..."
              className="w-full resize-none rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
            />
            {isEditing && (
              <p className="text-right text-xs text-muted-foreground">
                {formData.bio.length}/500 characters
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="city" className="text-sm font-medium">
                City
              </label>

              <input
                id="city"
                type="text"
                value={formData.city ?? ''}
                onChange={(event) =>
                  handleChange('city', event.target.value)
                }
                disabled={!isEditing}
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="region" className="text-sm font-medium">
                Province / Region
              </label>

              <input
                id="region"
                type="text"
                value={formData.region ?? ''}
                onChange={(event) =>
                  handleChange('region', event.target.value)
                }
                disabled={!isEditing}
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="country_code"
                className="text-sm font-medium"
              >
                Country Code
              </label>

              <input
                id="country_code"
                type="text"
                value={formData.country_code ?? ''}
                onChange={(event) =>
                  handleChange('country_code', event.target.value.toUpperCase())
                }
                disabled={!isEditing}
                maxLength={2}
                placeholder="CA"
                className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm uppercase outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-70"
              />
            </div>
          </div>

          {/* Form actions */}
          {isEditing && (
            <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-accent disabled:opacity-50"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Account information */}
      <div className="rounded-xl border bg-card p-5">
        <h3 className="font-semibold">Account Information</h3>

        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Account ID</p>
            <p className="mt-1 font-medium">{profile.id}</p>
          </div>

          <div>
            <p className="text-muted-foreground">Member Since</p>
            <p className="mt-1 font-medium">
              {new Date(profile.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
