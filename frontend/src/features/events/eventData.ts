export interface SportsSession {
  id: string;
  title: string;
  sport: string;
  description: string;
  host: string;
  date: string;
  time: string;
  location: string;
  skillLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  participants: number;
  maxParticipants: number;
  isJoined: boolean;
  isHost: boolean;
}

function getDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export const availableSessionSports = [
  'Basketball',
  'Badminton',
  'Running',
  'Soccer',
  'Tennis',
  'Volleyball',
];

export const availableSessionLevels = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'All Levels',
] as const;

export const initialSessions: SportsSession[] = [
  {
    id: 'session-001',
    title: 'Casual Basketball Game',
    sport: 'Basketball',
    description: 'A friendly game for anyone who wants to get some practice in.',
    host: 'Alex Morgan',
    date: getDateOffset(1),
    time: '6:00 PM',
    location: 'Community Sports Centre, Toronto',
    skillLevel: 'Intermediate',
    participants: 4,
    maxParticipants: 6,
    isJoined: false,
    isHost: false,
  },
  {
    id: 'session-002',
    title: 'Weekend Tennis',
    sport: 'Tennis',
    description: 'Looking for a few players for some relaxed tennis matches.',
    host: 'Jordan Lee',
    date: getDateOffset(2),
    time: '10:00 AM',
    location: 'Riverside Tennis Club, Toronto',
    skillLevel: 'Beginner',
    participants: 2,
    maxParticipants: 4,
    isJoined: true,
    isHost: false,
  },
  {
    id: 'session-003',
    title: 'Soccer Practice',
    sport: 'Soccer',
    description: 'Group practice focusing on passing, shooting, and teamwork.',
    host: 'Taylor Smith',
    date: getDateOffset(3),
    time: '4:30 PM',
    location: 'Mississauga Sports Park',
    skillLevel: 'Advanced',
    participants: 8,
    maxParticipants: 12,
    isJoined: false,
    isHost: false,
  },
  {
    id: 'session-004',
    title: 'Beginner Volleyball',
    sport: 'Volleyball',
    description: 'A welcoming session for new players. No experience required.',
    host: 'Morgan Chen',
    date: getDateOffset(5),
    time: '2:00 PM',
    location: 'Downtown Recreation Centre, Toronto',
    skillLevel: 'Beginner',
    participants: 6,
    maxParticipants: 8,
    isJoined: false,
    isHost: false,
  },
];