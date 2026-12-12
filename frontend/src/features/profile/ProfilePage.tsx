import { useEffect, useState } from 'react';
import {
  MapPin,
  UserRound,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
  LoaderCircle,
} from 'lucide-react';

import type {
  activity_type,
  partner_type,
  profile_response,
  profile_sport_update,
  skill_level,
} from '@solo101/contracts';

import { api_error, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

interface sport {
  sportId: string;
  sportName: string;
}

type sport_row = Required<profile_sport_update>;

// text fields stay strings while editing, empty ones are sent as null
interface form_state {
  display_name: string;
  bio: string;
  city: string;
  region: string;
  country_code: string;
  sports: sport_row[];
}

const skill_options: Record<skill_level, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

const activity_options: Record<activity_type, string> = {
  training: 'Training',
  'friendly game': 'Friendly game',
  sparring: 'Sparring',
};

const partner_options: Record<partner_type, string> = {
  partner: 'One partner',
  group: 'Group',
  either: 'Either',
};

function to_form(profile: profile_response): form_state {
  return {
    display_name: profile.display_name,
    bio: profile.bio,
    city: profile.city ?? '',
    region: profile.region ?? '',
    country_code: profile.country_code ?? '',
    sports: profile.sports.map(({ sportId, skillLevel, activityType, partnerType }) => ({
      sportId, skillLevel, activityType, partnerType,
    })),
  };
}

function OptionSelect<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <Select items={options} value={value} onValueChange={(next) => next && onChange(next as T)}>
      <SelectTrigger aria-label={label} className="h-10! w-full bg-background px-3">
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {(Object.keys(options) as T[]).map((option) => (
          <SelectItem key={option} value={option}>{options[option]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function ProfilePage() {
  const api = useApi();
  const { user_name } = useAuth();
  const [profile, setProfile] = useState<profile_response | null>(null);
  const [sports, setSports] = useState<sport[]>([]);
  const [formData, setFormData] = useState<form_state>({
    display_name: user_name ?? '',
    bio: '',
    city: '',
    region: '',
    country_code: '',
    sports: [],
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [newSportName, setNewSportName] = useState('');
  const [isCreatingSport, setIsCreatingSport] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // a 404 from /me means this user has not created a profile yet
  useEffect(() => {
    const me = api<profile_response>('/me').catch((cause: unknown) => {
      if (cause instanceof api_error && cause.status === 404) return null;
      throw cause;
    });

    Promise.all([me, api<sport[]>('/sports')])
      .then(([result, sportList]) => {
        setSports(sportList);
        if (result) {
          setProfile(result);
          setFormData(to_form(result));
        } else {
          setIsEditing(true);
        }
      })
      .catch(() => setLoadError('Something went wrong while loading your profile.'))
      .finally(() => setIsLoading(false));
  }, [api]);

  function handleChange(field: Exclude<keyof form_state, 'sports'>, value: string) {
    setFormData((current) => ({ ...current, [field]: value }));
  }

  function updateSport(index: number, changes: Partial<sport_row>) {
    setFormData((current) => ({
      ...current,
      sports: current.sports.map((row, i) => (i === index ? { ...row, ...changes } : row)),
    }));
  }

  function addSport(sportId: string) {
    setFormData((current) => {
      if (current.sports.length >= 20 || current.sports.some((row) => row.sportId === sportId)) return current;
      const row: sport_row = { sportId, skillLevel: 'beginner', activityType: 'training', partnerType: 'either' };
      return { ...current, sports: [...current.sports, row] };
    });
  }

  async function createSport() {
    const sportName = newSportName.trim();
    if (!sportName || isCreatingSport || formData.sports.length >= 20) return;
    setIsCreatingSport(true);
    setError('');
    try {
      const sport = await api<sport>('/sports', { method: 'POST', body: JSON.stringify({ sportName }) });
      setSports((current) => current.some((item) => item.sportId === sport.sportId)
        ? current
        : [...current, sport].sort((first, second) => first.sportName.localeCompare(second.sportName)));
      addSport(sport.sportId);
      setNewSportName('');
    } catch (cause) {
      setError(cause instanceof api_error ? cause.message : 'Could not create your sport.');
    } finally {
      setIsCreatingSport(false);
    }
  }

  function removeSport(index: number) {
    setFormData((current) => ({
      ...current,
      sports: current.sports.filter((_row, i) => i !== index),
    }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreatingSport) return;

    const display_name = formData.display_name.trim();
    const country_code = formData.country_code.trim();
    if (!display_name) {
      setError('Display name cannot be empty.');
      return;
    }
    if (country_code && !/^[A-Z]{2}$/.test(country_code)) {
      setError('Country code must be two letters, such as CA.');
      return;
    }

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const updated = await api<profile_response>('/me', {
        method: 'PUT',
        body: JSON.stringify({
          display_name,
          bio: formData.bio.trim(),
          city: formData.city.trim() || null,
          region: formData.region.trim() || null,
          country_code: country_code || null,
          sports: formData.sports,
        }),
      });

      setSuccess(profile ? 'Your profile has been updated successfully.' : 'Your profile has been created.');
      setProfile(updated);
      setFormData(to_form(updated));
      setIsEditing(false);
    } catch (cause) {
      setError(cause instanceof api_error
        ? `Could not save your profile: ${cause.message}.`
        : 'Something went wrong while saving your profile.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    if (!profile) return;
    setFormData(to_form(profile));
    setIsEditing(false);
    setNewSportName('');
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

  if (loadError) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-medium">Unable to load profile</p>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  const name = profile?.display_name ?? formData.display_name;
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const location = profile
    ? [profile.city, profile.region, profile.country_code].filter(Boolean).join(', ')
    : '';

  const sportNames = Object.fromEntries(sports.map((item) => [item.sportId, item.sportName]));
  const nextSport = sports.find((item) => !formData.sports.some((row) => row.sportId === item.sportId));

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold">{profile ? 'My Profile' : 'Create Your Profile'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile
              ? 'Manage your personal information.'
              : 'Tell others who you are and which sports you play.'}
          </p>
        </div>

        {profile && !isEditing && (
          <Button
            size="lg"
            onClick={() => {
              setIsEditing(true);
              setSuccess('');
              setError('');
            }}
            className="px-4"
          >
            <Pencil className="h-4 w-4" />
            Edit Profile
          </Button>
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
              {name || 'New player'}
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
            <Label htmlFor="display_name">Display Name</Label>

            <Input
              id="display_name"
              type="text"
              value={formData.display_name}
              onChange={(event) =>
                handleChange('display_name', event.target.value)
              }
              disabled={!isEditing}
              required
              maxLength={80}
              className="h-10 bg-background"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio">About Me</Label>

            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(event) =>
                handleChange('bio', event.target.value)
              }
              disabled={!isEditing}
              rows={4}
              maxLength={500}
              placeholder="Tell others a little about yourself..."
              className="resize-none bg-background"
            />
            {isEditing && (
              <p className="text-right text-xs text-muted-foreground">
                {formData.bio.length}/500 characters
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>

              <Input
                id="city"
                type="text"
                value={formData.city}
                onChange={(event) =>
                  handleChange('city', event.target.value)
                }
                disabled={!isEditing}
                maxLength={100}
                className="h-10 bg-background"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="region">Province / Region</Label>

              <Input
                id="region"
                type="text"
                value={formData.region}
                onChange={(event) =>
                  handleChange('region', event.target.value)
                }
                disabled={!isEditing}
                maxLength={100}
                className="h-10 bg-background"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="country_code">Country Code</Label>

              <Input
                id="country_code"
                type="text"
                value={formData.country_code}
                onChange={(event) =>
                  handleChange('country_code', event.target.value.toUpperCase())
                }
                disabled={!isEditing}
                maxLength={2}
                placeholder="CA"
                className="h-10 bg-background uppercase"
              />
            </div>
          </div>

          {/* Sports */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Label>Sports</Label>
              {isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => nextSport && addSport(nextSport.sportId)}
                  disabled={!nextSport || formData.sports.length >= 20 || isCreatingSport}
                >
                  <Plus className="h-4 w-4" />
                  Add sport
                </Button>
              )}
            </div>

            {isEditing && formData.sports.length < 20 && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-48 flex-1 space-y-1.5">
                  <Label htmlFor="new-sport">Sport missing from the list?</Label>
                  <Input
                    id="new-sport"
                    placeholder="Sport name"
                    maxLength={100}
                    value={newSportName}
                    onChange={(event) => setNewSportName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        void createSport();
                      }
                    }}
                  />
                </div>
                <Button type="button" variant="outline" disabled={!newSportName.trim() || isCreatingSport} onClick={() => void createSport()}>
                  {isCreatingSport ? 'Adding...' : 'Add custom sport'}
                </Button>
              </div>
            )}

            {formData.sports.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {isEditing ? 'Add the sports you play so others can find you.' : 'No sports added yet.'}
              </p>
            )}

            {!isEditing && formData.sports.map((row) => (
              <div key={row.sportId} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
                <span className="mr-2 font-medium">{sportNames[row.sportId] ?? 'Unknown sport'}</span>
                <Badge variant="secondary">{skill_options[row.skillLevel]}</Badge>
                <Badge variant="secondary">{activity_options[row.activityType]}</Badge>
                <Badge variant="secondary">{partner_options[row.partnerType]}</Badge>
              </div>
            ))}

            {isEditing && formData.sports.map((row, index) => {
              // a sport can only be listed once
              const choices = sports.filter((item) =>
                item.sportId === row.sportId || !formData.sports.some((other) => other.sportId === item.sportId));
              return (
                <div key={index} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
                  <OptionSelect
                    label="Sport"
                    value={row.sportId}
                    options={Object.fromEntries(choices.map((item) => [item.sportId, item.sportName]))}
                    onChange={(sportId) => updateSport(index, { sportId })}
                  />
                  <OptionSelect
                    label="Skill level"
                    value={row.skillLevel}
                    options={skill_options}
                    onChange={(skillLevel) => updateSport(index, { skillLevel })}
                  />
                  <OptionSelect
                    label="Activity type"
                    value={row.activityType}
                    options={activity_options}
                    onChange={(activityType) => updateSport(index, { activityType })}
                  />
                  <OptionSelect
                    label="Partner type"
                    value={row.partnerType}
                    options={partner_options}
                    onChange={(partnerType) => updateSport(index, { partnerType })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Remove sport"
                    onClick={() => removeSport(index)}
                    className="h-10 w-10 justify-self-end"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>

          {/* Form actions */}
          {isEditing && (
            <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
              {profile && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleCancel}
                  disabled={isSaving || isCreatingSport}
                  className="px-4"
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
              )}

              <Button type="submit" size="lg" disabled={isSaving || isCreatingSport} className="px-4">
                {isSaving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSaving ? 'Saving...' : profile ? 'Save Changes' : 'Create Profile'}
              </Button>
            </div>
          )}
        </form>
      </div>

      {/* Account information */}
      {profile && (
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
      )}
    </div>
  );
}
