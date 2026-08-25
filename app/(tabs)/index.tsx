import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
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
  { name: 'Fried Chicken', calPer: 246, unit: '100g', protein: 25, carbs: 10, fat: 20 },
];

const TODAY_KEY = () => new Date().toISOString().split('T')[0];
const COUNTABLE = ['piece', 'scoop', 'pack', 'slice'];

export default function App() {
  const [goal, setGoal] = useState(1800);
  const [meals, setMeals] = useState([]);
  const [water, setWater] = useState(0);
  const [streak, setStreak] = useState(0);
  const [search, setSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState('100');
  const [selectedCategory, setSelectedCategory] = useState('Breakfast');
  const [aiModal, setAiModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const savedGoal = await AsyncStorage.getItem('cal_goal');
      const savedMeals = await AsyncStorage.getItem('meals_' + TODAY_KEY());
      const savedWater = await AsyncStorage.getItem('water_' + TODAY_KEY());
      if (savedGoal) setGoal(parseInt(savedGoal));
      if (savedMeals) setMeals(JSON.parse(savedMeals));
      if (savedWater) setWater(parseInt(savedWater));
      const s = await calcStreak();
      setStreak(s);
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const calcStreak = async () => {
    let streak = 0;
    let i = 1;
    while (true) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = 'meals_' + d.toISOString().split('T')[0];
      const m = await AsyncStorage.getItem(key);
      if (m && JSON.parse(m).length > 0) { streak++; i++; }
      else break;
    }
    return streak;
  };

  const saveMeals = async (updated) => {
    await AsyncStorage.setItem('meals_' + TODAY_KEY(), JSON.stringify(updated));
  };

  const saveWater = async (ml) => {
    await AsyncStorage.setItem('water_' + TODAY_KEY(), String(ml));
  };

  const getAISuggestions = async () => {
    setAiLoading(true);
    setAiModal(true);
    setAiSuggestions([]);

    const remainingCals = goal - meals.reduce((s, m) => s + m.cal, 0);
    const totalProtein = Math.round(meals.reduce((s, m) => s + m.protein, 0));
    const totalCarbs = Math.round(meals.reduce((s, m) => s + m.carbs, 0));
    const totalFat = Math.round(meals.reduce((s, m) => s + m.fat, 0));
    const loggedMeals = meals.map(m => m.name).join(', ') || 'nothing yet';

    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://api.groq.com/openai/v1/chat/completions');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Authorization', 'Bearer YOUR_GROQ_API_KEY');

    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return;
      try {
        const data = JSON.parse(xhr.responseText);
        if (data.error) {
          Alert.alert('Groq Error', data.error.message);
          setAiModal(false);
          setAiLoading(false);
          return;
        }
        const text = data.choices[0].message.content;
        const clean = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(clean);
        setAiSuggestions(parsed);
      } catch (e) {
        Alert.alert('Error', String(e));
        setAiModal(false);
      }
      setAiLoading(false);
    };

    xhr.onerror = () => {
      Alert.alert('Network Error', 'Status: ' + xhr.status);
      setAiModal(false);
      setAiLoading(false);
    };

    xhr.send(JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 500,
      messages: [
        {
          role: 'system',
          content: 'You are a nutrition assistant. Always reply with valid JSON array only. No markdown, no explanation, no extra text.',
        },
        {
          role: 'user',
          content: `Remaining calories: ${remainingCals}. Protein eaten: ${totalProtein}g, Carbs: ${totalCarbs}g, Fat: ${totalFat}g. Already eaten: ${loggedMeals}. Suggest 3 Indian meals. JSON format: [{"name":"meal","calories":100,"protein":10,"carbs":20,"fat":5,"reason":"why"}]`,
        },
      ],
    }));
  };

  const onSearch = (text) => {
    setSearch(text);
    if (!text.trim()) { setSuggestions([]); return; }
    setSuggestions(FOOD_DB.filter(f => f.name.toLowerCase().includes(text.toLowerCase())).slice(0, 8));
  };

  const openQuantityModal = (food) => {
    setSelectedFood(food);
    setQuantity(COUNTABLE.includes(food.unit) ? '1' : '100');
    setSuggestions([]);
    setSearch('');
    setSelectedCategory('Breakfast');
    setModalVisible(true);
  };

  const calcCalories = () => {
    if (!selectedFood || !quantity) return 0;
    const qty = parseFloat(quantity) || 0;
    return COUNTABLE.includes(selectedFood.unit)
      ? Math.round(selectedFood.calPer * qty)
      : Math.round((selectedFood.calPer / 100) * qty);
  };

  const calcMacro = (macro) => {
    if (!selectedFood || !quantity) return 0;
    const qty = parseFloat(quantity) || 0;
    return COUNTABLE.includes(selectedFood.unit)
      ? Math.round(selectedFood[macro] * qty * 10) / 10
      : Math.round((selectedFood[macro] / 100) * qty * 10) / 10;
  };

  const confirmAdd = async () => {
    const cal = calcCalories();
    if (!cal || cal < 1) return;
    const countable = COUNTABLE.includes(selectedFood.unit);
    const meal = {
      name: `${selectedFood.name} (${quantity}${countable ? ` ${selectedFood.unit}` : 'g'})`,
      cal,
      protein: calcMacro('protein'),
      carbs: calcMacro('carbs'),
      fat: calcMacro('fat'),
      category: selectedCategory,
      id: Date.now(),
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
      <StatusBar barStyle="dark-content" backgroundColor="#F7F3EA" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <FlatList
          data={meals}
          keyExtractor={item => String(item.id)}
          keyboardShouldPersistTaps="handled"
          style={{ backgroundColor: '#F7F3EA' }}
          ListHeaderComponent={
            <View style={s.container}>

              <View style={s.header}>
                <View>
                  <Text style={s.dateText}>{today}</Text>
                  <Text style={s.titleText}>HealthStack</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {streak > 0 && (
                    <View style={s.streakBadge}>
                      <Text style={s.streakText}>{streak}d streak</Text>
                    </View>
                  )}
                  <View style={s.avatar}>
                    <Text style={s.avatarText}>I</Text>
                  </View>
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
                    <Text style={[s.remainingNumber, { color: remaining >= 0 ? '#0F4C3A' : '#D94841' }]}>
                      {Math.abs(remaining).toLocaleString()}
                    </Text>
                  </View>
                </View>
                <View style={s.progressBg}>
                  <View style={[s.progressFill, {
                    width: pct + '%',
                    backgroundColor: pct >= 100 ? '#D94841' : pct >= 85 ? '#E29B27' : '#20B486'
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
                  placeholderTextColor="#9A9387"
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
                    backgroundColor: water >= 3000 ? '#2F9ED8' : '#3AB7D8'
                  }]} />
                </View>
                <View style={s.waterBtns}>
                  {[150, 250, 500].map(ml => (
                    <TouchableOpacity key={ml} style={s.waterBtn} onPress={async () => {
                      const updated = water + ml;
                      setWater(updated);
                      await saveWater(updated);
                    }}>
                      <Text style={s.waterBtnText}>+{ml}ml</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity style={[s.waterBtn, { borderColor: '#F0B8B4', backgroundColor: '#FFF5F4' }]} onPress={async () => {
                    setWater(0); await saveWater(0);
                  }}>
                    <Text style={[s.waterBtnText, { color: '#D94841' }]}>Reset</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity style={s.aiBtn} onPress={getAISuggestions}>
                <Text style={s.aiBtnText}>Get AI meal suggestions</Text>
                <Text style={s.aiBtnSub}>Based on your remaining {remaining} kcal</Text>
              </TouchableOpacity>

              {meals.length > 0 && (
                <Text style={s.mealsHeader}>TODAY MEALS</Text>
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
                  <Text style={[s.catChipText, selectedCategory === cat && s.catChipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.modalSub}>
              {COUNTABLE.includes(selectedFood?.unit)
                ? `How many ${selectedFood?.unit}s?`
                : `How many grams / ml?`}
            </Text>

            <View style={s.qtyRow}>
              <TouchableOpacity style={s.qtyBtn} onPress={() =>
                setQuantity(q => String(Math.max(1, (parseFloat(q)||0) - (COUNTABLE.includes(selectedFood?.unit) ? 1 : 10))))
              }>
                <Text style={s.qtyBtnText}>-</Text>
              </TouchableOpacity>
              <TextInput
                style={s.qtyInput}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={s.qtyUnitText}>{selectedFood?.unit}</Text>
              <TouchableOpacity style={s.qtyBtn} onPress={() =>
                setQuantity(q => String((parseFloat(q)||0) + (COUNTABLE.includes(selectedFood?.unit) ? 1 : 10)))
              }>
                <Text style={s.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>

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

      {/* AI Modal */}
      <Modal visible={aiModal} transparent animationType="slide">
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>AI Suggestions</Text>
            <Text style={s.modalSub}>Based on your remaining calories</Text>

            {aiLoading ? (
              <View style={{ alignItems: 'center', paddingVertical: 32 }}>
                <Text style={{ color: '#536159', fontSize: 14, fontWeight: '700' }}>Thinking...</Text>
              </View>
            ) : (
              aiSuggestions.map((item, i) => (
                <View key={i} style={s.aiCard}>
                  <View style={s.aiCardTop}>
                    <Text style={s.aiMealName}>{item.name}</Text>
                    <Text style={s.aiMealCal}>{item.calories} kcal</Text>
                  </View>
                  <Text style={s.aiMacros}>{item.protein}g P · {item.carbs}g C · {item.fat}g F</Text>
                  <Text style={s.aiReason}>{item.reason}</Text>
                </View>
              ))
            )}

            <TouchableOpacity style={s.cancelBtn} onPress={() => setAiModal(false)}>
              <Text style={s.cancelBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F3EA' },
  container: { padding: 16, paddingBottom: 6 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  dateText: { fontSize: 11, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase' },
  titleText: { fontSize: 28, fontWeight: '800', color: '#13231D', marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#13231D', alignItems: 'center', justifyContent: 'center', shadowColor: '#13231D', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  avatarText: { fontSize: 16, fontWeight: '800', color: '#F7F3EA' },
  streakBadge: { backgroundColor: '#EAF6EF', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: '#CBE8D7', marginRight: 8 },
  streakText: { fontSize: 12, color: '#0F6B49', fontWeight: '700' },
  mainCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: '#E9E2D6', shadowColor: '#8B7B63', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 4 },
  mainCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 },
  mainCardLabel: { fontSize: 11, color: '#7F8B85', letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6, fontWeight: '700' },
  mainCardRow: { flexDirection: 'row', alignItems: 'baseline' },
  mainCalNumber: { fontSize: 44, fontWeight: '900', color: '#13231D', lineHeight: 48 },
  mainCalGoal: { fontSize: 16, color: '#8B958F', fontWeight: '600' },
  remainingBox: { alignItems: 'flex-end', backgroundColor: '#F1FAF5', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, minWidth: 92 },
  remainingLabel: { fontSize: 11, color: '#6F7D76', marginBottom: 2, textTransform: 'uppercase', fontWeight: '700' },
  remainingNumber: { fontSize: 24, fontWeight: '900' },
  progressBg: { backgroundColor: '#ECE6DA', borderRadius: 999, height: 9, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: 9, borderRadius: 999 },
  progressPct: { fontSize: 12, color: '#7F8B85', textAlign: 'right', fontWeight: '600' },
  macroGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  macroCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#E9E2D6', alignItems: 'center' },
  macroLabel: { fontSize: 10, color: '#7F8B85', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, fontWeight: '700' },
  macroVal: { fontSize: 21, fontWeight: '900', color: '#13231D' },
  macroUnit: { fontSize: 12, fontWeight: '600', color: '#7F8B85' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E9E2D6' },
  cardTitle: { fontSize: 10, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12, fontWeight: '800' },
  searchInput: { backgroundColor: '#F8F5EF', borderRadius: 14, borderWidth: 1, borderColor: '#E6DED0', paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: '#13231D' },
  suggestions: { marginTop: 8, borderRadius: 14, borderWidth: 1, borderColor: '#E6DED0', overflow: 'hidden', backgroundColor: '#FFFFFF' },
  suggItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#F0EAE0', backgroundColor: '#FFFFFF' },
  suggName: { fontSize: 14, color: '#13231D', fontWeight: '700' },
  suggUnit: { fontSize: 11, color: '#8B958F', marginTop: 3 },
  suggCal: { fontSize: 13, color: '#0F6B49', fontWeight: '800' },
  waterRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 10 },
  waterVal: { fontSize: 34, fontWeight: '900', color: '#13231D' },
  waterUnit: { fontSize: 14, color: '#7F8B85', fontWeight: '600' },
  waterGoal: { fontSize: 13, color: '#8B958F', fontWeight: '600' },
  waterBtns: { flexDirection: 'row', gap: 8, marginTop: 12 },
  waterBtn: { flex: 1, backgroundColor: '#F8F5EF', borderRadius: 12, paddingVertical: 11, alignItems: 'center', borderWidth: 1, borderColor: '#E6DED0' },
  waterBtnText: { fontSize: 12, color: '#13231D', fontWeight: '800' },
  aiBtn: { backgroundColor: '#13231D', borderRadius: 20, padding: 18, marginBottom: 12, alignItems: 'center', shadowColor: '#13231D', shadowOpacity: 0.16, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  aiBtnText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  aiBtnSub: { fontSize: 12, color: '#B8C9C0', fontWeight: '600' },
  mealsHeader: { fontSize: 10, color: '#7F8B85', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8, paddingHorizontal: 16, fontWeight: '800' },
  mealCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', marginHorizontal: 16, marginBottom: 9, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: '#E9E2D6' },
  mealLeft: { flex: 1, marginRight: 12 },
  mealName: { fontSize: 15, fontWeight: '800', color: '#13231D', marginBottom: 4 },
  mealMacro: { fontSize: 12, color: '#7F8B85', fontWeight: '600' },
  mealCal: { fontSize: 17, fontWeight: '900', color: '#0F6B49' },
  empty: { textAlign: 'center', color: '#9A9387', fontSize: 14, marginTop: 28, paddingHorizontal: 32, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(21, 30, 27, 0.38)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, borderWidth: 1, borderColor: '#E9E2D6' },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#13231D', marginBottom: 12 },
  modalSub: { fontSize: 13, color: '#7F8B85', marginBottom: 16, fontWeight: '600' },
  categoryRow: { flexDirection: 'row', gap: 8, marginBottom: 16, flexWrap: 'wrap' },
  catChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, backgroundColor: '#F8F5EF', borderWidth: 1, borderColor: '#E6DED0' },
  catChipActive: { backgroundColor: '#13231D', borderColor: '#13231D' },
  catChipText: { fontSize: 12, color: '#6F7D76', fontWeight: '700' },
  catChipTextActive: { color: '#FFFFFF' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 },
  qtyBtn: { width: 44, height: 44, borderRadius: 13, backgroundColor: '#F8F5EF', borderWidth: 1, borderColor: '#E6DED0', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 22, color: '#13231D', fontWeight: '700' },
  qtyInput: { backgroundColor: '#F8F5EF', borderRadius: 13, borderWidth: 1, borderColor: '#E6DED0', paddingHorizontal: 16, paddingVertical: 10, fontSize: 24, fontWeight: '900', color: '#13231D', width: 100, textAlign: 'center' },
  qtyUnitText: { fontSize: 14, color: '#7F8B85', fontWeight: '700' },
  preview: { flexDirection: 'row', backgroundColor: '#F1FAF5', borderRadius: 16, padding: 14, marginBottom: 20, gap: 8 },
  previewItem: { flex: 1, alignItems: 'center' },
  previewVal: { fontSize: 16, fontWeight: '900', color: '#13231D' },
  previewLabel: { fontSize: 10, color: '#6F7D76', marginTop: 2, fontWeight: '700' },
  modalBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, backgroundColor: '#F8F5EF', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#E6DED0' },
  cancelBtnText: { fontSize: 15, color: '#536159', fontWeight: '800' },
  confirmBtn: { flex: 1, backgroundColor: '#13231D', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  confirmBtnText: { fontSize: 15, color: '#FFFFFF', fontWeight: '900' },
  aiCard: { backgroundColor: '#F8F5EF', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E6DED0' },
  aiCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 10 },
  aiMealName: { fontSize: 14, fontWeight: '900', color: '#13231D', flex: 1 },
  aiMealCal: { fontSize: 14, fontWeight: '900', color: '#0F6B49' },
  aiMacros: { fontSize: 11, color: '#7F8B85', marginBottom: 4, fontWeight: '700' },
  aiReason: { fontSize: 12, color: '#536159', fontStyle: 'italic' },
});
