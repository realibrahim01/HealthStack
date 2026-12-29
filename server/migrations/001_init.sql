CREATE TABLE users (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email              text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash      text NOT NULL,
  name               text NOT NULL,
  sex                text CHECK (sex IN ('female', 'male')),
  birth_date         date,
  height_cm          double precision CHECK (height_cm BETWEEN 90 AND 250),
  activity           text NOT NULL DEFAULT 'light' CHECK (activity IN ('sedentary', 'light', 'active', 'very_active')),
  goal               text NOT NULL DEFAULT 'maintain' CHECK (goal IN ('lose', 'maintain', 'gain')),
  goal_weight_kg     double precision CHECK (goal_weight_kg BETWEEN 25 AND 400),
  diet               text NOT NULL DEFAULT 'any' CHECK (diet IN ('any', 'egg', 'vegetarian', 'vegan')),
  avoid              text NOT NULL DEFAULT '',
  units              text NOT NULL DEFAULT 'metric' CHECK (units IN ('metric', 'imperial')),
  kcal_target        integer NOT NULL DEFAULT 2000,
  protein_target     integer NOT NULL DEFAULT 100,
  carbs_target       integer NOT NULL DEFAULT 260,
  fat_target         integer NOT NULL DEFAULT 62,
  steps_target       integer NOT NULL DEFAULT 8000,
  water_target_ml    integer NOT NULL DEFAULT 2500,
  workout_min_target integer NOT NULL DEFAULT 150,
  ai_consent         boolean NOT NULL DEFAULT false,
  onboarded          boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now()
);

-- Only SHA-256 digests of tokens are stored, so a leaked table cannot be replayed.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

CREATE TABLE password_resets (
  code_hash  text PRIMARY KEY,
  user_id    uuid NOT NULL UNIQUE REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

-- Nutrients are per base_amount of base_unit. NULL means "not known", never zero.
CREATE TABLE foods (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id     uuid REFERENCES users ON DELETE CASCADE,
  source       text NOT NULL CHECK (source IN ('curated', 'usda', 'custom')),
  source_id    text,
  name         text NOT NULL,
  base_amount  double precision NOT NULL CHECK (base_amount > 0),
  base_unit    text NOT NULL CHECK (base_unit IN ('g', 'ml', 'piece')),
  servings     jsonb NOT NULL DEFAULT '[]',
  kcal double precision NOT NULL, protein_g double precision NOT NULL, carbs_g double precision NOT NULL, fat_g double precision NOT NULL,
  fiber_g double precision, sugar_g double precision, sat_fat_g double precision, sodium_mg double precision,
  potassium_mg double precision, calcium_mg double precision, iron_mg double precision, magnesium_mg double precision,
  zinc_mg double precision, vit_a_ug double precision, vit_c_mg double precision, vit_d_ug double precision, b12_ug double precision,
  UNIQUE (source, source_id),
  CHECK ((source = 'custom') = (owner_id IS NOT NULL))
);
CREATE INDEX foods_owner ON foods (owner_id);

-- Nutrients are copied in at logging time, so later food edits never rewrite history.
CREATE TABLE food_entries (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  food_id    uuid REFERENCES foods ON DELETE SET NULL,
  date       date NOT NULL,
  meal       text NOT NULL CHECK (meal IN ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  name       text NOT NULL,
  amount     double precision NOT NULL CHECK (amount > 0),
  unit       text NOT NULL CHECK (unit IN ('g', 'ml', 'piece')),
  kcal double precision NOT NULL, protein_g double precision NOT NULL, carbs_g double precision NOT NULL, fat_g double precision NOT NULL,
  fiber_g double precision, sugar_g double precision, sat_fat_g double precision, sodium_mg double precision,
  potassium_mg double precision, calcium_mg double precision, iron_mg double precision, magnesium_mg double precision,
  zinc_mg double precision, vit_a_ug double precision, vit_c_mg double precision, vit_d_ug double precision, b12_ug double precision,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX food_entries_user_date ON food_entries (user_id, date);
CREATE INDEX food_entries_food ON food_entries (food_id);

CREATE TABLE daily_metrics (
  user_id   uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  date      date NOT NULL,
  water_ml  integer NOT NULL DEFAULT 0 CHECK (water_ml BETWEEN 0 AND 20000),
  steps     integer CHECK (steps BETWEEN 0 AND 200000),
  weight_kg double precision CHECK (weight_kg BETWEEN 25 AND 400),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE workouts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  date       date NOT NULL,
  type       text NOT NULL,
  minutes    integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  kcal       integer NOT NULL CHECK (kcal BETWEEN 0 AND 10000),
  notes      text NOT NULL DEFAULT '',
  exercises  jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX workouts_user_date ON workouts (user_id, date);

CREATE TABLE chat_messages (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  role       text NOT NULL CHECK (role IN ('user', 'assistant')),
  content    text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX chat_messages_user ON chat_messages (user_id, created_at);
