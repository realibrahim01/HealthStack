import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView, StatusBar,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';

const FOOD_DB = [
  { name: 'Banana', calPer: 89, unit: 'piece', protein: 1.1, carbs: 23, fat: 0.3 },
  { name: 'Apple', calPer: 52, unit: '100g', protein: 0.3, carbs: 14, fat: 0.2 },
  { name: 'Orange', calPer: 47, unit: '100g', protein: 0.9, carbs: 12, fat: 0.1 },
  { name: 'Watermelon', calPer: 30, unit: '100g', protein: 0.6, carbs: 8, fat: 0.2 },
  { name: 'Mango', calPer: 60, unit: '100g', protein: 0.8, carbs: 15, fat: 0.4 },
  { name: 'Grapes', calPer: 69, unit: '100g', protein: 0.7, carbs: 18, fat: 0.2 },
  { name: 'Boiled egg', calPer: 68, unit: 'piece', protein: 6, carbs: 0.6, fat: 4.8 },
  { name: 'Egg white', calPer: 17, unit: 'piece', protein: 3.6, carbs: 0.2, fat: 0.1 },
  { name: 'Chicken breast', calPer: 165, unit: '100g', protein: 31, carbs: 0, fat: 3.6 },
  { name: 'Chicken thigh', calPer: 209, unit: '100g', protein: 26, carbs: 0, fat: 11 },
  { name: 'Mutton', calPer: 294, unit: '100g', protein: 25, carbs: 0, fat: 21 },
  { name: 'Fish (rohu)', calPer: 97, unit: '100g', protein: 17, carbs: 0, fat: 2.8 },
  { name: 'Tuna (canned)', calPer: 116, unit: '100g', protein: 26, carbs: 0, fat: 1 },
  { name: 'Paneer', calPer: 265, unit: '100g', protein: 18, carbs: 3, fat: 20 },
  { name: 'Tofu', calPer: 76, unit: '100g', protein: 8, carbs: 2, fat: 4 },
  { name: 'Soya chunks (dry)', calPer: 345, unit: '100g', protein: 52, carbs: 33, fat: 0.5 },
  { name: 'Whey protein scoop', calPer: 120, unit: 'scoop', protein: 24, carbs: 3, fat: 2 },
  { name: 'Brown rice (cooked)', calPer: 123, unit: '100g', protein: 2.7, carbs: 26, fat: 1 },
  { name: 'White rice (cooked)', calPer: 130, unit: '100g', protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Oats', calPer: 389, unit: '100g', protein: 17, carbs: 66, fat: 7 },
  { name: 'Roti / chapati', calPer: 80, unit: 'piece', protein: 3, carbs: 16, fat: 1 },
  { name: 'Bread (white)', calPer: 265, unit: '100g', protein: 9, carbs: 49, fat: 3 },
  { name: 'Bread (brown)', calPer: 247, unit: '100g', protein: 13, carbs: 41, fat: 3 },
  { name: 'Dal (cooked)', calPer: 116, unit: '100g', protein: 9, carbs: 20, fat: 0.4 },
  { name: 'Moong dal (cooked)', calPer: 105, unit: '100g', protein: 7, carbs: 19, fat: 0.4 },
  { name: 'Rajma (cooked)', calPer: 127, unit: '100g', protein: 8.7, carbs: 22, fat: 0.5 },
  { name: 'Chana (cooked)', calPer: 164, unit: '100g', protein: 8.9, carbs: 27, fat: 2.6 },
  { name: 'Sambar', calPer: 55, unit: '100g', protein: 3, carbs: 8, fat: 1.5 },
  { name: 'Idli', calPer: 58, unit: 'piece', protein: 2, carbs: 12, fat: 0.4 },
  { name: 'Dosa (plain)', calPer: 133, unit: 'piece', protein: 3, carbs: 25, fat: 2 },
  { name: 'Poha', calPer: 180, unit: '100g', protein: 3, carbs: 36, fat: 3 },
  { name: 'Upma', calPer: 150, unit: '100g', protein: 3.5, carbs: 22, fat: 5 },
  { name: 'Curd / yogurt', calPer: 61, unit: '100g', protein: 3.5, carbs: 4.7, fat: 3.3 },
  { name: 'Milk (full fat)', calPer: 61, unit: '100ml', protein: 3.2, carbs: 4.8, fat: 3.3 },
  { name: 'Milk (toned)', calPer: 44, unit: '100ml', protein: 3.2, carbs: 5, fat: 1.5 },
  { name: 'Almonds', calPer: 579, unit: '100g', protein: 21, carbs: 22, fat: 50 },
  { name: 'Peanuts', calPer: 567, unit: '100g', protein: 26, carbs: 16, fat: 49 },
  { name: 'Peanut butter', calPer: 588, unit: '100g', protein: 25, carbs: 20, fat: 50 },
  { name: 'Cashews', calPer: 553, unit: '100g', protein: 18, carbs: 30, fat: 44 },
  { name: 'Sweet potato', calPer: 86, unit: '100g', protein: 1.6, carbs: 20, fat: 0.1 },
  { name: 'Potato (boiled)', calPer: 87, unit: '100g', protein: 1.9, carbs: 20, fat: 0.1 },
  { name: 'Aloo sabzi', calPer: 150, unit: '100g', protein: 2, carbs: 22, fat: 6 },
  { name: 'Maggi noodles', calPer: 350, unit: 'pack', protein: 8, carbs: 48, fat: 14 },
  { name: 'Pizza slice', calPer: 285, unit: 'slice', protein: 12, carbs: 36, fat: 10 },
  { name: 'Burger (veg)', calPer: 290, unit: 'piece', protein: 8, carbs: 38, fat: 12 },
  { name: 'Olive oil', calPer: 884, unit: '100ml', protein: 0, carbs: 0, fat: 100 },
  { name: 'Ghee', calPer: 900, unit: '100g', protein: 0, carbs: 0, fat: 100 },
  { name: 'Coconut oil', calPer: 862, unit: '100ml', protein: 0, carbs: 0, fat: 100 },
  { name: 'Sugar', calPer: 387, unit: '100g', protein: 0, carbs: 100, fat: 0 },
  { name: 'Honey', calPer: 304, unit: '100g', protein: 0.3, carbs: 82, fat: 0 },
];

const TODAY_KEY = () => new Date().toISOString().split('T')[0];

export default function App() {
  const [goal, setGoal] = useState(1800);
  const [meals, setMeals] = useState([]);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState('100');
  const [selectedCategory, setSelectedCategory] = useState('Breakfast');
  const [streak, setStreak] = useState(0);
  const [water, setWater] = useState(0);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const savedGoal = await AsyncStorage.getItem('cal_goal');
      const savedMeals = await AsyncStorage.getItem('meals_' + TODAY_KEY());
      const saveWater = async (ml) => {
        await AsyncStorage.setItem('water_' + TODAY_KEY(), String(ml));
      };
      if (savedGoal) setGoal(parseInt(savedGoal));
      if (savedMeals) setMeals(JSON.parse(savedMeals));
      const s = await calcStreak();
      setStreak(s);
      const savedWater = await AsyncStorage.getItem('water_' + TODAY_KEY());
      if (savedWater) setWater(parseInt(savedWater));
    } catch (e) {}
  };

  const calcStreak = async () => {
  let streak = 0;
  let i = 1;
  while (true) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = 'meals_' + d.toISOString().split('T')[0];
    const meals = await AsyncStorage.getItem(key);
    if (meals && JSON.parse(meals).length > 0) {
      streak++;
      i++;
    } else break;
  }
  return streak;
};

  const saveMeals = async (updatedMeals) => {
    await AsyncStorage.setItem('meals_' + TODAY_KEY(), JSON.stringify(updatedMeals));
  };

  const onSearch = (text) => {
    setSearch(text);
    if (!text.trim()) { setSuggestions([]); return; }
    const results = FOOD_DB.filter(f =>
      f.name.toLowerCase().includes(text.toLowerCase())
    ).slice(0, 8);
    setSuggestions(results);
  };

  const openQuantityModal = (food) => {
    setSelectedFood(food);
    const isCountable = ['piece', 'scoop', 'pack', 'slice'].includes(food.unit);
    setQuantity(isCountable ? '1' : '100');
    setSuggestions([]);
    setSearch('');
    setSelectedCategory('Breakfast');
    setModalVisible(true);
  };

  const isCountable = (unit) => ['piece', 'scoop', 'pack', 'slice'].includes(unit);

  const calcCalories = () => {
    if (!selectedFood || !quantity) return 0;
    const qty = parseFloat(quantity) || 0;
    if (isCountable(selectedFood.unit)) {
      return Math.round(selectedFood.calPer * qty);
    }
    return Math.round((selectedFood.calPer / 100) * qty);
  };

  const calcMacro = (macro) => {
    if (!selectedFood || !quantity) return 0;
    const qty = parseFloat(quantity) || 0;
    if (isCountable(selectedFood.unit)) {
      return Math.round(selectedFood[macro] * qty * 10) / 10;
    }
    return Math.round((selectedFood[macro] / 100) * qty * 10) / 10;
  };

  const confirmAdd = async () => {
    const cal = calcCalories();
    if (!cal || cal < 1) return;
    const meal = {
      name: `${selectedFood.name} (${quantity}${isCountable(selectedFood.unit) ? ` ${selectedFood.unit}` : 'g'})`,
      cal,
      protein: calcMacro('protein'),
      carbs: calcMacro('carbs'),
      fat: calcMacro('fat'),
      id: Date.now(),
      category: selectedCategory,
    };
    const updated = [meal, ...meals];
    setMeals(updated);
    await saveMeals(updated);
    setModalVisible(false);
    setSelectedFood(null);
    setQuantity('100');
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
  const today = new Date().toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <FlatList
          data={meals}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          style={{ backgroundColor: '#111' }}
          ListHeaderComponent={
            <View style={s.container}>

              <View style={s.header}>
                <View>
                  <Text style={s.dateText}>{today}</Text>
                  <Text style={s.titleText}>HealthStack</Text>
                </View>
                {streak > 0 && (
                  <View style={s.streakBadge}>
                    <Text style={s.streakText}>{streak}d streak</Text>
                  </View>
                )}
                <View style={s.avatar}>
                  <Text style={s.avatarText}>I</Text>
                </View>
              </View>

              <View style={s.mainCard}>
                <View style={s.mainCardTop}>
                  <View>
                    <Text style={s.mainCardLabel}>calories consumed</Text>
                    <View style={s.mainCardRow}>
                      <Text style={s.mainCalNumber}>{total.toLocaleString()}</Text>
                      <Text style={s.mainCalGoal}> / {goal.toLocaleString()}</Text>
                    </View>
                  </View>
                  <View style={s.remainingBox}>
                    <Text style={s.remainingLabel}>left</Text>
                    <Text style={[s.remainingNumber, { color: remaining >= 0 ? '#fff' : '#ff6b6b' }]}>
                      {Math.abs(remaining).toLocaleString()}
                    </Text>
                  </View>
                </View>
                <View style={s.progressBg}>
                  <View style={[s.progressFill, {
                    width: pct + '%',
                    backgroundColor: pct >= 100 ? '#ff6b6b' : pct >= 85 ? '#f0a500' : '#fff'
                  }]} />
                </View>
                <Text style={s.progressPct}>{pct}% of daily goal</Text>
              </View>

              <View style={s.macroGrid}>
                {[
                  { label: 'Protein', val: Math.round(meals.reduce((s,m)=>s+m.protein,0)) },
                  { label: 'Carbs',   val: Math.round(meals.reduce((s,m)=>s+m.carbs,0)) },
                  { label: 'Fat',     val: Math.round(meals.reduce((s,m)=>s+m.fat,0)) },
                ].map(m => (
                  <View key={m.label} style={s.macroCard}>
                    <Text style={s.macroLabel}>{m.label}</Text>
                    <Text style={s.macroVal}>{m.val}<Text style={s.macroUnit}>g</Text></Text>
                  </View>
                ))}
              </View>

              <View style={s.card}>
                <Text style={s.cardTitle}>ADD FOOD</Text>
                <TextInput
                  style={s.searchInput}
                  placeholder="Search from 50+ foods..."
                  placeholderTextColor="#444"
                  value={search}
                  onChangeText={onSearch}
                />
                {suggestions.length > 0 && (
                  <View style={s.suggestions}>
                    {suggestions.map(f => (
                      <TouchableOpacity key={f.name} style={s.suggItem} onPress={() => openQuantityModal(f)}>
                        <View>
                          <Text style={s.suggName}>{f.name}</Text>
                          <Text style={s.suggUnit}>per {f.unit}</Text>
                        </View>
                        <Text style={s.suggCal}>{f.calPer} kcal</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <View style={s.card}>
                <Text style={s.cardTitle}>WATER INTAKE</Text>
                <View style={s.waterRow}>
                  <Text style={s.waterVal}>{water}<Text style={s.waterUnit}> ml</Text></Text>
                  <Text style={s.waterGoal}>/ 3000 ml</Text>
                </View>
                <View style={s.progressBg}>
                  <View style={[s.progressFill, {
                    width: Math.min(100, Math.round((water / 3000) * 100)) + '%',
                    backgroundColor: water >= 3000 ? '#4fc3f7' : '#fff'
                  }]} />
                </View>
                <View style={s.waterBtns}>
                  {[150, 250, 500].map(ml => (
                    <TouchableOpacity
                      key={ml}
                      style={s.waterBtn}
                      onPress={async () => {
                        const updated = water + ml;
                        setWater(updated);
                        await saveWater(updated);
                      }}
                    >
                      <Text style={s.waterBtnText}>+{ml}ml</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    style={[s.waterBtn, { borderColor: '#ff6b6b' }]}
                    onPress={async () => { setWater(0); await saveWater(0); }}
                  >
                    <Text style={[s.waterBtnText, { color: '#ff6b6b' }]}>Reset</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {meals.length > 0 && (
                <Text style={s.mealsHeader}>TODAY'S MEALS</Text>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={s.mealCard} onLongPress={() => removeMeal(item.id)}>
              <View style={s.mealLeft}>
                <Text style={s.mealName}>{item.name}</Text>
                <Text style={s.mealMacro}>{item.category} · {item.protein}g P · {item.carbs}g C · {item.fat}g F</Text>
              </View>
              <Text style={s.mealCal}>{item.cal}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={s.empty}>No meals logged yet. Search above to add food.</Text>
          }
          ListFooterComponent={<View style={{ height: 32 }} />}
        />
      </KeyboardAvoidingView>

      {/* Quantity Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{selectedFood?.name}</Text>
            <View style={s.categoryRow}>
              {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[s.catChip, selectedCategory === cat && s.catChipActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={[s.catChipText, selectedCategory === cat && s.catChipTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
                ))}
              </View>
            <Text style={s.modalSub}>
              {isCountable(selectedFood?.unit)
                ? `How many ${selectedFood?.unit}s?`
                : `How many grams / ml?`}
            </Text>

            <View style={s.qtyRow}>
              <TouchableOpacity
                style={s.qtyBtn}
                onPress={() => setQuantity(q => String(Math.max(1, (parseFloat(q)||0) - (isCountable(selectedFood?.unit) ? 1 : 10))))}
              >
                <Text style={s.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <TextInput
                style={s.qtyInput}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={s.qtyUnit}>{selectedFood?.unit}</Text>
              <TouchableOpacity
                style={s.qtyBtn}
                onPress={() => setQuantity(q => String((parseFloat(q)||0) + (isCountable(selectedFood?.unit) ? 1 : 10)))}
              >
                <Text style={s.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>

            {/* Live preview */}
            <View style={s.preview}>
              <View style={s.previewItem}>
                <Text style={s.previewVal}>{calcCalories()}</Text>
                <Text style={s.previewLabel}>kcal</Text>
              </View>
              <View style={s.previewItem}>
                <Text style={s.previewVal}>{calcMacro('protein')}g</Text>
                <Text style={s.previewLabel}>protein</Text>
              </View>
              <View style={s.previewItem}>
                <Text style={s.previewVal}>{calcMacro('carbs')}g</Text>
                <Text style={s.previewLabel}>carbs</Text>
              </View>
              <View style={s.previewItem}>
                <Text style={s.previewVal}>{calcMacro('fat')}g</Text>
                <Text style={s.previewLabel}>fat</Text>
              </View>
            </View>

            <View style={s.modalBtns}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={s.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.confirmBtn} onPress={confirmAdd}>
                <Text style={s.confirmBtnText}>Add to log</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#111' },
  container: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  dateText: { fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase' },
  titleText: { fontSize: 24, fontWeight: '700', color: '#fff', marginTop: 2 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#222', borderWidth: 1, borderColor: '#333', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#fff' },
  mainCard: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a' },
  mainCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  mainCardLabel: { fontSize: 11, color: '#555', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  mainCardRow: { flexDirection: 'row', alignItems: 'baseline' },
  mainCalNumber: { fontSize: 40, fontWeight: '700', color: '#fff', lineHeight: 44 },
  mainCalGoal: { fontSize: 16, color: '#555', fontWeight: '400' },
  remainingBox: { alignItems: 'flex-end' },
  remainingLabel: { fontSize: 11, color: '#555', marginBottom: 4 },
  remainingNumber: { fontSize: 24, fontWeight: '700' },
  progressBg: { backgroundColor: '#222', borderRadius: 6, height: 6, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: 6, borderRadius: 6 },
  progressPct: { fontSize: 11, color: '#555', textAlign: 'right' },
  macroGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  macroCard: { flex: 1, backgroundColor: '#1a1a1a', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#2a2a2a', alignItems: 'center' },
  macroLabel: { fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  macroVal: { fontSize: 20, fontWeight: '700', color: '#fff' },
  macroUnit: { fontSize: 12, fontWeight: '400', color: '#555' },
  card: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#2a2a2a' },
  cardTitle: { fontSize: 10, color: '#555', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 },
  searchInput: { backgroundColor: '#222', borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a', paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: '#fff' },
  suggestions: { marginTop: 8, borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a', overflow: 'hidden' },
  suggItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#222', backgroundColor: '#1e1e1e' },
  suggName: { fontSize: 13, color: '#fff', fontWeight: '500' },
  suggUnit: { fontSize: 11, color: '#444', marginTop: 2 },
  suggCal: { fontSize: 13, color: '#555' },
  mealsHeader: { fontSize: 10, color: '#555', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, paddingHorizontal: 16 },
  mealCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1a1a1a', marginHorizontal: 16, marginBottom: 8, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#2a2a2a' },
  mealLeft: { flex: 1, marginRight: 12 },
  mealName: { fontSize: 14, fontWeight: '600', color: '#fff', marginBottom: 3 },
  mealMacro: { fontSize: 11, color: '#444' },
  mealCal: { fontSize: 16, fontWeight: '700', color: '#fff' },
  empty: { textAlign: 'center', color: '#333', fontSize: 14, marginTop: 32, paddingHorizontal: 32 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#1a1a1a', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, borderWidth: 1, borderColor: '#2a2a2a' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#fff', marginBottom: 4 },
  modalSub: { fontSize: 13, color: '#555', marginBottom: 24 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 24 },
  qtyBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#222', borderWidth: 1, borderColor: '#2a2a2a', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 20, color: '#fff', fontWeight: '300' },
  qtyInput: { backgroundColor: '#222', borderRadius: 12, borderWidth: 1, borderColor: '#333', paddingHorizontal: 16, paddingVertical: 10, fontSize: 24, fontWeight: '700', color: '#fff', width: 100, textAlign: 'center' },
  qtyUnit: { fontSize: 14, color: '#555' },
  preview: { flexDirection: 'row', backgroundColor: '#222', borderRadius: 16, padding: 14, marginBottom: 20, gap: 8 },
  previewItem: { flex: 1, alignItems: 'center' },
  previewVal: { fontSize: 16, fontWeight: '700', color: '#fff' },
  previewLabel: { fontSize: 10, color: '#555', marginTop: 2 },
  modalBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, backgroundColor: '#222', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a2a' },
  cancelBtnText: { fontSize: 15, color: '#888', fontWeight: '600' },
  confirmBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  confirmBtnText: { fontSize: 15, color: '#000', fontWeight: '700' },
  categoryRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#222', borderWidth: 1, borderColor: '#2a2a2a' },
  catChipActive: { backgroundColor: '#fff' },
  catChipText: { fontSize: 12, color: '#555', fontWeight: '500' },
  catChipTextActive: { color: '#000' },
  streakBadge: { backgroundColor: '#222', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: '#2a2a2a', marginRight: 8 },
  streakText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  waterRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 10 },
  waterVal: { fontSize: 32, fontWeight: '700', color: '#fff' },
  waterUnit: { fontSize: 14, color: '#555', fontWeight: '400' },
  waterGoal: { fontSize: 13, color: '#444' },
  waterBtns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  waterBtn: { flex: 1, backgroundColor: '#222', borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#2a2a2a' },
  waterBtnText: { fontSize: 12, color: '#fff', fontWeight: '600' },
});