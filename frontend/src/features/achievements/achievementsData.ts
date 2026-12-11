
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'Participation' | 'Social' | 'Milestones';
  points: number;
  earned: boolean;
  progress: number;
  target: number;
  earnedDate?: string;
}

export const mockTotalPoints = 320;

export const mockAchievements: Achievement[] = [
  {
    id: 'first-session',
    name: 'First Steps',
    description: 'Join your first sports session.',
    icon: 'footprints',
    category: 'Participation',
    points: 50,
    earned: true,
    progress: 1,
    target: 1,
    earnedDate: 'Nov 12, 2026',
  },
  {
    id: 'team-player',
    name: 'Team Player',
    description: 'Participate in 5 sports sessions.',
    icon: 'users',
    category: 'Participation',
    points: 100,
    earned: true,
    progress: 5,
    target: 5,
    earnedDate: 'Nov 20, 2026',
  },
  {
    id: 'social-butterfly',
    name: 'Social Butterfly',
    description: 'Connect with 5 friends.',
    icon: 'user-plus',
    category: 'Social',
    points: 75,
    earned: true,
    progress: 5,
    target: 5,
    earnedDate: 'Nov 25, 2026',
  },
  {
    id: 'getting-active',
    name: 'Getting Active',
    description: 'Participate in 3 sports sessions.',
    icon: 'activity',
    category: 'Participation',
    points: 50,
    earned: true,
    progress: 3,
    target: 3,
    earnedDate: 'Nov 18, 2026',
  },
  {
    id: 'regular-player',
    name: 'Regular Player',
    description: 'Participate in 10 sports sessions.',
    icon: 'calendar-check',
    category: 'Participation',
    points: 150,
    earned: false,
    progress: 7,
    target: 10,
  },
  {
    id: 'community-builder',
    name: 'Community Builder',
    description: 'Connect with 10 friends.',
    icon: 'heart-handshake',
    category: 'Social',
    points: 150,
    earned: false,
    progress: 5,
    target: 10,
  },
  {
    id: 'dedicated-athlete',
    name: 'Dedicated Athlete',
    description: 'Participate in 25 sports sessions.',
    icon: 'trophy',
    category: 'Milestones',
    points: 300,
    earned: false,
    progress: 7,
    target: 25,
  },
  {
    id: 'point-collector',
    name: 'Point Collector',
    description: 'Earn 500 total points.',
    icon: 'star',
    category: 'Milestones',
    points: 200,
    earned: false,
    progress: mockTotalPoints,
    target: 500,
  },
];
