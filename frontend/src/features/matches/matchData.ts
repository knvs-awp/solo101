export interface PartnerSport {
  sport: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface SuggestedPartner {
  id: string;
  name: string;
  bio: string;
  city: string;
  region: string;
  country_code: string;
  sports: PartnerSport[];
}

export const suggestedPartners: SuggestedPartner[] = [
  {
    id: 'partner-001',
    name: 'Alex Morgan',
    bio: 'Enjoy playing basketball and staying active. Always looking for new people to play with!',
    city: 'Toronto',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Basketball', skillLevel: 'Intermediate' },
      { sport: 'Soccer', skillLevel: 'Beginner' },
    ],
  },
  {
    id: 'partner-002',
    name: 'Jordan Lee',
    bio: 'Casual tennis player who enjoys friendly matches and improving my game.',
    city: 'Toronto',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Tennis', skillLevel: 'Beginner' },
      { sport: 'Badminton', skillLevel: 'Intermediate' },
    ],
  },
  {
    id: 'partner-003',
    name: 'Taylor Smith',
    bio: 'Competitive soccer player. Interested in finding people for regular games.',
    city: 'Mississauga',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Soccer', skillLevel: 'Advanced' },
      { sport: 'Basketball', skillLevel: 'Intermediate' },
    ],
  },
  {
    id: 'partner-004',
    name: 'Morgan Chen',
    bio: 'Enjoy hiking, running, and trying new fitness activities.',
    city: 'Toronto',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Running', skillLevel: 'Intermediate' },
      { sport: 'Volleyball', skillLevel: 'Beginner' },
    ],
  },
  {
    id: 'partner-005',
    name: 'Casey Williams',
    bio: 'Experienced volleyball player looking for teammates and friendly competition.',
    city: 'Brampton',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Volleyball', skillLevel: 'Advanced' },
      { sport: 'Badminton', skillLevel: 'Intermediate' },
    ],
  },
  {
    id: 'partner-006',
    name: 'Riley Thompson',
    bio: 'New to organized sports and looking to meet people while learning.',
    city: 'Toronto',
    region: 'Ontario',
    country_code: 'CA',
    sports: [
      { sport: 'Basketball', skillLevel: 'Beginner' },
      { sport: 'Tennis', skillLevel: 'Beginner' },
    ],
  },
];

export const availableSports = [
  'Basketball',
  'Badminton',
  'Running',
  'Soccer',
  'Tennis',
  'Volleyball',
];

export const availableSkillLevels = [
  'Beginner',
  'Intermediate',
  'Advanced',
];