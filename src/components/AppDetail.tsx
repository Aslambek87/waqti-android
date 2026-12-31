import { completedWindows } from '../time';
import React, { useMemo } from 'react';
import {
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { DailyUsage, InstalledApp } from 'waqti-usage';

type Period = 'day' | 'week' | 'month';
type Props = {
  visible: boolean;
  app?: InstalledApp;
  packageName: string | null;
  days: DailyUsage[];
  mode: Period;
  onClose: () => void;
};
type Point = { start: number; total: number };
function duration(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60),
    r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}
function compact(ms: number) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m}м`;
  const h = m / 60;
  return `${h.toFixed(h % 1 ? 1 : 0)}ч`;
}
function label(ms: number, mode: Period) {
  const d = new Date(ms);
  return mode === 'month'
    ? String(d.getDate())
    : ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()];
}
function sum(list: Point[]) {
  return list.reduce((s, p) => s + p.total, 0);
}
export default function AppDetail({
  visible,
  app,
  packageName,
  days,
  mode,
  onClose,
}: Props) {
  const points = useMemo<Point[]>(
    () =>
      packageName
        ? days.map((d) => ({
            start: d.startTimeMs,
            total:
              d.apps.find((a) => a.packageName === packageName)?.totalTimeMs ??
              0,
          }))
        : [],
    [days, packageName],
  );
  const total = sum(points),
    active = points.filter((p) => p.total > 0),
    average = active.length ? total / active.length : 0,
    max = Math.max(1, ...points.map((p) => p.total));
  const peak = active.reduce<Point | null>(
    (best, p) => (!best || p.total > best.total ? p : best),
    null,
  );
  const last = points.at(-1)?.total ?? 0,
    previous = points.at(-2)?.total ?? 0,
    diff = last - previous,
    dayPercent =
      previous > 0 ? Math.round((Math.abs(diff) / previous) * 100) : 0;
  const comparison = useMemo(() => {
    if (mode === 'day' || points.length < 4) return null;
    const windows = completedWindows(points);
    if (!windows) return null;
    const { previous: oldPoints, current: newPoints } = windows,
      oldTotal = sum(oldPoints),
      newTotal = sum(newPoints),
      oldDaily = oldPoints.length ? oldTotal / oldPoints.length : 0,
      newDaily = newPoints.length ? newTotal / newPoints.length : 0,
      delta = newDaily - oldDaily,
      percent =
        oldDaily > 0 ? Math.round((Math.abs(delta) / oldDaily) * 100) : 0;
    return { oldDaily, newDaily, delta, percent };
  }, [mode, points]);
  const visiblePoints =
    mode === 'month'
      ? points.filter((_, i) => i % 2 === 0 || i === points.length - 1)
      : points;
  const averageLine = Math.max(0, Math.min(100, (average / max) * 100));
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.top}>
            <TouchableOpacity style={styles.back} onPress={onClose}>
              <Text style={styles.backText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.topTitle}>Статистика приложения</Text>
            <View style={styles.spacer} />
          </View>
          <View style={styles.hero}>
            {app?.icon ? (
              <Image source={{ uri: app.icon }} style={styles.icon} />
            ) : (
              <View style={styles.iconFallback}>
                <Text style={styles.iconText}>
                  {app?.label?.slice(0, 1).toUpperCase() ?? '?'}
                </Text>
              </View>
            )}
            <Text style={styles.name}>
              {app?.label ?? packageName ?? 'Приложение'}
            </Text>
            <Text style={styles.period}>
              {mode === 'day'
                ? 'Сегодня'
                : mode === 'week'
                  ? 'Последние 7 дней'
                  : 'Последние 30 дней'}
            </Text>
            <Text style={styles.total}>{duration(total)}</Text>
            <Text style={styles.totalLabel}>общее время</Text>
          </View>
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>
                {mode === 'month'
                  ? 'СРЕДНЕЕ ЗА МЕСЯЦ'
                  : mode === 'week'
                    ? 'СРЕДНЕЕ ЗА НЕДЕЛЮ'
                    : 'СРЕДНЕЕ'}
              </Text>
              <Text style={styles.metricValue}>{duration(average)}</Text>
              <Text style={styles.metricHint}>за активный день</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>САМЫЙ АКТИВНЫЙ ДЕНЬ</Text>
              <Text style={styles.metricValue}>
                {peak ? duration(peak.total) : '0 мин'}
              </Text>
              <Text style={styles.metricHint}>
                {peak
                  ? new Date(peak.start).toLocaleDateString('ru-RU', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })
                  : 'нет данных'}
              </Text>
            </View>
          </View>
          {mode !== 'day' && visiblePoints.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.eyebrow}>ИСТОРИЯ</Text>
                  <Text style={styles.title}>Использование по дням</Text>
                </View>
                <View style={styles.averageBadge}>
                  <Text style={styles.averageBadgeText}>
                    ср. {compact(average)}
                  </Text>
                </View>
              </View>
              <View style={styles.chartWrap}>
                <View
                  style={[
                    styles.averageLine,
                    { bottom: 28 + averageLine * 1.08 },
                  ]}
                >
                  <View style={styles.averageDash} />
                </View>
                <View style={styles.chart}>
                  {visiblePoints.map((p) => {
                    const h = p.total
                        ? Math.max(7, Math.round((p.total / max) * 108))
                        : 3,
                      isPeak = peak?.start === p.start,
                      isToday = p.start === points.at(-1)?.start;
                    return (
                      <View key={p.start} style={styles.column}>
                        <Text
                          style={[styles.value, isPeak && styles.valuePeak]}
                        >
                          {p.total ? compact(p.total) : ''}
                        </Text>
                        <View style={styles.barArea}>
                          <View
                            style={[
                              styles.bar,
                              { height: h },
                              isPeak && styles.peak,
                              isToday && styles.today,
                            ]}
                          />
                        </View>
                        <Text style={[styles.day, isToday && styles.dayToday]}>
                          {label(p.start, mode)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
              <View style={styles.chartLegend}>
                <Text style={styles.legendText}>● самый активный</Text>
                <Text style={styles.legendText}>— среднее</Text>
              </View>
            </View>
          )}
          {comparison && (
            <View style={styles.card}>
              <Text style={styles.eyebrow}>СРАВНЕНИЕ ПЕРИОДОВ</Text>
              <Text style={styles.title}>
                {mode === 'week'
                  ? 'Первая и вторая часть недели'
                  : 'Первая и вторая часть месяца'}
              </Text>
              <View style={styles.compareRow}>
                <View style={styles.compareBlock}>
                  <Text style={styles.compareLabel}>Раньше</Text>
                  <Text style={styles.compareValue}>
                    {duration(comparison.oldDaily)}
                  </Text>
                  <Text style={styles.compareHint}>в среднем в день</Text>
                </View>
                <Text style={styles.compareArrow}>→</Text>
                <View style={styles.compareBlockRight}>
                  <Text style={styles.compareLabel}>Сейчас</Text>
                  <Text style={styles.compareValue}>
                    {duration(comparison.newDaily)}
                  </Text>
                  <Text style={styles.compareHint}>в среднем в день</Text>
                </View>
              </View>
              <View
                style={[
                  styles.compareInsight,
                  comparison.delta <= 0 && styles.compareInsightDown,
                ]}
              >
                <Text
                  style={[
                    styles.compareDelta,
                    comparison.delta <= 0 && styles.compareDeltaDown,
                  ]}
                >
                  {comparison.delta === 0
                    ? '—'
                    : comparison.delta < 0
                      ? '↓'
                      : '↑'}
                </Text>
                <Text style={styles.compareText}>
                  {comparison.delta === 0
                    ? 'Среднее время не изменилось.'
                    : `${duration(Math.abs(comparison.delta))} ${comparison.delta < 0 ? 'меньше' : 'больше'} в день${comparison.oldDaily > 0 ? ' · ' + comparison.percent + '%' : ''}`}
                </Text>
              </View>
            </View>
          )}
          {points.length > 1 && (
            <View style={styles.card}>
              <Text style={styles.eyebrow}>ПОСЛЕДНИЕ ДНИ</Text>
              <Text style={styles.title}>Последнее изменение</Text>
              <View style={[styles.change, diff <= 0 && styles.changeDown]}>
                <Text style={[styles.arrow, diff <= 0 && styles.arrowDown]}>
                  {diff === 0 ? '—' : diff < 0 ? '↓' : '↑'}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.changeTitle}>
                    {diff === 0
                      ? 'Без изменений'
                      : `${duration(Math.abs(diff))} ${diff < 0 ? 'меньше' : 'больше'}`}
                  </Text>
                  <Text style={styles.changeText}>
                    {previous > 0
                      ? `${dayPercent}% по сравнению с предыдущим днём`
                      : 'Недостаточно прошлых данных для процента'}
                  </Text>
                </View>
              </View>
            </View>
          )}
          <Text style={styles.note}>
            Waqti показывает фактическое время использования без оценки того,
            много это или мало.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F6F2' },
  container: { padding: 20, paddingBottom: 40 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 32, color: '#244332', lineHeight: 34 },
  topTitle: { fontSize: 15, fontWeight: '900', color: '#26342C' },
  spacer: { width: 42 },
  hero: { alignItems: 'center', paddingVertical: 28 },
  icon: { width: 76, height: 76, borderRadius: 20 },
  iconFallback: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: '#E2EDE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 30, fontWeight: '900', color: '#286846' },
  name: { fontSize: 25, fontWeight: '900', color: '#19281F', marginTop: 13 },
  period: { fontSize: 11, color: '#89938C', marginTop: 3 },
  total: { fontSize: 39, fontWeight: '900', color: '#173F2C', marginTop: 13 },
  totalLabel: { fontSize: 11, color: '#89938C' },
  metrics: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
  },
  metric: { flex: 1 },
  divider: { width: 1, backgroundColor: '#E8ECE9', marginHorizontal: 15 },
  metricLabel: { fontSize: 9, fontWeight: '900', color: '#8A948D' },
  metricValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#223229',
    marginTop: 5,
  },
  metricHint: { fontSize: 10, color: '#929B95', marginTop: 2 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
    color: '#8A948D',
  },
  title: { fontSize: 18, fontWeight: '900', color: '#1D2B23', marginTop: 3 },
  averageBadge: {
    backgroundColor: '#EDF3EF',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  averageBadgeText: { fontSize: 9, fontWeight: '900', color: '#52705D' },
  chartWrap: { height: 166, position: 'relative', marginTop: 13 },
  chart: { height: 155, flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, height: '100%', alignItems: 'center' },
  value: { height: 18, fontSize: 7, color: '#8D9690' },
  valuePeak: { fontWeight: '900', color: '#3E7650' },
  barArea: { height: 108, justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: 11, borderRadius: 7, backgroundColor: '#B7C9BD' },
  peak: { backgroundColor: '#4D9666' },
  today: { borderWidth: 1, borderColor: '#286846' },
  day: { fontSize: 9, color: '#89938C', marginTop: 6 },
  dayToday: { fontWeight: '900', color: '#286846' },
  averageLine: { position: 'absolute', left: 0, right: 0, zIndex: 2 },
  averageDash: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9EB0A4',
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  legendText: { fontSize: 9, color: '#909A93' },
  compareRow: { flexDirection: 'row', alignItems: 'center', marginTop: 17 },
  compareBlock: {
    flex: 1,
    backgroundColor: '#F6F8F6',
    borderRadius: 17,
    padding: 13,
  },
  compareBlockRight: {
    flex: 1,
    backgroundColor: '#EEF5F0',
    borderRadius: 17,
    padding: 13,
    alignItems: 'flex-end',
  },
  compareArrow: { fontSize: 18, color: '#A1AAA4', marginHorizontal: 8 },
  compareLabel: { fontSize: 9, fontWeight: '900', color: '#89938C' },
  compareValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#26372D',
    marginTop: 3,
  },
  compareHint: { fontSize: 9, color: '#939C96', marginTop: 2 },
  compareInsight: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7EDEA',
    borderRadius: 15,
    padding: 11,
    marginTop: 11,
  },
  compareInsightDown: { backgroundColor: '#EAF3EC' },
  compareDelta: {
    width: 27,
    height: 27,
    borderRadius: 14,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: '#F0DCD6',
    color: '#9A4C40',
    fontWeight: '900',
    marginRight: 9,
  },
  compareDeltaDown: { backgroundColor: '#DCECDF', color: '#286846' },
  compareText: { flex: 1, fontSize: 11, fontWeight: '800', color: '#526158' },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7EDEA',
    borderRadius: 17,
    padding: 13,
    marginTop: 14,
  },
  changeDown: { backgroundColor: '#EAF3EC' },
  arrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: '#F0DCD6',
    color: '#9A4C40',
    fontWeight: '900',
    fontSize: 17,
    marginRight: 11,
  },
  arrowDown: { backgroundColor: '#DCECDF', color: '#286846' },
  changeTitle: { fontSize: 14, fontWeight: '900', color: '#304038' },
  changeText: { fontSize: 10, color: '#7E8982', marginTop: 2 },
  note: {
    fontSize: 9,
    lineHeight: 13,
    color: '#99A19C',
    textAlign: 'center',
    marginTop: 2,
  },
});
