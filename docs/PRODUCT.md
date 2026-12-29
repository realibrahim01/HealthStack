# Product

## Who it is for

Adults in India, and people who cook Indian food elsewhere, who want to eat better or change weight and find big trackers too heavy, too expensive or wrong about their food. This is an assumption based on the original food list (dal, idli, Maggi, Thums Up) and its INR-market brands. It has not been checked with users.

## What was here before

An offline Expo app with 147 foods, calorie and macro totals, water, a streak, a week chart and an AI suggestion button.

| Kept | Changed | Why |
| --- | --- | --- |
| Food list, meals, water, streak, brand colours, stacked-bar logo | Data on one device → accounts and sync | A lost phone lost everything |
| Meal suggestions | AI key in the app → on the server | Anyone could extract the key |
| Weekly view | "Today" in UTC → local day | In India, meals before 5:30 am landed on the previous day |
| | Delete dialogs → work on web too | `Alert.alert` does nothing in browsers |

## Competitors

Most available comparisons are written by rival apps, so treat this as directional. Prices change often and are left out.

| App | Strong at | Gap we can use |
| --- | --- | --- |
| MyFitnessPal | Largest food database | User-submitted entries vary in quality; ads and limits on the free tier |
| Cronometer | Verified data, micronutrients | Steeper to learn |
| MacroFactor | Targets that adapt to your weight trend | No free tier, no meal planning |
| HealthifyMe | Indian foods and portions, coaching | Coaching sits behind paid plans |
| Fitbit, Apple Health | Automatic activity data | Not researched in depth; food is not their focus |

Sources: [MyNetDiary](https://www.mynetdiary.com/myfitnesspal-alternatives.html), [Nutrola on MFP, Cronometer and MacroFactor](https://nutrola.app/en/blog/myfitnesspal-vs-cronometer-vs-macrofactor-2026), [Nutrola on Healthify](https://nutrola.app/en/blog/is-healthify-worth-it-2026), [NutriScan on HealthifyMe](https://nutriscan.app/blog/posts/healthifyme-vs-myfitnesspal-2026-india-8a4b9984dc).

## How HealthStack is different

1. **It shows its evidence.** Each insight names the days behind it. Unknown nutrients are shown as unknown, never as zero.
2. **It learns your real maintenance** from intake and weight change, after 10 logged days and 4 weigh-ins over two weeks.
3. **It is useful without AI.** Meal ideas, planning and text logging run on rules and the food database. AI adds conversation, and never supplies nutrition numbers for your log.
4. **It is careful.** No target below 1,200 kcal, no weight-loss targets for under-18s or underweight users, and urgent messages get fixed, human-written replies.

## Roadmap

**Next**
- Automatic steps, workouts and weight from Apple Health and Health Connect. This is the biggest gap: steps are typed by hand today.
- Barcode scanning.
- Micronutrients for the 146 curated Indian foods, from a licensed source such as IFCT.
- The full USDA survey set (about 5,400 foods): `npm --prefix server run foods:import` with a free key.

**Later**
- Offline logging with sync, reminders, email verification, recipes, photo logging, Hindi and other languages.
