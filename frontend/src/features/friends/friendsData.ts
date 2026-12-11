
export interface Friend {
  id: string;
  name: string;
  bio: string;
  city: string;
  region: string;
  sports: string[];
  skillLevel: string;
}

export interface FriendRequest {
  id: string;
  name: string;
  bio: string;
  city: string;
  region: string;
  sports: string[];
  sentAt: string;
}

export const initialFriends: Friend[] = [
  {
    id: 'friend-001',
    name: 'Alex Morgan',
    bio: 'Always up for a basketball game or a weekend run.',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Basketball', 'Soccer'],
    skillLevel: 'Intermediate',
  },
  {
    id: 'friend-002',
    name: 'Jordan Lee',
    bio: 'Enjoy playing tennis and trying new sports.',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Tennis', 'Badminton'],
    skillLevel: 'Beginner',
  },
  {
    id: 'friend-003',
    name: 'Taylor Smith',
    bio: 'Competitive player who enjoys team sports.',
    city: 'Mississauga',
    region: 'Ontario',
    sports: ['Soccer', 'Basketball'],
    skillLevel: 'Advanced',
  },
  {
    id: 'friend-004',
    name: 'Morgan Chen',
    bio: 'Volleyball enthusiast and casual runner.',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Volleyball', 'Running'],
    skillLevel: 'Intermediate',
  },
];

export const initialIncomingRequests: FriendRequest[] = [
  {
    id: 'request-001',
    name: 'Casey Williams',
    bio: 'Looking for people to play volleyball with.',
    city: 'Brampton',
    region: 'Ontario',
    sports: ['Volleyball', 'Badminton'],
    sentAt: '2 hours ago',
  },
  {
    id: 'request-002',
    name: 'Riley Thompson',
    bio: 'Basketball player looking for new teammates.',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Basketball', 'Tennis'],
    sentAt: 'Yesterday',
  },
];

export const initialSentRequests: FriendRequest[] = [
  {
    id: 'sent-001',
    name: 'Jamie Wilson',
    bio: 'Enjoys running and outdoor activities.',
    city: 'Toronto',
    region: 'Ontario',
    sports: ['Running', 'Soccer'],
    sentAt: 'Yesterday',
  },
  {
    id: 'sent-002',
    name: 'Sam Patel',
    bio: 'Interested in finding badminton partners.',
    city: 'Vaughan',
    region: 'Ontario',
    sports: ['Badminton', 'Tennis'],
    sentAt: '3 days ago',
  },
];
