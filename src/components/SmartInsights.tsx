import { completedWindows } from '../time';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DailyUsage, InstalledApp } from 'waqti-usage';

type Period = 'day' | 'week' | 'month';
type Props = {
  days: DailyUsage[];
  installedApps: InstalledApp[];
  selectedPackages: string[];
  focusPackage: string | null;
  mode: Period;
};
type Change = {
  packageName: string;
  current: number;
  previous: number;
  delta: number;
  percent: number | null;
};
function duration(ms: number) {
  const m = Math.round(Math.abs(ms) / 60000);
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60),
    r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}
export default function SmartInsights({
  days,
  installedApps,
  selectedPackages,
  focusPackage,
  mode,
}: Props) {
  const selected = useMemo(
    () =>
      Array.from(
        new Set([...(focusPackage ? [focusPackage] : []), ...selectedPackages]),
      ),
    [focusPackage, selectedPackages],
  );
  const appMap = useMemo(
    () => new Map(installedApps.map((a) => [a.packageName, a])),
    [installedApps],
  );
  const changes = useMemo<Change[]>(() => {
    if (days.length < 2 || selected.length === 0) return [];
    const windows = completedWindows(days);
    if (!windows) return [];
    const { previous: previousDays, current: currentDays } = windows;
    const sum = (list: DailyUsage[], pkg: string) =>
      list.reduce(
        (s, d) =>
          s + (d.apps.find((a) => a.packageName === pkg)?.totalTimeMs ?? 0),
        0,
      );
    return selected
      .map((packageName) => {
        const current = sum(currentDays, packageName),
          previous = sum(previousDays, packageName),
          delta = current - previous,
          percent = previous > 0 ? Math.round((delta / previous) * 100) : null;
        return { packageName, current, previous, delta, percent };
      })
      .filter((x) => Math.abs(x.delta) >= 5 * 60000)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }, [days, mode, selected]);
  if (changes.length === 0) return null;
  const main = changes[0],
    isDown = main.delta < 0,
    name = appMap.get(main.packageName)?.label ?? 'Приложение';
  const comparison =
    'Два периода по ' + Math.floor((days.length - 1) / 2) + ' дн. до сегодня';
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>{isDown ? '↓' : '↑'}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.eyebrow}>{comparison.toUpperCase()}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.detail}>
            {isDown ? 'меньше' : 'больше'} на {duration(main.delta)}
            {main.percent !== null ? ' · ' + Math.abs(main.percent) + '%' : ''}
          </Text>
        </View>
      </View>
      {changes.length > 1 && (
        <Text style={styles.more}>
          Ещё заметных изменений: {changes.length - 1}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFF',
    borderRadius: 22,
    padding: 15,
    marginBottom: 18,
  },
  top: { flexDirection: 'row', alignItems: 'center' },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#E7F0E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  iconText: { fontSize: 18, fontWeight: '900', color: '#286846' },
  info: { flex: 1 },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
    color: '#8A948D',
  },
  title: { fontSize: 16, fontWeight: '900', color: '#1D2B23', marginTop: 2 },
  detail: { fontSize: 12, color: '#647168', marginTop: 2 },
  more: { fontSize: 10, color: '#929B95', marginTop: 9, marginLeft: 49 },
});
