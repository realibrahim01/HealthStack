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
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <ScrollView style={s.scroll} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>

        <View style={s.header}>
          <Text style={s.dateText}>Customize</Text>
          <Text style={s.titleText}>Settings</Text>
        </View>

        {/* Goal */}
        <View style={s.card}>
          <Text style={s.cardTitle}>DAILY CALORIE GOAL</Text>
          <Text style={s.label}>Target kcal / day</Text>
          <Text style={s.hint}>For a cut, aim 300–500 kcal below maintenance.</Text>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              value={goal}
              onChangeText={setGoal}
              keyboardType="numeric"
              maxLength={4}
              placeholderTextColor="#444"
            />
            <Text style={s.unit}>kcal</Text>
            <TouchableOpacity style={[s.saveBtn, saved && s.savedBtn]} onPress={saveGoal}>
              <Text style={s.saveBtnText}>{saved ? 'Saved!' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Cut guide */}
        <View style={s.card}>
          <Text style={s.cardTitle}>CUT GUIDE</Text>
          {[
            { label: 'Sedentary',       cut: '1500–1700' },
            { label: 'Lightly active',  cut: '1700–2000' },
            { label: 'Active (gym)',     cut: '2000–2300' },
          ].map(row => (
            <View key={row.label} style={s.guideRow}>
              <Text style={s.guideLabel}>{row.label}</Text>
              <Text style={s.guideCut}>{row.cut} kcal</Text>
            </View>
          ))}
        </View>

        {/* Macro targets */}
        <View style={s.card}>
          <Text style={s.cardTitle}>MACRO TARGETS (CUT)</Text>
          {[
            { macro: 'Protein', target: '1.8–2.2g per kg bodyweight' },
            { macro: 'Carbs',   target: '40–50% of total calories'   },
            { macro: 'Fat',     target: '25–35% of total calories'   },
          ].map(m => (
            <View key={m.macro} style={s.macroRow}>
              <View style={s.macroDot} />
              <View>
                <Text style={s.macroName}>{m.macro}</Text>
                <Text style={s.macroTarget}>{m.target}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Data */}
        <View style={s.card}>
          <Text style={s.cardTitle}>DATA</Text>
          <TouchableOpacity style={s.dangerRow} onPress={clearToday}>
            <Text style={s.dangerText}>Clear today's log</Text>
          </TouchableOpacity>
          <View style={s.divider} />
          <TouchableOpacity style={s.dangerRow} onPress={clearAll}>
            <Text style={[s.dangerText, { color: '#ff6b6b' }]}>Reset all data</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.footer}>HealthStack v1.0 · Built with React Native</Text>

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
  card: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a' },
  cardTitle: { fontSize: 10, color: '#555', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14 },
  label: { fontSize: 15, fontWeight: '600', color: '#fff', marginBottom: 4 },
  hint: { fontSize: 12, color: '#444', marginBottom: 14 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { backgroundColor: '#222', borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a', paddingHorizontal: 14, paddingVertical: 10, fontSize: 20, fontWeight: '700', color: '#fff', width: 90, textAlign: 'center' },
  unit: { fontSize: 14, color: '#555' },
  saveBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  savedBtn: { backgroundColor: '#2a2a2a' },
  saveBtnText: { color: '#000', fontSize: 14, fontWeight: '700' },
  guideRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#222' },
  guideLabel: { fontSize: 14, color: '#aaa' },
  guideCut: { fontSize: 14, color: '#fff', fontWeight: '600' },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#222' },
  macroDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  macroName: { fontSize: 14, fontWeight: '600', color: '#fff' },
  macroTarget: { fontSize: 12, color: '#444', marginTop: 2 },
  dangerRow: { paddingVertical: 13 },
  dangerText: { fontSize: 15, color: '#aaa' },
  divider: { height: 1, backgroundColor: '#222' },
  footer: { textAlign: 'center', fontSize: 12, color: '#333', marginTop: 8 },
});