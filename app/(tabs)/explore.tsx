import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';

export default function SettingsScreen() {
  const [goal, setGoal] = useState('1800');
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadGoal(); }, []);

  const loadGoal = async () => {
    const g = await AsyncStorage.getItem('cal_goal');
    if (g) setGoal(g);
  };

  const saveGoal = async () => {
    const val = parseInt(goal);
    if (!val || val < 800 || val > 5000) {
      Alert.alert('Invalid goal', 'Please enter a value between 800 and 5000 kcal.');
      return;
    }
    await AsyncStorage.setItem('cal_goal', String(val));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const clearToday = async () => {
    Alert.alert('Clear today', 'Delete all meals logged today?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: async () => {
        const key = new Date().toISOString().split('T')[0];
        await AsyncStorage.removeItem('meals_' + key);
        Alert.alert('Done', 'Today\'s log cleared.');
      }},
    ]);
  };

  const clearAll = async () => {
    Alert.alert('Reset all data', 'This will delete all your meal history. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: async () => {
        const keys = await AsyncStorage.getAllKeys();
        const calKeys = keys.filter(k => k.startsWith('cal_') || k.startsWith('meals_'));
        await AsyncStorage.multiRemove(calKeys);
        setGoal('1800');
        Alert.alert('Done', 'All data has been reset.');
      }},
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Settings</Text>
          <Text style={s.headerSub}>Customize your tracker</Text>
        </View>

        {/* Goal setting */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>DAILY CALORIE GOAL</Text>
          <View style={s.card}>
            <Text style={s.label}>Target kcal / day</Text>
            <Text style={s.hint}>For a cut, aim 300–500 kcal below your maintenance.</Text>
            <View style={s.row}>
              <TextInput
                style={s.input}
                value={goal}
                onChangeText={setGoal}
                keyboardType="numeric"
                maxLength={4}
              />
              <Text style={s.unit}>kcal</Text>
              <TouchableOpacity
                style={[s.saveBtn, saved && s.savedBtn]}
                onPress={saveGoal}
              >
                <Text style={s.saveBtnText}>{saved ? 'Saved!' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Cut guide */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>CUT GUIDE</Text>
          <View style={s.card}>
            {[
              { label: 'Sedentary', maint: '2000–2200', cut: '1500–1700' },
              { label: 'Lightly active', maint: '2200–2500', cut: '1700–2000' },
              { label: 'Active (gym)', maint: '2500–2800', cut: '2000–2300' },
            ].map(row => (
              <View key={row.label} style={s.guideRow}>
                <Text style={s.guideLabel}>{row.label}</Text>
                <View style={s.guideRight}>
                  <Text style={s.guideMaint}>Maint: {row.maint}</Text>
                  <Text style={s.guideCut}>Cut: {row.cut}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Macros guide */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>MACRO TARGETS (CUT)</Text>
          <View style={s.card}>
            {[
              { macro: 'Protein', target: '1.8–2.2g per kg bodyweight', color: '#185FA5' },
              { macro: 'Carbs', target: '40–50% of total calories', color: '#ba7517' },
              { macro: 'Fat', target: '25–35% of total calories', color: '#993556' },
            ].map(m => (
              <View key={m.macro} style={s.macroRow}>
                <View style={[s.macroDot, { backgroundColor: m.color }]} />
                <View>
                  <Text style={s.macroName}>{m.macro}</Text>
                  <Text style={s.macroTarget}>{m.target}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Data management */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>DATA</Text>
          <View style={s.card}>
            <TouchableOpacity style={s.dangerBtn} onPress={clearToday}>
              <Text style={s.dangerBtnText}>Clear today's log</Text>
            </TouchableOpacity>
            <View style={s.divider} />
            <TouchableOpacity style={s.dangerBtn} onPress={clearAll}>
              <Text style={[s.dangerBtnText, { color: '#e24b4a' }]}>Reset all data</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <Text style={s.footer}>HealthStack v1.0 · Built with React Native</Text>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f3f3ef' },
  scroll: { paddingBottom: 40 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#1a1a1a' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontWeight: '600', color: '#999', letterSpacing: 0.8, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 0.5, borderColor: '#e0e0e0' },
  label: { fontSize: 15, fontWeight: '500', color: '#1a1a1a', marginBottom: 4 },
  hint: { fontSize: 12, color: '#aaa', marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { backgroundColor: '#f5f5f3', borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd', paddingHorizontal: 14, paddingVertical: 10, fontSize: 18, fontWeight: '600', color: '#1a1a1a', width: 90, textAlign: 'center' },
  unit: { fontSize: 14, color: '#888' },
  saveBtn: { flex: 1, backgroundColor: '#1a1a1a', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  savedBtn: { backgroundColor: '#3b6d11' },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  guideRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  guideLabel: { fontSize: 14, color: '#1a1a1a' },
  guideRight: { alignItems: 'flex-end' },
  guideMaint: { fontSize: 12, color: '#888' },
  guideCut: { fontSize: 12, color: '#3b6d11', fontWeight: '500' },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  macroDot: { width: 10, height: 10, borderRadius: 5 },
  macroName: { fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
  macroTarget: { fontSize: 12, color: '#888', marginTop: 2 },
  dangerBtn: { paddingVertical: 12 },
  dangerBtnText: { fontSize: 15, color: '#1a1a1a' },
  divider: { height: 0.5, backgroundColor: '#f0f0f0' },
  footer: { textAlign: 'center', fontSize: 12, color: '#ccc', marginTop: 8 },
});