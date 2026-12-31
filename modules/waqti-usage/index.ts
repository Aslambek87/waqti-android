import { requireNativeModule } from 'expo-modules-core';

export type InstalledApp = {
  packageName: string;
  label: string;
  icon?: string | null;
};

export type UsageEntry = {
  packageName: string;
  totalTimeMs: number;
};

export type DailyUsage = {
  startTimeMs: number;
  endTimeMs: number;
  totalTimeMs: number;
  apps: UsageEntry[];
};

type WaqtiUsageModuleType = {
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  getInstalledApps(): Promise<InstalledApp[]>;
  getUsageStats(startTimeMs: number, endTimeMs: number): Promise<UsageEntry[]>;
  getDailyUsageStats(startTimeMs: number, endTimeMs: number): Promise<DailyUsage[]>;
};

export default requireNativeModule<WaqtiUsageModuleType>('WaqtiUsage');
