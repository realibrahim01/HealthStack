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
  const filled = weekData.filter(v => v > 0).length;
  const avg = filled ? Math.round(weekData.filter(v=>v>0).reduce((s,v)=>s+v,0) / filled) : 0;
  const deficit = weekData.filter(v => v > 0).reduce((s, v) => s + Math.max(0, goal - v), 0);
  const onTrack = weekData.filter(v => v > 0 && v <= goal).length;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <ScrollView style={s.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        <View style={s.header}>
          <Text style={s.dateText}>Last 7 days</Text>
          <Text style={s.titleText}>Weekly Progress</Text>
        </View>

        {/* Summary cards */}
        <View style={s.grid}>
          <View style={s.statCard}>
            <Text style={s.statLabel}>Avg / day</Text>
            <Text style={s.statVal}>{avg || '—'}</Text>
            <Text style={s.statUnit}>kcal</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statLabel}>Total deficit</Text>
            <Text style={[s.statVal, { color: deficit ? '#fff' : '#444' }]}>
              {deficit ? deficit.toLocaleString() : '—'}
            </Text>
            <Text style={s.statUnit}>kcal under</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statLabel}>On track</Text>
            <Text style={[s.statVal, { color: onTrack ? '#fff' : '#444' }]}>
              {filled ? `${onTrack}/${filled}` : '—'}
            </Text>
            <Text style={s.statUnit}>days</Text>
          </View>
        </View>

        {/* Bar chart */}
        <View style={s.card}>
          <Text style={s.cardTitle}>DAILY INTAKE</Text>
          <BarChart
            data={{
              labels,
              datasets: [{ data: weekData.map(v => v || 0) }]
            }}
            width={SCREEN_WIDTH - 64}
            height={200}
            yAxisSuffix=""
            yAxisLabel=""
            chartConfig={{
              backgroundColor: '#1a1a1a',
              backgroundGradientFrom: '#1a1a1a',
              backgroundGradientTo: '#1a1a1a',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
              labelColor: () => '#555',
              propsForBackgroundLines: { stroke: '#222' },
            }}
            style={{ borderRadius: 12, marginLeft: -16 }}
            showValuesOnTopOfBars
            fromZero
          />
          <Text style={s.goalNote}>Goal: {goal.toLocaleString()} kcal / day</Text>
        </View>

        {/* Day breakdown */}
        <View style={s.card}>
          <Text style={s.cardTitle}>DAY BREAKDOWN</Text>
          {[6,5,4,3,2,1,0].map((daysAgo, i) => {
            const val = weekData[i];
            const label = getDayLabel(daysAgo);
            const isToday = daysAgo === 0;
            const pct = Math.min(100, Math.round((val / goal) * 100));
            const color = val === 0 ? '#2a2a2a' : val > goal ? '#ff6b6b' : val > goal * 0.9 ? '#f0a500' : '#fff';
            return (
              <View key={daysAgo} style={s.dayRow}>
                <Text style={[s.dayLabel, isToday && { color: '#fff', fontWeight: '600' }]}>
                  {isToday ? 'Today' : label}
                </Text>
                <View style={s.dayBarBg}>
                  <View style={[s.dayBarFill, { width: pct + '%', backgroundColor: color }]} />
                </View>
                <Text style={[s.dayVal, { color: val === 0 ? '#333' : '#fff' }]}>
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
  safe: { flex: 1, backgroundColor: '#111' },
  scroll: { backgroundColor: '#111' },
  header: { marginBottom: 20 },
  dateText: { fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase' },
  titleText: { fontSize: 24, fontWeight: '700', color: '#fff', marginTop: 2 },
  grid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#1a1a1a', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#2a2a2a', alignItems: 'center' },
  statLabel: { fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  statVal: { fontSize: 20, fontWeight: '700', color: '#fff' },
  statUnit: { fontSize: 10, color: '#444', marginTop: 2 },
  card: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a' },
  cardTitle: { fontSize: 10, color: '#555', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14 },
  goalNote: { fontSize: 11, color: '#444', textAlign: 'center', marginTop: 8 },
  dayRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  dayLabel: { fontSize: 12, color: '#555', width: 40 },
  dayBarBg: { flex: 1, height: 6, backgroundColor: '#222', borderRadius: 3, overflow: 'hidden' },
  dayBarFill: { height: 6, borderRadius: 3 },
  dayVal: { fontSize: 12, fontWeight: '600', width: 42, textAlign: 'right' },
});