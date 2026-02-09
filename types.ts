export enum Mood {
  Happy = 'Happy',
  Calm = 'Calm',
  Sleepy = 'Sleepy',
  Crying = 'Crying',
  Sick = 'Sick',
  Irritated = 'Irritated'
}

export enum ActivityType {
  Sleep = 'Sleep',
  Feed = 'Feed',
  Diaper = 'Diaper',
  Play = 'Play',
  Health = 'Health',
  Milestone = 'Milestone',
  Note = 'Note'
}

export interface DiaryEntry {
  id: string;
  date: string; // ISO String
  type: ActivityType;
  moods: Mood[];
  value?: number; // e.g., ml of milk, minutes of sleep
  notes?: string;
  media?: string[]; // URLs
  tags?: string[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: string; // ISO String
  isAllDay: boolean;
  type: 'Vaccine' | 'Doctor' | 'Milestone' | 'Birthday' | 'Custom';
  color: string;
}

export type CaregiverRole = 'Partner' | 'Grandparent' | 'Caregiver' | 'Relative' | 'Other';
export type AccessLevel = 'View Only' | 'Can Contribute' | 'Full Access';

export interface Caregiver {
  id: string;
  name: string;
  email: string;
  role: CaregiverRole;
  access: AccessLevel;
  status: 'pending' | 'active';
  initials: string;
}

export interface BabyProfile {
  id: string;
  name: string;
  birthDate: string;
  weight: number; // kg
  height: number; // cm
  photoUrl?: string;
  bio?: string;
  caregivers?: Caregiver[];
}

export interface ChatAttachment {
  id: string;
  type: 'image' | 'file';
  name: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  attachments?: ChatAttachment[];
  isEdited?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  date: Date;
  preview: string;
  agent: LunaAgent;
}

export enum LunaAgent {
  Support = 'Support Assistant',
  Health = 'Health Insights',
  Creative = 'Creative AI',
  TextRefiner = 'Text Refinement',
  Guide = 'App Guide'
}