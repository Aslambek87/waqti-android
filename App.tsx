import {
  periodStart,
  periodTitle,
  formatDuration,
  type Period,
} from './src/time';
import { comparisons, restoreComparisons } from './src/selection';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  AppState,
  RefreshControl,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import WaqtiUsage, { DailyUsage, InstalledApp, UsageEntry } from 'waqti-usage';
import UsageHistory from './src/components/UsageHistory';
import AppAnalytics from './src/components/AppAnalytics';
import TimeBalance from './src/components/TimeBalance';
import SmartInsights from './src/components/SmartInsights';
import AppDetail from './src/components/AppDetail';
import EmptyState from './src/components/EmptyState';
import SettingsScreen from './src/components/SettingsScreen';
import WelcomeFlow from './src/components/WelcomeFlow';

const FOCUS_KEY = 'waqti.focusApp',
  COMPARE_KEY = 'waqti.compareApps',
  ONBOARDED_KEY = 'waqti.onboarded';
function AppIcon({ app, size = 46 }: { app?: InstalledApp; size?: number }) {
  if (app?.icon)
    return (
      <Image
        source={{ uri: app.icon }}
        style={{ width: size, height: size, borderRadius: size * 0.24 }}
      />
    );
  return (
    <View
      style={[
        styles.iconFallback,
        { width: size, height: size, borderRadius: size * 0.24 },
      ]}
    >
      <Text style={styles.iconFallbackText}>
        {app?.label?.slice(0, 1).toUpperCase() ?? '?'}
      </Text>
    </View>
  );
}
export default function App() {
  const [hasAccess, setHasAccess] = useState(false),
    [installedApps, setInstalledApps] = useState<InstalledApp[]>([]),
    [usage, setUsage] = useState<UsageEntry[]>([]),
    [dailyUsage, setDailyUsage] = useState<DailyUsage[]>([]);
  const [focusPackage, setFocusPackage] = useState<string | null>(null),
    [comparePackages, setComparePackages] = useState<string[]>([]),
    [pickerMode, setPickerMode] = useState<'focus' | 'compare' | null>(null),
    [detailPackage, setDetailPackage] = useState<string | null>(null),
    [settingsOpen, setSettingsOpen] = useState(false),
    [search, setSearch] = useState(''),
    [period, setPeriod] = useState<Period>('day'),
    [loading, setLoading] = useState(false),
    [hydrated, setHydrated] = useState(false),
    [onboarded, setOnboarded] = useState(false);
  const periodRef = useRef<Period>('day'),
    requestIdRef = useRef(0);
  const [failed, setFailed] = useState(false);
  function openUsageSettings() {
    try {
      WaqtiUsage.openUsageAccessSettings();
    } catch {
      Alert.alert(
        'Откройте настройки вручную',
        'В настройках Android найдите «Доступ к статистике использования», выберите Waqti и разрешите доступ. Затем вернитесь в приложение.',
      );
    }
  }
  const refresh = useCallback(async (selectedPeriod?: Period) => {
    const targetPeriod = selectedPeriod ?? periodRef.current;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const access = WaqtiUsage.hasUsageAccess();
      const apps = access ? await WaqtiUsage.getInstalledApps() : [];
      let stats: UsageEntry[] = [],
        days: DailyUsage[] = [];
      if (access) {
        const start = periodStart(targetPeriod),
          end = Date.now();
        [stats, days] = await Promise.all([
          WaqtiUsage.getUsageStats(start, end),
          WaqtiUsage.getDailyUsageStats(start, end),
        ]);
      }
      if (requestId !== requestIdRef.current) return;
      setFailed(false);
      setHasAccess(access);
      setInstalledApps(apps);
      setUsage(stats);
      setDailyUsage(days);
    } catch {
      if (requestId === requestIdRef.current) {
        setUsage([]);
        setDailyUsage([]);
        setFailed(true);
      }
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void (async () => {
      const [f, c, o] = await Promise.all([
        AsyncStorage.getItem(FOCUS_KEY),
        AsyncStorage.getItem(COMPARE_KEY),
        AsyncStorage.getItem(ONBOARDED_KEY),
      ]).catch(() => {
        Alert.alert(
          'Не удалось прочитать настройки',
          'Перезапустите приложение, чтобы повторить попытку.',
        );
        return [null, null, null] as const;
      });
      if (f) setFocusPackage(f);
      setComparePackages(restoreComparisons(c, f));
      setOnboarded(o === '1');
      await refresh(periodRef.current);
      setHydrated(true);
    })();
    const s = AppState.addEventListener('change', (x) => {
      if (x === 'active') void refresh(periodRef.current);
    });
    return () => s.remove();
  }, [refresh]);
  async function changePeriod(p: Period) {
    periodRef.current = p;
    setPeriod(p);
    await refresh(p);
  }
  const appMap = useMemo(
      () => new Map(installedApps.map((a) => [a.packageName, a])),
      [installedApps],
    ),
    usageMap = useMemo(
      () => new Map(usage.map((x) => [x.packageName, x.totalTimeMs])),
      [usage],
    );
  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return installedApps
      .filter((a) => pickerMode !== 'compare' || a.packageName !== focusPackage)
      .filter(
        (a) =>
          !q ||
          a.label.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q),
      );
  }, [installedApps, search, pickerMode, focusPackage]);
  const focusMs = focusPackage ? (usageMap.get(focusPackage) ?? 0) : 0,
    compareMs = comparePackages.reduce((s, p) => s + (usageMap.get(p) ?? 0), 0),
    combinedMs = focusMs + compareMs,
    focusShare = combinedMs ? Math.round((focusMs / combinedMs) * 100) : 0,
    maxCompareMs = Math.max(
      1,
      ...comparePackages.map((p) => usageMap.get(p) ?? 0),
    );
  const hasSelection = Boolean(focusPackage) || comparePackages.length > 0,
    hasPeriodData = combinedMs > 0;
  async function markOnboarded() {
    if (!onboarded) {
      setOnboarded(true);
      await AsyncStorage.setItem(ONBOARDED_KEY, '1');
    }
  }
  async function chooseApp(app: InstalledApp) {
    if (pickerMode === 'focus') {
      const remaining = comparisons(comparePackages, app.packageName);
      setComparePackages(remaining);
      setFocusPackage(app.packageName);
      await AsyncStorage.multiSet([
        [FOCUS_KEY, app.packageName],
        [COMPARE_KEY, JSON.stringify(remaining)],
      ]);
      setPickerMode(null);
      setSearch('');
      return;
    }
    const next = comparePackages.includes(app.packageName)
      ? comparePackages.filter((p) => p !== app.packageName)
      : [...comparePackages, app.packageName];
    setComparePackages(next);
    await AsyncStorage.setItem(COMPARE_KEY, JSON.stringify(next));
  }
  async function removeFocus() {
    setFocusPackage(null);
    await AsyncStorage.removeItem(FOCUS_KEY);
  }
  async function clearComparison() {
    setComparePackages([]);
    await AsyncStorage.removeItem(COMPARE_KEY);
  }
  function openPicker(mode: 'focus' | 'compare') {
    setSettingsOpen(false);
    setPickerMode(mode);
  }
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && hydrated}
            onRefresh={() => void refresh()}
            colors={['#286846']}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>Waqti</Text>
            <Text style={styles.arabic}>وقتي · моё время</Text>
          </View>
          <TouchableOpacity
            style={styles.logoMark}
            onPress={() => setSettingsOpen(true)}
            accessibilityLabel="Открыть настройки"
          >
            <Text style={styles.logoMarkText}>و</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.tabs}>
          {(['day', 'week', 'month'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              accessibilityRole="tab"
              accessibilityState={{ selected: period === p }}
              style={[styles.tab, period === p && styles.tabActive]}
              onPress={() => void changePeriod(p)}
            >
              <Text
                style={[styles.tabText, period === p && styles.tabTextActive]}
              >
                {periodTitle(p)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {!hydrated ? (
          <View style={styles.loadingCard}>
            <Text style={styles.loadingTitle}>Waqti</Text>
            <Text style={styles.loadingText}>
              Подготавливаем вашу статистику…
            </Text>
          </View>
        ) : failed ? (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>
              Не удалось загрузить статистику
            </Text>
            <Text style={styles.permissionText}>
              Проверьте доступ Waqti к статистике использования и повторите
              попытку.
            </Text>
            <TouchableOpacity
              style={styles.lightButton}
              onPress={() => void refresh()}
            >
              <Text style={styles.lightButtonText}>Повторить</Text>
            </TouchableOpacity>
          </View>
        ) : !hasAccess ? (
          <View style={styles.permissionCard}>
            <Text style={styles.permissionEyebrow}>ВАША СТАТИСТИКА</Text>
            <Text style={styles.permissionTitle}>
              Узнайте, куда уходит ваше время
            </Text>
            <Text style={styles.permissionText}>
              Waqti видит только длительность использования приложений.
              Сообщения, фотографии и содержимое приложений недоступны.
            </Text>
            <TouchableOpacity
              style={styles.lightButton}
              onPress={openUsageSettings}
            >
              <Text style={styles.lightButtonText}>Разрешить доступ</Text>
            </TouchableOpacity>
          </View>
        ) : !hasSelection ? (
          <EmptyState
            type="no-selection"
            onPrimary={() => openPicker('compare')}
          />
        ) : !loading && !hasPeriodData ? (
          <EmptyState
            type="no-data"
            onPrimary={() => void refresh(periodRef.current)}
            onSecondary={() => openPicker('compare')}
          />
        ) : (
          <>
            <View style={styles.overviewCard}>
              <View style={styles.overviewTop}>
                <View>
                  <Text style={styles.overviewLabel}>
                    {periodTitle(period).toUpperCase()}
                  </Text>
                  <Text style={styles.overviewValue}>
                    {formatDuration(combinedMs)}
                  </Text>
                </View>
                <Text style={styles.overviewHint}>
                  {loading ? 'Обновляем…' : 'выбранные приложения'}
                </Text>
              </View>
              <View style={styles.overviewLine}>
                <View
                  style={[styles.overviewLineFocus, { flex: focusMs || 0.01 }]}
                />
                <View
                  style={[
                    styles.overviewLineOther,
                    { flex: compareMs || 0.01 },
                  ]}
                />
              </View>
              <View style={styles.legend}>
                <Text style={styles.legendText}>● Важное {focusShare}%</Text>
                <Text style={styles.legendText}>
                  Остальное {100 - focusShare}%
                </Text>
              </View>
            </View>
            <SmartInsights
              days={dailyUsage}
              installedApps={installedApps}
              selectedPackages={comparePackages}
              focusPackage={focusPackage}
              mode={period}
            />
            <TimeBalance
              usage={usage}
              installedApps={installedApps}
              focusPackage={focusPackage}
              selectedPackages={comparePackages}
            />
            <AppAnalytics
              usage={usage}
              days={dailyUsage}
              installedApps={installedApps}
              selectedPackages={comparePackages}
              focusPackage={focusPackage}
              mode={period}
            />
            <UsageHistory
              days={dailyUsage}
              selectedPackages={comparePackages}
              focusPackage={focusPackage}
              mode={period}
            />
            <View style={styles.sectionRow}>
              <Text style={styles.sectionLabel}>ВАЖНОЕ ДЛЯ МЕНЯ</Text>
              <TouchableOpacity onPress={() => openPicker('focus')}>
                <Text style={styles.add}>
                  {focusPackage ? 'Изменить' : '+ Добавить'}
                </Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.focusCard}
              onPress={() =>
                focusPackage
                  ? setDetailPackage(focusPackage)
                  : openPicker('focus')
              }
            >
              <View style={styles.focusTop}>
                <AppIcon
                  app={focusPackage ? appMap.get(focusPackage) : undefined}
                  size={52}
                />
                <View style={styles.focusInfo}>
                  <Text style={styles.focusName}>
                    {focusPackage
                      ? (appMap.get(focusPackage)?.label ?? 'Приложение')
                      : 'Выбрать приложение'}
                  </Text>
                  <Text style={styles.focusTime}>
                    {focusPackage
                      ? `${formatDuration(focusMs)} · ${focusShare}% выбранного времени`
                      : 'Коран, книги, обучение…'}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, focusShare)}%` },
                  ]}
                />
              </View>
            </TouchableOpacity>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionLabel}>КУДА УХОДИТ ВРЕМЯ</Text>
              <TouchableOpacity onPress={() => openPicker('compare')}>
                <Text style={styles.add}>+ Добавить</Text>
              </TouchableOpacity>
            </View>
            {comparePackages.map((pkg) => {
              const app = appMap.get(pkg),
                ms = usageMap.get(pkg) ?? 0,
                percent = compareMs ? Math.round((ms / compareMs) * 100) : 0,
                bar = Math.max(2, Math.round((ms / maxCompareMs) * 100));
              return (
                <TouchableOpacity
                  key={pkg}
                  style={styles.appCard}
                  onPress={() => setDetailPackage(pkg)}
                  activeOpacity={0.75}
                >
                  <AppIcon app={app} />
                  <View style={styles.appInfo}>
                    <View style={styles.appTitleRow}>
                      <Text style={styles.appName} numberOfLines={1}>
                        {app?.label ?? pkg}
                      </Text>
                      <Text style={styles.appPercent}>{percent}%</Text>
                    </View>
                    <Text style={styles.appTime}>{formatDuration(ms)}</Text>
                    <View style={styles.miniTrack}>
                      <View style={[styles.miniFill, { width: `${bar}%` }]} />
                    </View>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>
      <WelcomeFlow
        visible={hydrated && !onboarded}
        hasUsageAccess={hasAccess}
        onFinish={markOnboarded}
        onRequestUsageAccess={openUsageSettings}
      />
      <SettingsScreen
        visible={settingsOpen}
        focusPackage={focusPackage}
        selectedPackages={comparePackages}
        installedApps={installedApps}
        onClose={() => setSettingsOpen(false)}
        onChooseFocus={() => openPicker('focus')}
        onManageApps={() => openPicker('compare')}
        onRemoveFocus={() => void removeFocus()}
        onClearComparison={() => void clearComparison()}
      />
      <AppDetail
        visible={detailPackage !== null}
        app={detailPackage ? appMap.get(detailPackage) : undefined}
        packageName={detailPackage}
        days={dailyUsage}
        mode={period}
        onClose={() => setDetailPackage(null)}
      />
      <Modal
        visible={pickerMode !== null}
        animationType="slide"
        onRequestClose={() => setPickerMode(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>
                {pickerMode === 'focus'
                  ? 'Что для вас важно?'
                  : 'Что сравниваем?'}
              </Text>
              <Text style={styles.modalSub}>
                {pickerMode === 'compare' && focusPackage
                  ? 'Главное приложение уже учитывается отдельно'
                  : 'Выберите из приложений на телефоне'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setPickerMode(null);
                setSearch('');
              }}
            >
              <Text style={styles.done}>Готово</Text>
            </TouchableOpacity>
          </View>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Найти приложение"
            placeholderTextColor="#98A29B"
            style={styles.search}
          />
          <ScrollView contentContainerStyle={styles.list}>
            {!filteredApps.length && (
              <Text style={styles.modalSub}>Нет подходящих приложений</Text>
            )}
            {filteredApps.map((app) => {
              const selected =
                pickerMode === 'focus'
                  ? focusPackage === app.packageName
                  : comparePackages.includes(app.packageName);
              return (
                <TouchableOpacity
                  key={app.packageName}
                  style={[
                    styles.pickerItem,
                    selected && styles.pickerItemSelected,
                  ]}
                  onPress={() => void chooseApp(app)}
                >
                  <AppIcon app={app} size={44} />
                  <View style={[styles.appInfo, { marginLeft: 12 }]}>
                    <Text style={styles.appName}>{app.label}</Text>
                    <Text style={styles.packageName} numberOfLines={1}>
                      {app.packageName}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      selected && styles.checkCircleSelected,
                    ]}
                  >
                    <Text style={styles.checkSelected}>
                      {selected ? '✓' : ''}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F6F2' },
  container: { padding: 20, paddingBottom: 44 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  brand: { fontSize: 32, fontWeight: '900', color: '#14251B' },
  arabic: { fontSize: 14, color: '#748078' },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#173F2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoMarkText: { fontSize: 25, color: '#FFF', fontWeight: '800' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#E8ECE8',
    padding: 4,
    borderRadius: 17,
    marginBottom: 18,
  },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 14 },
  tabActive: { backgroundColor: '#FFF' },
  tabText: { fontWeight: '700', color: '#7A847D' },
  tabTextActive: { color: '#173F2C', fontWeight: '900' },
  loadingCard: {
    backgroundColor: '#FFF',
    borderRadius: 26,
    padding: 28,
    alignItems: 'center',
  },
  loadingTitle: { fontSize: 24, fontWeight: '900', color: '#173F2C' },
  loadingText: { fontSize: 12, color: '#7C8780', marginTop: 5 },
  permissionCard: { backgroundColor: '#173F2C', borderRadius: 30, padding: 26 },
  permissionEyebrow: { color: '#8FC3A2', fontSize: 11, fontWeight: '900' },
  permissionTitle: {
    color: '#FFF',
    fontSize: 26,
    fontWeight: '900',
    marginTop: 8,
  },
  permissionText: { color: '#D2E1D7', lineHeight: 21, marginVertical: 12 },
  lightButton: {
    backgroundColor: '#FFF',
    borderRadius: 17,
    padding: 15,
    alignItems: 'center',
  },
  lightButtonText: { color: '#173F2C', fontWeight: '900' },
  overviewCard: {
    backgroundColor: '#173F2C',
    borderRadius: 25,
    paddingHorizontal: 19,
    paddingVertical: 17,
    marginBottom: 16,
  },
  overviewTop: {
    flexWrap: 'wrap',
    columnGap: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  overviewLabel: { color: '#93BDA2', fontSize: 10, fontWeight: '900' },
  overviewValue: {
    color: '#FFF',
    fontSize: 34,
    fontWeight: '900',
    marginTop: 2,
  },
  overviewHint: { color: '#BFD2C5', fontSize: 11, marginBottom: 5 },
  overviewLine: {
    height: 7,
    flexDirection: 'row',
    borderRadius: 7,
    overflow: 'hidden',
    marginTop: 13,
  },
  overviewLineFocus: { backgroundColor: '#91D1A8' },
  overviewLineOther: { backgroundColor: '#587865' },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  legendText: { color: '#C5D7CB', fontSize: 11 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: '#7B857F',
    marginBottom: 10,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  add: { color: '#286846', fontWeight: '900', fontSize: 12 },
  focusCard: {
    backgroundColor: '#FFF',
    borderRadius: 23,
    padding: 16,
    marginBottom: 22,
  },
  focusTop: { flexDirection: 'row', alignItems: 'center' },
  focusInfo: { flex: 1, marginLeft: 13 },
  focusName: { fontSize: 18, fontWeight: '900', color: '#1D2B23' },
  focusTime: { color: '#758078', marginTop: 3, fontSize: 12 },
  progressTrack: {
    height: 6,
    backgroundColor: '#EDF0ED',
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 13,
  },
  progressFill: { height: '100%', backgroundColor: '#67AD80' },
  appCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 22,
    marginBottom: 10,
  },
  appInfo: { flex: 1, marginLeft: 13 },
  appTitleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  appName: { fontSize: 16, fontWeight: '800', color: '#202D25', flexShrink: 1 },
  appTime: { color: '#7B857E', marginTop: 2 },
  appPercent: { fontSize: 16, fontWeight: '900', color: '#286846' },
  miniTrack: {
    height: 5,
    backgroundColor: '#EDF0ED',
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 9,
  },
  miniFill: { height: '100%', backgroundColor: '#76B78C' },
  chevron: { fontSize: 27, color: '#A1AAA4', marginLeft: 8 },
  iconFallback: {
    backgroundColor: '#E5EFE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconFallbackText: { color: '#286846', fontSize: 19, fontWeight: '900' },
  modalSafe: { flex: 1, backgroundColor: '#F4F6F2' },
  modalHeader: { padding: 20, flexDirection: 'row', alignItems: 'center' },
  modalTitle: { fontSize: 23, fontWeight: '900', color: '#1D2B23' },
  modalSub: { color: '#7C867F' },
  done: { color: '#286846', fontWeight: '900', fontSize: 16 },
  search: {
    marginHorizontal: 20,
    backgroundColor: '#FFF',
    borderRadius: 17,
    padding: 14,
    fontSize: 16,
  },
  list: { padding: 20 },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 13,
    borderRadius: 19,
    marginBottom: 8,
  },
  pickerItemSelected: { backgroundColor: '#EAF2EC' },
  packageName: { color: '#9BA39E', fontSize: 10 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#C9D0CB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: { backgroundColor: '#286846', borderColor: '#286846' },
  checkSelected: { color: '#FFF', fontWeight: '900' },
});
