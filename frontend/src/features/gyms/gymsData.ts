export interface Gym {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  region: string;
  sports: string[];
  openingHours: string;
  membershipInfo: string;
  latitude: number | null;
  longitude: number | null;
}

export const availableGymSports = [
  'Basketball',
  'Badminton',
  'Running',
  'Soccer',
  'Tennis',
  'Volleyball',
  'Fitness',
];

export const initialGyms: Gym[] = [
  {
    id: 'gym-001',
    name: 'Downtown Athletic Centre',
    description:
      'A large multi-purpose fitness facility with courts, workout areas, and group activities.',
    address: '100 King Street West',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Basketball', 'Badminton', 'Volleyball', 'Fitness'],
    openingHours: 'Monday – Sunday, 6:00 AM – 10:00 PM',
    membershipInfo: 'Monthly and annual memberships available.',
    latitude: 43.6479,
    longitude: -79.3842,
  },
  {
    id: 'gym-002',
    name: 'Riverside Tennis Club',
    description:
      'A tennis-focused facility offering courts and opportunities for players of different skill levels.',
    address: '25 Riverside Drive',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Tennis', 'Fitness'],
    openingHours: 'Monday – Sunday, 7:00 AM – 9:00 PM',
    membershipInfo: 'Court bookings and club memberships available.',
    latitude: 43.6518,
    longitude: -79.3543,
  },
  {
    id: 'gym-003',
    name: 'Mississauga Sports Complex',
    description:
      'A community sports facility with indoor courts and space for organized recreational sports.',
    address: '2500 Sports Avenue',
    city: 'Mississauga',
    region: 'Ontario',
    sports: ['Basketball', 'Soccer', 'Volleyball', 'Badminton'],
    openingHours: 'Monday – Friday, 6:00 AM – 11:00 PM',
    membershipInfo: 'Drop-in access and seasonal memberships available.',
    latitude: 43.589,
    longitude: -79.6441,
  },
  {
    id: 'gym-004',
    name: 'Brampton Fitness and Recreation',
    description:
      'A recreation centre combining general fitness facilities with spaces for team sports.',
    address: '75 Main Street North',
    city: 'Brampton',
    region: 'Ontario',
    sports: ['Basketball', 'Volleyball', 'Fitness'],
    openingHours: 'Monday – Sunday, 5:30 AM – 10:00 PM',
    membershipInfo: 'Daily passes and monthly memberships available.',
    latitude: 43.6874,
    longitude: -79.7604,
  },
  {
    id: 'gym-005',
    name: 'Northside Badminton Centre',
    description:
      'A dedicated badminton facility with multiple courts and space for recreational play.',
    address: '40 Centre Street',
    city: 'Vaughan',
    region: 'Ontario',
    sports: ['Badminton', 'Fitness'],
    openingHours: 'Monday – Sunday, 8:00 AM – 11:00 PM',
    membershipInfo: 'Court rentals and membership packages available.',
    latitude: 43.8376,
    longitude: -79.5086,
  },
  {
    id: 'gym-006',
    name: 'Community Soccer and Training Hub',
    description:
      'A training facility for soccer players, teams, and people looking to improve their fitness.',
    address: '1800 Fieldgate Road',
    city: 'Mississauga',
    region: 'Ontario',
    sports: ['Soccer', 'Running', 'Fitness'],
    openingHours: 'Monday – Saturday, 7:00 AM – 10:00 PM',
    membershipInfo: 'Individual training and team booking options available.',
    latitude: 43.7012,
    longitude: -79.6648,
  },
];