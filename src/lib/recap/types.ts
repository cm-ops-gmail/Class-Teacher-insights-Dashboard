import type { Head } from './figure';
import type { Theme } from './themes';

export type StatDetail = { fb: number; app: number; total: number };

export type RecapStats = {
  name: string;
  classCount: StatDetail;
  totalDuration: StatDetail;
  totalAverageAttendance: StatDetail;
  avgAttendance: StatDetail;
  highestPeakAttendance: StatDetail;
  highestAttendanceClass?: { course?: string; subject?: string; date?: string } | null;
  uniqueCourses: string[];
  uniqueProductTypes: string[];
  averageRating: number;
  ratedClassesCount: number;
  imageUrl?: string;
};

export type PlatformTotals = { classCount: number; totalDuration: number; totalAverageAttendance: number };

/** Everything a scene needs to draw itself. */
export type RecapView = {
  name: string;
  year: string;
  stats: RecapStats;
  platform: PlatformTotals;
  tenTen: HTMLImageElement | null;
  head: Head;
  theme: Theme;
  /** Number in Bangla digits with grouping. */
  num: (n: number, digits?: number) => string;
  /** Swap Latin digits for Bangla ones. */
  digits: (s: string) => string;
};
