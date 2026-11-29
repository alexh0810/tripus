export type Category = 'visit' | 'eat';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  avatarPhotoId?: string;
}

export interface Place extends LatLng {
  id: string;
  category: Category;
  name: string;
  note: string;
  address: string;
  createdAt: number;
  reachedAt?: number;
  plannedDay?: number; // 1-based trip day; unset = any day
  order?: number; // position within its day, set by dragging; unset sorts after, by createdAt
  memory: string;
  photoIds: string[];
}

export interface Trip {
  id: string;
  destination: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  home: LatLng & { address: string };
  players: Player[];
  places: Place[];
}

export interface NewTripInput {
  destination: string;
  startDate: string;
  endDate: string;
  home: LatLng & { address: string };
  players: { name: string }[];
}

export interface NewPlaceInput extends LatLng {
  category: Category;
  name: string;
  note: string;
  address: string;
  plannedDay?: number;
}

export const PLAYER_COLORS = ['#92140C', '#111D4A', '#FFCF99', '#1E1E24'];
export const MEMORY_MAX = 200;

export type DayFilter = number | 'all';
