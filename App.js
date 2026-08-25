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
  { name: 'Banana', calPer: 89, unit: 'piece', protein: 1, carbs: 23, fat: 0 },
  { name: 'Apple', calPer: 72, unit: 'piece', protein: 0, carbs: 19, fat: 0 },
  { name: 'Boiled egg', calPer: 68, unit: 'piece', protein: 6, carbs: 0, fat: 5 },
  { name: 'Chicken breast', calPer: 165, unit: '100g', protein: 31, carbs: 0, fat: 4 },
  { name: 'Brown rice (cooked)', calPer: 123, unit: '100g', protein: 2.7, carbs: 26, fat: 1 },
  { name: 'White rice (cooked)', calPer: 130, unit: '100g', protein: 2.7, carbs: 28, fat: 0.3 },
  { name: 'Dal (cooked)', calPer: 116, unit: '100g', protein: 9, carbs: 20, fat: 0.4 },
  { name: 'Roti / chapati', calPer: 80, unit: 'piece', protein: 3, carbs: 16, fat: 1 },
  { name: 'Paneer', calPer: 265, unit: '100g', protein: 18, carbs: 3, fat: 20 },
  { name: 'Curd / yogurt', calPer: 61, unit: '100g', protein: 3.5, carbs: 4.7, fat: 3.3 },
  { name: 'Oats', calPer: 389, unit: '100g', protein: 17, carbs: 66, fat: 7 },
  { name: 'Whey protein scoop', calPer: 120, unit: 'scoop', protein: 24, carbs: 3, fat: 2 },
  { name: 'Sambar', calPer: 55, unit: '100g', protein: 3, carbs: 8, fat: 1.5 },
  { name: 'Idli', calPer: 58, unit: 'piece', protein: 2, carbs: 12, fat: 0.4 },
  { name: 'Rajma (cooked)', calPer: 127, unit: '100g', protein: 8.7, carbs: 22, fat: 0.5 },
  { name: 'Egg white', calPer: 17, unit: 'piece', protein: 4, carbs: 0, fat: 0 },
  { name: 'Sweet potato', calPer: 86, unit: '100g', protein: 2, carbs: 20, fat: 0 },
  { name: 'Peanut butter', calPer: 588, unit: '100g', protein: 25, carbs: 20, fat: 50 },
  { name: 'Maggi noodles', calPer: 350, unit: 'pack', protein: 8, carbs: 48, fat: 14 },
  { name: 'Moong dal (cooked)', calPer: 105, unit: '100g', protein: 7, carbs: 19, fat: 0.4 },
  { name: 'Soya chunks (dry)', calPer: 345, unit: '100g', protein: 52, carbs: 33, fat: 0.5 },
  { name: 'McAloo Tikki burger', calPer: 340, unit: 'piece', protein: 7, carbs: 48, fat: 14 },
  { name: 'McChicken burger', calPer: 400, unit: 'piece', protein: 18, carbs: 42, fat: 18 },
  { name: 'Big Mac', calPer: 563, unit: 'piece', protein: 26, carbs: 46, fat: 30 },
  { name: 'McVeggie burger', calPer: 380, unit: 'piece', protein: 9, carbs: 50, fat: 16 },
  { name: 'French fries (medium)', calPer: 320, unit: 'piece', protein: 4, carbs: 42, fat: 15 },
  { name: 'French fries (large)', calPer: 490, unit: 'piece', protein: 6, carbs: 64, fat: 23 },
  { name: 'KFC chicken (1 pc)', calPer: 290, unit: 'piece', protein: 20, carbs: 14, fat: 17 },
  { name: 'KFC zinger burger', calPer: 450, unit: 'piece', protein: 22, carbs: 48, fat: 20 },
  { name: 'Dominos margherita (1 slice)', calPer: 200, unit: 'slice', protein: 8, carbs: 28, fat: 7 },
  { name: 'Dominos pepperoni (1 slice)', calPer: 260, unit: 'slice', protein: 11, carbs: 28, fat: 12 },
  { name: 'Subway veggie 6 inch', calPer: 230, unit: 'piece', protein: 9, carbs: 44, fat: 3 },
  { name: 'Subway chicken 6 inch', calPer: 310, unit: 'piece', protein: 23, carbs: 44, fat: 6 },
  { name: 'Shawarma (chicken)', calPer: 380, unit: 'piece', protein: 22, carbs: 38, fat: 14 },
  { name: 'Frankie (chicken)', calPer: 320, unit: 'piece', protein: 16, carbs: 38, fat: 10 },
  { name: 'Frankie (veg)', calPer: 260, unit: 'piece', protein: 7, carbs: 42, fat: 8 },
  { name: 'Samosa', calPer: 130, unit: 'piece', protein: 2, carbs: 16, fat: 7 },
  { name: 'Bread pakora', calPer: 180, unit: 'piece', protein: 4, carbs: 22, fat: 8 },
  { name: 'Paneer tikka (3 pcs)', calPer: 280, unit: 'piece', protein: 16, carbs: 6, fat: 20 },
  { name: 'Chicken tikka (3 pcs)', calPer: 200, unit: 'piece', protein: 24, carbs: 4, fat: 10 },
  { name: 'Tandoori chicken (half)', calPer: 320, unit: 'piece', protein: 42, carbs: 4, fat: 14 },
  { name: 'Gulab jamun', calPer: 150, unit: 'piece', protein: 2, carbs: 26, fat: 5 },
  { name: 'Rasgulla', calPer: 100, unit: 'piece', protein: 2, carbs: 20, fat: 1 },
  { name: 'Jalebi', calPer: 150, unit: 'piece', protein: 1, carbs: 30, fat: 4 },
  { name: 'Halwa (suji)', calPer: 200, unit: '100g', protein: 3, carbs: 32, fat: 8 },
  { name: 'Kheer', calPer: 150, unit: '100g', protein: 4, carbs: 24, fat: 4 },
  { name: 'Ice cream (vanilla scoop)', calPer: 140, unit: 'piece', protein: 2, carbs: 20, fat: 6 },
  { name: 'Coca Cola (300ml)', calPer: 129, unit: 'piece', protein: 0, carbs: 33, fat: 0 },
  { name: 'Pepsi (300ml)', calPer: 126, unit: 'piece', protein: 0, carbs: 32, fat: 0 },
  { name: 'Sprite (300ml)', calPer: 117, unit: 'piece', protein: 0, carbs: 30, fat: 0 },
  { name: 'Limca (300ml)', calPer: 120, unit: 'piece', protein: 0, carbs: 30, fat: 0 },
  { name: 'Thums Up (300ml)', calPer: 129, unit: 'piece', protein: 0, carbs: 33, fat: 0 },
  { name: 'Red Bull (250ml)', calPer: 113, unit: 'piece', protein: 1, carbs: 28, fat: 0 },
  { name: 'Monster energy (500ml)', calPer: 225, unit: 'piece', protein: 0, carbs: 54, fat: 0 },
  { name: 'Tropicana orange (200ml)', calPer: 90, unit: 'piece', protein: 0.5, carbs: 22, fat: 0 },
  { name: 'Real fruit juice (200ml)', calPer: 96, unit: 'piece', protein: 0.4, carbs: 24, fat: 0 },
  { name: 'Frooti (200ml)', calPer: 100, unit: 'piece', protein: 0, carbs: 25, fat: 0 },
  { name: 'Maaza (250ml)', calPer: 125, unit: 'piece', protein: 0, carbs: 31, fat: 0 },
  { name: 'Appy Fizz (250ml)', calPer: 120, unit: 'piece', protein: 0, carbs: 30, fat: 0 },
  { name: 'Protein shake (whey + milk)', calPer: 280, unit: 'piece', protein: 30, carbs: 20, fat: 6 },
  { name: 'Oreo (3 biscuits)', calPer: 160, unit: 'piece', protein: 2, carbs: 24, fat: 7 },
  { name: 'Parle G (4 biscuits)', calPer: 120, unit: 'piece', protein: 2, carbs: 20, fat: 4 },
  { name: 'Bourbon biscuit (2 pcs)', calPer: 100, unit: 'piece', protein: 1, carbs: 16, fat: 4 },
  { name: 'Lays chips (small pack)', calPer: 130, unit: 'piece', protein: 2, carbs: 16, fat: 7 },
  { name: 'Kurkure (small pack)', calPer: 120, unit: 'piece', protein: 2, carbs: 16, fat: 6 },
  { name: 'Popcorn (salted, 30g)', calPer: 110, unit: 'piece', protein: 3, carbs: 20, fat: 2 },
  { name: 'Sprouts (mixed)', calPer: 98, unit: '100g', protein: 7, carbs: 18, fat: 0.5 },
  { name: 'Palak paneer', calPer: 180, unit: '100g', protein: 8, carbs: 6, fat: 14 },
  { name: 'Bhindi sabzi', calPer: 90, unit: '100g', protein: 2, carbs: 10, fat: 5 },
  { name: 'Chole', calPer: 180, unit: '100g', protein: 9, carbs: 28, fat: 4 },
  { name: 'Uttapam', calPer: 175, unit: 'piece', protein: 4, carbs: 28, fat: 5 },
  { name: 'Lassi (sweet)', calPer: 150, unit: '100ml', protein: 4, carbs: 22, fat: 4 },
  { name: 'Lassi (salted)', calPer: 70, unit: '100ml', protein: 3.5, carbs: 5, fat: 3 },
  { name: 'Coconut water', calPer: 19, unit: '100ml', protein: 0.7, carbs: 4, fat: 0.2 },
  { name: 'Protein bar', calPer: 200, unit: 'piece', protein: 20, carbs: 22, fat: 7 },
  { name: 'Masala oats', calPer: 160, unit: '100g', protein: 5, carbs: 28, fat: 3 },
  { name: 'Muesli', calPer: 360, unit: '100g', protein: 10, carbs: 66, fat: 6 },
  { name: 'Cornflakes', calPer: 357, unit: '100g', protein: 7, carbs: 84, fat: 0.4 },
  { name: 'Puffed rice (murmura)', calPer: 402, unit: '100g', protein: 6, carbs: 90, fat: 0.5 },
  { name: 'Bhel puri', calPer: 180, unit: '100g', protein: 4, carbs: 32, fat: 4 },
  { name: 'Vada pav', calPer: 290, unit: 'piece', protein: 6, carbs: 42, fat: 11 },
  { name: 'Pav bhaji', calPer: 250, unit: '100g', protein: 6, carbs: 38, fat: 9 },
  { name: 'Dhokla', calPer: 160, unit: '100g', protein: 5, carbs: 28, fat: 3 },
  { name: 'Khandvi', calPer: 185, unit: '100g', protein: 7, carbs: 22, fat: 8 },
  { name: 'Thepla', calPer: 170, unit: 'piece', protein: 4, carbs: 24, fat: 6 },
  { name: 'Paratha (plain)', calPer: 260, unit: 'piece', protein: 5, carbs: 36, fat: 10 },
  { name: 'Paratha (aloo)', calPer: 300, unit: 'piece', protein: 6, carbs: 42, fat: 12 },
  { name: 'Puri', calPer: 150, unit: 'piece', protein: 2, carbs: 18, fat: 7 },
  { name: 'Naan', calPer: 310, unit: 'piece', protein: 9, carbs: 56, fat: 5 },
  { name: 'Biryani (chicken)', calPer: 200, unit: '100g', protein: 11, carbs: 28, fat: 5 },
  { name: 'Biryani (veg)', calPer: 160, unit: '100g', protein: 4, carbs: 30, fat: 3 },
  { name: 'Fried rice', calPer: 185, unit: '100g', protein: 5, carbs: 32, fat: 5 },
  { name: 'Khichdi', calPer: 130, unit: '100g', protein: 5, carbs: 24, fat: 2 },
  { name: 'Kadhi', calPer: 80, unit: '100g', protein: 3, carbs: 8, fat: 4 },
  { name: 'Baingan bharta', calPer: 90, unit: '100g', protein: 2, carbs: 8, fat: 5 },
  { name: 'Lauki sabzi', calPer: 55, unit: '100g', protein: 1, carbs: 7, fat: 2 },
  { name: 'Gobi sabzi', calPer: 80, unit: '100g', protein: 2, carbs: 8, fat: 4 },
  { name: 'Matar paneer', calPer: 200, unit: '100g', protein: 9, carbs: 10, fat: 14 },
  { name: 'Butter chicken', calPer: 175, unit: '100g', protein: 15, carbs: 6, fat: 10 },
  { name: 'Dal makhani', calPer: 160, unit: '100g', protein: 8, carbs: 18, fat: 7 },
  { name: 'Egg bhurji', calPer: 180, unit: '100g', protein: 12, carbs: 4, fat: 13 },
  { name: 'Omelette (2 egg)', calPer: 190, unit: 'piece', protein: 13, carbs: 2, fat: 14 },
  { name: 'Poached egg', calPer: 68, unit: 'piece', protein: 6, carbs: 0.5, fat: 5 },
  { name: 'Greek yogurt', calPer: 59, unit: '100g', protein: 10, carbs: 3.6, fat: 0.4 },
  { name: 'Cottage cheese (low fat)', calPer: 72, unit: '100g', protein: 12, carbs: 3, fat: 1 },
  { name: 'Skimmed milk', calPer: 34, unit: '100ml', protein: 3.4, carbs: 5, fat: 0.1 },
  { name: 'Soya milk', calPer: 43, unit: '100ml', protein: 3.3, carbs: 2.9, fat: 1.8 },
  { name: 'Banana shake', calPer: 180, unit: '100ml', protein: 4, carbs: 32, fat: 3 },
  { name: 'Mango shake', calPer: 190, unit: '100ml', protein: 3, carbs: 36, fat: 3 },
  { name: 'Black coffee', calPer: 5, unit: '100ml', protein: 0.3, carbs: 0, fat: 0 },
  { name: 'Milk tea (chai)', calPer: 45, unit: '100ml', protein: 1.5, carbs: 6, fat: 1.5 },
  { name: 'Green tea', calPer: 2, unit: '100ml', protein: 0, carbs: 0.5, fat: 0 },
  { name: 'Walnuts', calPer: 654, unit: '100g', protein: 15, carbs: 14, fat: 65 },
  { name: 'Pistachios', calPer: 562, unit: '100g', protein: 20, carbs: 28, fat: 45 },
  { name: 'Dates', calPer: 282, unit: '100g', protein: 2.5, carbs: 75, fat: 0.4 },
  { name: 'Raisins', calPer: 299, unit: '100g', protein: 3, carbs: 79, fat: 0.5 },
  { name: 'Dark chocolate (70%)', calPer: 598, unit: '100g', protein: 8, carbs: 46, fat: 43 },
  { name: 'Orange', calPer: 47, unit: '100g', protein: 0.9, carbs: 12, fat: 0.1 },
  { name: 'Watermelon', calPer: 30, unit: '100g', protein: 0.6, carbs: 8, fat: 0.2 },
  { name: 'Mango', calPer: 60, unit: '100g', protein: 0.8, carbs: 15, fat: 0.4 },
  { name: 'Grapes', calPer: 69, unit: '100g', protein: 0.7, carbs: 18, fat: 0.2 },
  { name: 'Chicken thigh', calPer: 209, unit: '100g', protein: 26, carbs: 0, fat: 11 },
  { name: 'Mutton', calPer: 294, unit: '100g', protein: 25, carbs: 0, fat: 21 },
  { name: 'Fish (rohu)', calPer: 97, unit: '100g', protein: 17, carbs: 0, fat: 2.8 },
  { name: 'Tuna (canned)', calPer: 116, unit: '100g', protein: 26, carbs: 0, fat: 1 },
  { name: 'Tofu', calPer: 76, unit: '100g', protein: 8, carbs: 2, fat: 4 },
  { name: 'Bread (white)', calPer: 265, unit: '100g', protein: 9, carbs: 49, fat: 3 },
  { name: 'Bread (brown)', calPer: 247, unit: '100g', protein: 13, carbs: 41, fat: 3 },
  { name: 'Chana (cooked)', calPer: 164, unit: '100g', protein: 8.9, carbs: 27, fat: 2.6 },
  { name: 'Dosa (plain)', calPer: 133, unit: 'piece', protein: 3, carbs: 25, fat: 2 },
  { name: 'Poha', calPer: 180, unit: '100g', protein: 3, carbs: 36, fat: 3 },
  { name: 'Upma', calPer: 150, unit: '100g', protein: 3.5, carbs: 22, fat: 5 },
  { name: 'Milk (full fat)', calPer: 61, unit: '100ml', protein: 3.2, carbs: 4.8, fat: 3.3 },
  { name: 'Milk (toned)', calPer: 44, unit: '100ml', protein: 3.2, carbs: 5, fat: 1.5 },
  { name: 'Almonds', calPer: 579, unit: '100g', protein: 21, carbs: 22, fat: 50 },
  { name: 'Peanuts', calPer: 567, unit: '100g', protein: 26, carbs: 16, fat: 49 },
  { name: 'Cashews', calPer: 553, unit: '100g', protein: 18, carbs: 30, fat: 44 },
  { name: 'Potato (boiled)', calPer: 87, unit: '100g', protein: 1.9, carbs: 20, fat: 0.1 },
  { name: 'Aloo sabzi', calPer: 150, unit: '100g', protein: 2, carbs: 22, fat: 6 },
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
    } catch {}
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
                <Text style={[s.sectionTitle, { marginHorizontal: 16, marginBottom: 4 }]}>TODAY&apos;S MEALS</Text>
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