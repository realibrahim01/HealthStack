# HealthStack

**A calorie, macro and water tracker built around the food people in India actually eat.**

Most calorie apps are full of foods you never eat and missing the ones you do. HealthStack ships with dal, roti, idli, sambar, rajma, paneer and soya chunks next to the fast-food orders everyone logs anyway, with macros per piece, per 100 g or per pack.

## Features

- **Today:** search the food list, set a quantity, and log meals. See calories eaten and left, plus protein, carbs and fat.
- **Water:** quick +/- logging against a 3,000 ml daily target.
- **AI meal suggestions:** ideas that fit the calories you have left (Llama 3.3 70B via Groq).
- **Week:** last 7 days of intake, average per day, total deficit and days on track.
- **Settings:** daily calorie goal, a cut guide and macro targets, and buttons to clear today or reset everything.
- **Private by default:** everything is stored on the phone with AsyncStorage. No account, no server.

## Stack

React Native 0.81 · Expo SDK 54 · Expo Router (file-based tabs) · TypeScript · AsyncStorage

## Run it

```bash
git clone https://github.com/realibrahim01/HealthStack.git
cd HealthStack
npm install
npx expo start
```

Open it in Expo Go on your phone, or press `a` for an Android emulator.

### AI suggestions

The meal-suggestion call uses Groq's OpenAI-compatible API. Replace `YOUR_GROQ_API_KEY` in `app/(tabs)/index.tsx` with your key for local testing. Don't commit a real key; for anything you share, move the call behind a small backend or an environment variable.

## Project layout

```
app/(tabs)/index.tsx    Today: food search, meal log, macros, water, AI suggestions
app/(tabs)/week.tsx     Weekly progress
app/(tabs)/explore.tsx  Settings: calorie goal, cut guide, macro targets, data reset
components/, hooks/     Themed UI pieces from the Expo template
```

## Ideas next

- Custom foods and saved meals
- Barcode scanning
- Weekly chart instead of a list
- Export to CSV

---

Built by [Ibrahim Shaikh](https://github.com/realibrahim01).
