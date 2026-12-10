export type PublisherRelation =
  | 'أخ/أخت'
  | 'قريب'
  | 'صديق'
  | 'جار'
  | 'توثيق عام';

export type MartyrStatus = 'approved' | 'pending' | 'rejected';

export type UserRole = 'admin' | 'member';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  username?: string;
  phone?: string;
  avatarUrl?: string;
}

export interface Tribute {
  id: string;
  authorName: string;
  relation: string;
  message: string;
  createdAt: string;
}

export interface MartyrRecord {
  id: string;
  fullName: string;
  kunya: string;
  cityId: string;
  cityName: string;
  profession: string;
  martyrdomYear: string;
  martyrdomDate: string;
  biography: string;
  photoUrl: string | null;
  fatihaCount: number;
  tributes: Tribute[];
  publisherRelation: PublisherRelation;
  verified: boolean;
  status: MartyrStatus;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ArchiveStats {
  totalMartyrs: number;
  totalCities: number;
  activeCities: number;
  totalFatiha: number;
}

export interface StoryRecord {
 canEdit?: boolean;
  canDelete?: boolean;
  id: string;
  title: string;
  cityId: string;
  cityName: string;
  timeframe: string;
  content: string;
  isAnonymous: boolean;
  authorDisplayName: string;
  readCount: number;
  createdAt: string;
export interface VideoRecord 
  id: string;
  title: string;
  videoUrl: string;
  filmingLocation: string;
  cityId: string;
  timeframe?: string;
  description?: string;
  publisherName: string;
  createdAt: string;
  canDelete?: boolean;
}

