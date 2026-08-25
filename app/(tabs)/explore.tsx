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
      <StatusBar barStyle="dark-content" backgroundColor="#F7F3EA" />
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
              placeholderTextColor="#9A9387"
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
            <Text style={s.dangerText}>Clear today log</Text>
          </TouchableOpacity>
          <View style={s.divider} />
          <TouchableOpacity style={s.dangerRow} onPress={clearAll}>
            <Text style={[s.dangerText, { color: '#D94841' }]}>Reset all data</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.footer}>HealthStack v1.0 · Built with React Native</Text>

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
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E9E2D6' },
  cardTitle: { fontSize: 10, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 14, fontWeight: '800' },
  label: { fontSize: 15, fontWeight: '800', color: '#13231D', marginBottom: 4 },
  hint: { fontSize: 12, color: '#7F8B85', marginBottom: 14, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { backgroundColor: '#F8F5EF', borderRadius: 13, borderWidth: 1, borderColor: '#E6DED0', paddingHorizontal: 14, paddingVertical: 10, fontSize: 20, fontWeight: '900', color: '#13231D', width: 90, textAlign: 'center' },
  unit: { fontSize: 14, color: '#7F8B85', fontWeight: '700' },
  saveBtn: { flex: 1, backgroundColor: '#13231D', borderRadius: 13, paddingVertical: 12, alignItems: 'center' },
  savedBtn: { backgroundColor: '#20B486' },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  guideRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F0EAE0' },
  guideLabel: { fontSize: 14, color: '#536159', fontWeight: '700' },
  guideCut: { fontSize: 14, color: '#13231D', fontWeight: '900' },
  macroRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F0EAE0' },
  macroDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#20B486' },
  macroName: { fontSize: 14, fontWeight: '900', color: '#13231D' },
  macroTarget: { fontSize: 12, color: '#7F8B85', marginTop: 2, fontWeight: '600' },
  dangerRow: { paddingVertical: 13 },
  dangerText: { fontSize: 15, color: '#536159', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#F0EAE0' },
  footer: { textAlign: 'center', fontSize: 12, color: '#9A9387', marginTop: 8, fontWeight: '600' },
});
