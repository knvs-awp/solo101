export interface UpcomingSession {
  id: string;
  title: string;
  sport: string;
  date: string;
  time: string;
  location: string;
  participants: number;
  maxParticipants: number;
}

export interface SuggestedPartner {
  id: string;
  name: string;
  sport: string;
  skillLevel: string;
  location: string;
  initials: string;
}

export const upcomingSessions: UpcomingSession[] = [
  {
    id: 'session-001',
    title: 'Basketball',
    sport: 'Basketball',
    date: 'Today',
    time: '6:00 PM',
    location: 'Community Sports Centre',
    participants: 4,
    maxParticipants: 6,
  },
  {
    id: 'session-002',
    title: 'Tennis',
    sport: 'Tennis',
    date: 'Saturday, December 12',
    time: '10:00 AM',
    location: 'Riverside Tennis Club',
    participants: 2,
    maxParticipants: 4,
  },
];

export const suggestedPartners: SuggestedPartner[] = [
  {
    id: 'user-001',
    name: 'Alex Morgan',
    sport: 'Basketball',
    skillLevel: 'Intermediate',
    location: 'Toronto, ON',
    initials: 'AM',
  },
  {
    id: 'user-002',
    name: 'Jordan Lee',
    sport: 'Tennis',
    skillLevel: 'Beginner',
    location: 'Toronto, ON',
    initials: 'JL',
  },
  {
    id: 'user-003',
    name: 'Taylor Smith',
    sport: 'Soccer',
    skillLevel: 'Advanced',
    location: 'Mississauga, ON',
    initials: 'TS',
  },
];