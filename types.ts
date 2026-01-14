
export enum Category {
  EDUCATION = 'Education',
  HEALTH = 'Health',
  DISCIPLINE = 'Discipline',
  FINANCE = 'Finance',
  SPIRITUAL = 'Spiritual'
}

export interface Goal {
  id: string;
  title: string;
  category: Category;
  progress: number;
  streak: number;
  deadline: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  points: number;
  time?: string;
}

export interface UserStats {
  points: number;
  level: number;
  streak: number;
  bestStreak: number;
  lastLogin: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  content: string;
  mood: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  points: number;
  level: number;
  avatar: string;
  isCurrentUser?: boolean;
}

export type Language = 'uz' | 'ru' | 'en';
export type Theme = 'dark' | 'light';
