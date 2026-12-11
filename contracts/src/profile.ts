export type skill_level = 'beginner' | 'intermediate' | 'advanced';
export type activity_type = 'training' | 'friendly game' | 'sparring';
export type partner_type = 'partner' | 'group' | 'either';

// one sport a profile plays, as sent when saving the profile
export interface profile_sport_update {
  sportId: string;
  skillLevel: skill_level;
  activityType: activity_type;
  partnerType?: partner_type;
}

export interface profile_sport extends Required<profile_sport_update> {
  sportName: string;
}

// editable profile fields, with null location values representing cleared fields
// sending sports replaces the whole list, and leaving it out keeps the current list
export interface profile_update {
  display_name: string;
  bio: string;
  city: string | null;
  region: string | null;
  country_code: string | null;
  sports?: profile_sport_update[];
}

// json carries timestamps as iso 8601 strings, while database records use date objects
// lists such as friends and matches return profiles without their sports
export interface profile_summary extends Omit<profile_update, 'sports'> {
  id: string;
  points: number;
  created_at: string;
  updated_at: string;
}

// GET /me and GET /users/:id include the sports the profile plays
export interface profile_response extends profile_summary {
  sports: profile_sport[];
}
