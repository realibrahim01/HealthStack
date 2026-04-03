import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView, StatusBar,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';

const FOOD_DB = [
  { name: 'Banana', cal: 89, protein: 1, carbs: 23, fat: 0 },
  { name: 'Apple', cal: 72, protein: 0, carbs: 19, fat: 0 },
  { name: 'Boiled egg', cal: 68, protein: 6, carbs: 0, fat: 5 },
  { name: 'Chicken breast (100g)', cal: 165, protein: 31, carbs: 0, fat: 4 },
  { name: 'Brown rice (1 cup)', cal: 215, protein: 5, carbs: 45, fat: 2 },
  { name: 'White rice (1 cup)', cal: 200, protein: 4, carbs: 45, fat: 0 },
  { name: 'Dal (1 cup)', cal: 180, protein: 12, carbs: 28, fat: 2 },
  { name: 'Roti (1 piece)', cal: 80, protein: 2, carbs: 15, fat: 2 },
  { name: 'Paneer (100g)', cal: 265, protein: 18, carbs: 3, fat: 20 },
  { name: 'Curd / yogurt (1 cup)', cal: 100, protein: 9, carbs: 11, fat: 0 },
  { name: 'Oats (1 cup cooked)', cal: 154, protein: 5, carbs: 27, fat: 3 },
  { name: 'Whey protein scoop', cal: 120, protein: 24, carbs: 3, fat: 2 },
  { name: 'Chapati', cal: 80, protein: 3, carbs: 16, fat: 1 },
  { name: 'Sambar (1 cup)', cal: 130, protein: 7, carbs: 18, fat: 3 },
  { name: 'Idli (1 pc)', cal: 58, protein: 2, carbs: 12, fat: 0 },
  { name: 'Rajma (1 cup)', cal: 220, protein: 15, carbs: 40, fat: 1 },
  { name: 'Egg white', cal: 17, protein: 4, carbs: 0, fat: 0 },
  { name: 'Sweet potato (100g)', cal: 86, protein: 2, carbs: 20, fat: 0 },
  { name: 'Peanut butter (1 tbsp)', cal: 94, protein: 4, carbs: 3, fat: 8 },
  { name: 'Maggi noodles (1 pack)', cal: 350, protein: 8, carbs: 48, fat: 14 },
  { name: 'Moong dal (1 cup)', cal: 212, protein: 14, carbs: 38, fat: 1 },
  { name: 'Soya chunks (30g)', cal: 100, protein: 14, carbs: 9, fat: 1 },
];

const TODAY_KEY = () => new Date().toISOString().split('T')[0];

export default function App() {
  const [goal, setGoal] = useState(1800);
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const [customCal, setCustomCal] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const savedGoal = await AsyncStorage.getItem('cal_goal');
      const savedMeals = await AsyncStorage.getItem('meals_' + TODAY_KEY());
      if (savedGoal) setGoal(parseInt(savedGoal));
      if (savedMeals) setMeals(JSON.parse(savedMeals));
    } catch (e) {}
  };

  const saveMeals = async (updatedMeals) => {
    await AsyncStorage.setItem('meals_' + TODAY_KEY(), JSON.stringify(updatedMeals));
  };

  const onSearch = (text) => {
    setSearch(text);
    setSelected(null);
    if (!text.trim()) { setSuggestions([]); return; }
    const results = FOOD_DB.filter(f =>
      f.name.toLowerCase().includes(text.toLowerCase())
    ).slice(0, 6);
    setSuggestions(results);
  };

  const selectFood = (food) => {
    setSearch(food.name);
    setCustomCal(String(food.cal));
    setSelected(food);
    setSuggestions([]);
  };

  const addMeal = async () => {
    if (!search.trim() || !customCal) return;
    const cal = parseInt(customCal);
    if (!cal || cal < 1) return;
    const meal = selected
      ? { ...selected, id: Date.now() }
      : { name: search.trim(), cal, protein: 0, carbs: 0, fat: 0, id: Date.now() };
    const updated = [meal, ...meals];
    setMeals(updated);
    await saveMeals(updated);
    setSearch(''); setCustomCal(''); setSelected(null); setSuggestions([]);
  };

  const removeMeal = (id) => {
    Alert.alert('Remove meal', 'Delete this entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const updated = meals.filter(m => m.id !== id);
        setMeals(updated);
        await saveMeals(updated);
      }},
    ]);
  };

  const total = meals.reduce((s, m) => s + m.cal, 0);
  const remaining = goal - total;
  const pct = Math.min(100, Math.round((total / goal) * 100));
  const barColor = pct >= 100 ? '#e24b4a' : pct >= 85 ? '#ba7517' : '#3b6d11';

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>

        <FlatList
          data={meals}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View>
              {/* Header */}
              <View style={s.header}>
                <Text style={s.headerTitle}>Calorie Tracker</Text>
                <Text style={s.headerSub}>Today — cut mode</Text>
              </View>

              {/* Metric cards */}
              <View style={s.cards}>
                <View style={s.card}>
                  <Text style={s.cardLabel}>Goal</Text>
                  <Text style={s.cardValue}>{goal}</Text>
                  <Text style={s.cardUnit}>kcal</Text>
                </View>
                <View style={s.card}>
                  <Text style={s.cardLabel}>Consumed</Text>
                  <Text style={[s.cardValue, { color: barColor }]}>{total}</Text>
                  <Text style={s.cardUnit}>kcal</Text>
                </View>
                <View style={s.card}>
                  <Text style={s.cardLabel}>Remaining</Text>
                  <Text style={[s.cardValue, { color: remaining >= 0 ? '#3b6d11' : '#e24b4a' }]}>
                    {Math.abs(remaining)}
                  </Text>
                  <Text style={s.cardUnit}>{remaining >= 0 ? 'left' : 'over'}</Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={s.progressWrap}>
                <View style={s.progressBg}>
                  <View style={[s.progressFill, { width: pct + '%', backgroundColor: barColor }]} />
                </View>
                <Text style={s.progressPct}>{pct}%</Text>
              </View>

              {/* Macros */}
              <View style={s.macros}>
                {[
                  { label: 'Protein', val: meals.reduce((s,m)=>s+m.protein,0)+'g' },
                  { label: 'Carbs',   val: meals.reduce((s,m)=>s+m.carbs,0)+'g' },
                  { label: 'Fat',     val: meals.reduce((s,m)=>s+m.fat,0)+'g' },
                ].map(m => (
                  <View key={m.label} style={s.macroItem}>
                    <Text style={s.macroLabel}>{m.label}</Text>
                    <Text style={s.macroVal}>{m.val}</Text>
                  </View>
                ))}
              </View>

              {/* Search input */}
              <View style={s.inputSection}>
                <Text style={s.sectionTitle}>ADD FOOD</Text>
                <View style={s.inputRow}>
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    placeholder="Search food..."
                    value={search}
                    onChangeText={onSearch}
                  />
                  <TextInput
                    style={[s.input, { width: 80 }]}
                    placeholder="kcal"
                    value={customCal}
                    onChangeText={setCustomCal}
                    keyboardType="numeric"
                  />
                  <TouchableOpacity style={s.addBtn} onPress={addMeal}>
                    <Text style={s.addBtnText}>+ Add</Text>
                  </TouchableOpacity>
                </View>

                {/* Suggestions */}
                {suggestions.length > 0 && (
                  <View style={s.suggestions}>
                    {suggestions.map(f => (
                      <TouchableOpacity key={f.name} style={s.suggItem} onPress={() => selectFood(f)}>
                        <Text style={s.suggName}>{f.name}</Text>
                        <Text style={s.suggCal}>{f.cal} kcal</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Meal list header */}
              {meals.length > 0 && (
                <Text style={[s.sectionTitle, { marginHorizontal: 16, marginBottom: 4 }]}>TODAY'S MEALS</Text>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={s.mealItem} onLongPress={() => removeMeal(item.id)}>
              <View>
                <Text style={s.mealName}>{item.name}</Text>
                <Text style={s.mealMacro}>{item.protein}g protein · {item.carbs}g carbs · {item.fat}g fat</Text>
              </View>
              <Text style={s.mealCal}>{item.cal} kcal</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={s.empty}>No meals logged yet. Search above to add food.</Text>
          }
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8f8f6' },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#1a1a1a' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  cards: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 0.5, borderColor: '#e0e0e0' },
  cardLabel: { fontSize: 11, color: '#999', marginBottom: 4 },
  cardValue: { fontSize: 22, fontWeight: '600', color: '#1a1a1a' },
  cardUnit: { fontSize: 11, color: '#aaa', marginTop: 2 },
  progressWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12, gap: 8 },
  progressBg: { flex: 1, height: 8, backgroundColor: '#e8e8e8', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  progressPct: { fontSize: 12, color: '#888', minWidth: 36, textAlign: 'right' },
  macros: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 16 },
  macroItem: { flex: 1, backgroundColor: '#fff', borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 0.5, borderColor: '#e0e0e0' },
  macroLabel: { fontSize: 11, color: '#999' },
  macroVal: { fontSize: 16, fontWeight: '500', color: '#1a1a1a', marginTop: 2 },
  inputSection: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 11, fontWeight: '600', color: '#999', letterSpacing: 0.8, marginBottom: 8 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#1a1a1a' },
  addBtn: { backgroundColor: '#1a1a1a', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  suggestions: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 0.5, borderColor: '#ddd', marginTop: 6, overflow: 'hidden' },
  suggItem: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  suggName: { fontSize: 14, color: '#1a1a1a' },
  suggCal: { fontSize: 13, color: '#888' },
  mealItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 8, borderRadius: 12, padding: 14, borderWidth: 0.5, borderColor: '#e8e8e8' },
  mealName: { fontSize: 14, fontWeight: '500', color: '#1a1a1a', marginBottom: 3 },
  mealMacro: { fontSize: 12, color: '#aaa' },
  mealCal: { fontSize: 16, fontWeight: '600', color: '#3b6d11' },
  empty: { textAlign: 'center', color: '#bbb', fontSize: 14, marginTop: 32, paddingHorizontal: 32 },
});