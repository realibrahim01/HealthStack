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
    } catch {}
  };

  const labels = [6,5,4,3,2,1,0].map(i => getDayLabel(i));
  const filled = weekData.filter(v => v > 0).length;
  const avg = filled ? Math.round(weekData.filter(v=>v>0).reduce((s,v)=>s+v,0) / filled) : 0;
  const deficit = weekData.filter(v => v > 0).reduce((s, v) => s + Math.max(0, goal - v), 0);
  const onTrack = weekData.filter(v => v > 0 && v <= goal).length;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F3EA" />
      <ScrollView style={s.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        <View style={s.header}>
          <Text style={s.dateText}>Last 7 days</Text>
          <Text style={s.titleText}>Weekly Progress</Text>
        </View>

        {/* Summary cards */}
        <View style={s.grid}>
          <View style={s.statCard}>
            <Text style={s.statLabel}>Avg / day</Text>
            <Text style={s.statVal}>{avg || '-'}</Text>
            <Text style={s.statUnit}>kcal</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statLabel}>Total deficit</Text>
            <Text style={[s.statVal, { color: deficit ? '#13231D' : '#B5AEA2' }]}>
              {deficit ? deficit.toLocaleString() : '-'}
            </Text>
            <Text style={s.statUnit}>kcal under</Text>
          </View>
          <View style={s.statCard}>
            <Text style={s.statLabel}>On track</Text>
            <Text style={[s.statVal, { color: onTrack ? '#13231D' : '#B5AEA2' }]}>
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
              backgroundColor: '#FFFFFF',
              backgroundGradientFrom: '#FFFFFF',
              backgroundGradientTo: '#FFFFFF',
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(32, 180, 134, ${opacity})`,
              labelColor: () => '#7F8B85',
              propsForBackgroundLines: { stroke: '#ECE6DA' },
            }}
            style={{ borderRadius: 16, marginLeft: -16 }}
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
            const color = val === 0 ? '#E6DED0' : val > goal ? '#D94841' : val > goal * 0.9 ? '#E29B27' : '#20B486';
            return (
              <View key={daysAgo} style={s.dayRow}>
                <Text style={[s.dayLabel, isToday && { color: '#13231D', fontWeight: '900' }]}>
                  {isToday ? 'Today' : label}
                </Text>
                <View style={s.dayBarBg}>
                  <View style={[s.dayBarFill, { width: pct + '%', backgroundColor: color }]} />
                </View>
                <Text style={[s.dayVal, { color: val === 0 ? '#B5AEA2' : '#13231D' }]}>
                  {val || '-'}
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
  safe: { flex: 1, backgroundColor: '#F7F3EA' },
  scroll: { backgroundColor: '#F7F3EA' },
  header: { marginBottom: 20 },
  dateText: { fontSize: 11, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase', fontWeight: '700' },
  titleText: { fontSize: 28, fontWeight: '900', color: '#13231D', marginTop: 2 },
  grid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#E9E2D6', alignItems: 'center' },
  statLabel: { fontSize: 10, color: '#7F8B85', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, fontWeight: '800' },
  statVal: { fontSize: 20, fontWeight: '900', color: '#13231D' },
  statUnit: { fontSize: 10, color: '#8B958F', marginTop: 2, fontWeight: '600' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E9E2D6' },
  cardTitle: { fontSize: 10, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14, fontWeight: '800' },
  goalNote: { fontSize: 11, color: '#7F8B85', textAlign: 'center', marginTop: 8, fontWeight: '700' },
  dayRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 },
  dayLabel: { fontSize: 12, color: '#7F8B85', width: 40, fontWeight: '700' },
  dayBarBg: { flex: 1, height: 8, backgroundColor: '#ECE6DA', borderRadius: 999, overflow: 'hidden' },
  dayBarFill: { height: 8, borderRadius: 999 },
  dayVal: { fontSize: 12, fontWeight: '800', width: 42, textAlign: 'right' },
});
