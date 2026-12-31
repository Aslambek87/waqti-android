import { completedWindows } from '../time';
import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { DailyUsage, InstalledApp, UsageEntry } from 'waqti-usage';

type Props = {
  usage: UsageEntry[];
  days: DailyUsage[];
  installedApps: InstalledApp[];
  selectedPackages: string[];
  focusPackage: string | null;
  mode: 'day' | 'week' | 'month';
};
function time(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60),
    r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}
function Icon({ app, size = 50 }: { app?: InstalledApp; size?: number }) {
  if (app?.icon)
    return (
      <Image
        source={{ uri: app.icon }}
        style={{ width: size, height: size, borderRadius: size * 0.26 }}
      />
    );
  return (
    <View
      style={[
        styles.iconFallback,
        { width: size, height: size, borderRadius: size * 0.26 },
      ]}
    >
      <Text style={styles.iconText}>
        {app?.label?.slice(0, 1).toUpperCase() ?? '?'}
      </Text>
    </View>
  );
}
export default function AppAnalytics({
  usage,
  days,
  installedApps,
  selectedPackages,
  focusPackage,
  mode,
}: Props) {
  const selected = useMemo(
    () =>
      new Set([...(focusPackage ? [focusPackage] : []), ...selectedPackages]),
    [focusPackage, selectedPackages],
  );
  const apps = useMemo(
    () =>
      usage
        .filter((x) => selected.has(x.packageName))
        .sort((a, b) => b.totalTimeMs - a.totalTimeMs),
    [usage, selected],
  );
  const total = apps.reduce((s, a) => s + a.totalTimeMs, 0),
    top = apps[0];
  const appMap = useMemo(
    () => new Map(installedApps.map((a) => [a.packageName, a])),
    [installedApps],
  );
  const previous = useMemo(() => {
    if (mode === 'day' || days.length < 2 || !top) return null;
    const windows = completedWindows(days);
    if (!windows) return null;
    const { previous: previousDays, current: currentDays } = windows;
    const sum = (list: DailyUsage[]) =>
      list.reduce(
        (s, d) =>
          s +
          (d.apps.find((a) => a.packageName === top.packageName)?.totalTimeMs ??
            0),
        0,
      );
    const cur = sum(currentDays),
      prev = sum(previousDays);
    return prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null;
  }, [days, mode, top]);
  if (!top) return null;
  const share = total ? Math.round((top.totalTimeMs / total) * 100) : 0,
    app = appMap.get(top.packageName);
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>АНАЛИТИКА ПРИЛОЖЕНИЙ</Text>
      <Text style={styles.title}>Больше всего времени</Text>
      <View style={styles.main}>
        <Icon app={app} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {app?.label ?? top.packageName}
          </Text>
          <Text style={styles.duration}>
            {time(top.totalTimeMs)} · №1 за период
          </Text>
        </View>
        <View style={styles.share}>
          <Text style={styles.shareValue}>{share}%</Text>
          <Text style={styles.shareLabel}>доля</Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(100, share)}%` }]} />
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          от времени в выбранных приложениях
        </Text>
        {previous !== null && (
          <View style={[styles.trend, previous <= 0 && styles.trendGood]}>
            <Text
              style={[styles.trendText, previous <= 0 && styles.trendGoodText]}
            >
              {previous === 0
                ? 'без изменений'
                : `${previous < 0 ? '↓' : '↑'} ${Math.abs(previous)}%`}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    borderRadius: 23,
    padding: 17,
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
    color: '#7F8A83',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1D2B23',
    marginTop: 3,
    marginBottom: 13,
  },
  main: { flexDirection: 'row', alignItems: 'center' },
  iconFallback: {
    backgroundColor: '#E5EFE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 18, fontWeight: '900', color: '#286846' },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 17, fontWeight: '900', color: '#202D25' },
  duration: { fontSize: 12, color: '#778179', marginTop: 3 },
  share: {
    backgroundColor: '#E8F2EB',
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingVertical: 7,
    alignItems: 'center',
  },
  shareValue: { fontSize: 17, fontWeight: '900', color: '#286846' },
  shareLabel: { fontSize: 10, color: '#6E7D73' },
  track: {
    height: 7,
    borderRadius: 7,
    backgroundColor: '#EDF0ED',
    overflow: 'hidden',
    marginTop: 14,
  },
  fill: { height: '100%', borderRadius: 7, backgroundColor: '#67AD80' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  footerText: { fontSize: 11, color: '#838E87', flex: 1 },
  trend: {
    backgroundColor: '#F7E9E6',
    borderRadius: 11,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  trendGood: { backgroundColor: '#E5F1E8' },
  trendText: { fontSize: 10, fontWeight: '900', color: '#9A4C40' },
  trendGoodText: { color: '#286846' },
});
