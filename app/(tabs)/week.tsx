import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
    Dimensions,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { BarChart } from 'react-native-chart-kit';

const SCREEN_WIDTH = Dimensions.get('window').width;

const getDayKey = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

const getDayLabel = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString('en', { weekday: 'short' });
};

export default function WeekScreen() {
  const [goal, setGoal] = useState(1800);
  const [weekData, setWeekData] = useState([0,0,0,0,0,0,0]);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const savedGoal = await AsyncStorage.getItem('cal_goal');
      if (savedGoal) setGoal(parseInt(savedGoal));
      const data = [];
      for (let i = 6; i >= 0; i--) {
        const key = getDayKey(i);
        const meals = await AsyncStorage.getItem('meals_' + key);
        if (meals) {
          const parsed = JSON.parse(meals);
          const total = parsed.reduce((s, m) => s + m.cal, 0);
          data.push(total);
        } else {
          data.push(0);
        }
      }
      setWeekData(data);
    } catch (e) {}
  };

  const labels = [6,5,4,3,2,1,0].map(i => getDayLabel(i));
  const total = weekData.reduce((s, v) => s + v, 0);
  const filled = weekData.filter(v => v > 0).length;
  const avg = filled ? Math.round(total / filled) : 0;
  const deficit = weekData.filter(v => v > 0).reduce((s, v) => s + Math.max(0, goal - v), 0);
  const onTrack = weekData.filter(v => v > 0 && v <= goal).length;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Weekly Progress</Text>
          <Text style={s.headerSub}>Last 7 days</Text>
        </View>

        {/* Summary cards */}
        <View style={s.cards}>
          <View style={s.card}>
            <Text style={s.cardLabel}>Avg / day</Text>
            <Text style={s.cardValue}>{avg || '—'}</Text>
            <Text style={s.cardUnit}>kcal</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardLabel}>Total deficit</Text>
            <Text style={[s.cardValue, { color: '#3b6d11' }]}>{deficit ? deficit.toLocaleString() : '—'}</Text>
            <Text style={s.cardUnit}>kcal under</Text>
          </View>
          <View style={s.card}>
            <Text style={s.cardLabel}>Days on track</Text>
            <Text style={[s.cardValue, { color: '#185FA5' }]}>{filled ? `${onTrack}/${filled}` : '—'}</Text>
            <Text style={s.cardUnit}>within goal</Text>
          </View>
        </View>

        {/* Bar chart */}
        <View style={s.chartCard}>
          <Text style={s.sectionTitle}>DAILY INTAKE</Text>
          <BarChart
            data={{
              labels,
              datasets: [{ data: weekData.map(v => v || 0) }]
            }}
            width={SCREEN_WIDTH - 48}
            height={220}
            yAxisSuffix=""
            yAxisLabel=""
            chartConfig={{
              backgroundColor: '#fff',
              backgroundGradientFrom: '#fff',
              backgroundGradientTo: '#fff',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(59, 109, 17, ${opacity})`,
              labelColor: () => '#999',
              style: { borderRadius: 12 },
              propsForBackgroundLines: { stroke: '#f0f0f0' },
            }}
            style={{ borderRadius: 12, marginLeft: -16 }}
            showValuesOnTopOfBars
            fromZero
          />
          {/* Goal line label */}
          <Text style={s.goalLine}>Goal: {goal} kcal / day</Text>
        </View>

        {/* Day breakdown */}
        <View style={s.breakdownCard}>
          <Text style={s.sectionTitle}>DAY BREAKDOWN</Text>
          {[6,5,4,3,2,1,0].map((daysAgo, i) => {
            const val = weekData[i];
            const label = getDayLabel(daysAgo);
            const isToday = daysAgo === 0;
            const pct = Math.min(100, Math.round((val / goal) * 100));
            const color = val === 0 ? '#e0e0e0' : val > goal ? '#e24b4a' : val > goal * 0.9 ? '#ba7517' : '#3b6d11';
            return (
              <View key={daysAgo} style={s.dayRow}>
                <Text style={[s.dayLabel, isToday && { fontWeight: '600', color: '#1a1a1a' }]}>
                  {isToday ? 'Today' : label}
                </Text>
                <View style={s.dayBarBg}>
                  <View style={[s.dayBarFill, { width: pct + '%', backgroundColor: color }]} />
                </View>
                <Text style={[s.dayVal, { color: val === 0 ? '#ccc' : color }]}>
                  {val || '—'}
                </Text>
              </View>
            );
          })}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f6' },
  scroll: { paddingBottom: 32 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#1a1a1a' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  cards: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 16 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 0.5, borderColor: '#e0e0e0' },
  cardLabel: { fontSize: 11, color: '#999', marginBottom: 4 },
  cardValue: { fontSize: 20, fontWeight: '600', color: '#1a1a1a' },
  cardUnit: { fontSize: 11, color: '#aaa', marginTop: 2 },
  chartCard: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 0.5, borderColor: '#e0e0e0' },
  sectionTitle: { fontSize: 11, fontWeight: '600', color: '#999', letterSpacing: 0.8, marginBottom: 12 },
  goalLine: { fontSize: 12, color: '#aaa', marginTop: 8, textAlign: 'center' },
  breakdownCard: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 0.5, borderColor: '#e0e0e0' },
  dayRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  dayLabel: { fontSize: 13, color: '#888', width: 44 },
  dayBarBg: { flex: 1, height: 8, backgroundColor: '#f0f0f0', borderRadius: 4, overflow: 'hidden' },
  dayBarFill: { height: 8, borderRadius: 4 },
  dayVal: { fontSize: 13, fontWeight: '500', width: 44, textAlign: 'right' },
});