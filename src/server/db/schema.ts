import {
  pgTable, text, timestamp, boolean, integer, numeric, date, time, jsonb, uuid, index, uniqueIndex, pgEnum,
} from "drizzle-orm/pg-core";

// ---------- Better Auth ----------
export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  timezone: text("timezone").notNull().default("America/Sao_Paulo"),
  planTier: text("plan_tier").notNull().default("free"),
  consentAt: timestamp("consent_at"),
  consentVersion: text("consent_version"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const sessions = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const accounts = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verifications = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ---------- Domínio ----------
export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  weightKg: numeric("weight_kg", { precision: 5, scale: 2 }),
  heightCm: integer("height_cm"),
  goal: text("goal"),
  kcalTarget: integer("kcal_target"),
  proteinTarget: integer("protein_target"),
  carbTarget: integer("carb_target"),
  fatTarget: integer("fat_target"),
  waterTargetMl: integer("water_target_ml").default(2000),
  // o que a pessoa escolheu ver: números podem fazer mal, então dá para escondê-los
  hideKcal: boolean("hide_kcal").notNull().default(false),
  hideGrams: boolean("hide_grams").notNull().default(false),
});

export const foodSource = pgEnum("food_source", ["taco", "off", "custom"]);
export const foods = pgTable("foods", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }), // null = base global
  name: text("name").notNull(),
  baseGrams: numeric("base_grams", { precision: 8, scale: 2 }).notNull().default("100"),
  kcal: numeric("kcal", { precision: 8, scale: 2 }).notNull(),
  protein: numeric("protein", { precision: 8, scale: 2 }).notNull().default("0"),
  carbs: numeric("carbs", { precision: 8, scale: 2 }).notNull().default("0"),
  fat: numeric("fat", { precision: 8, scale: 2 }).notNull().default("0"),
  source: foodSource("source").notNull().default("custom"),
  externalId: text("external_id"),
}, (t) => [index("foods_user_idx").on(t.userId)]);
// Busca fuzzy: índice GIN pg_trgm criado em scripts/setup-db.ts

export const mealPlans = pgTable("meal_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(false),
  sourceFileUrl: text("source_file_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("meal_plans_user_idx").on(t.userId)]);

export const planMeals = pgTable("plan_meals", {
  id: uuid("id").primaryKey().defaultRandom(),
  planId: uuid("plan_id").notNull().references(() => mealPlans.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  time: time("time"),
  position: integer("position").notNull().default(0),
});

/** Alternativas de uma refeição ("Opção 1", "Opção 2"...). O nome vem da posição. */
export const planMealOptions = pgTable("plan_meal_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  planMealId: uuid("plan_meal_id").notNull().references(() => planMeals.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
});

export const planItems = pgTable("plan_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  planMealId: uuid("plan_meal_id").notNull().references(() => planMeals.id, { onDelete: "cascade" }),
  foodId: uuid("food_id").references(() => foods.id, { onDelete: "set null" }),
  description: text("description").notNull(),
  quantity: numeric("quantity", { precision: 8, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("g"),
  // opção da refeição a que o item pertence; null = item de base (conta sempre)
  optionId: uuid("option_id").references(() => planMealOptions.id, { onDelete: "set null" }),
  kcal: numeric("kcal", { precision: 8, scale: 2 }).notNull().default("0"),
  protein: numeric("protein", { precision: 8, scale: 2 }).notNull().default("0"),
  carbs: numeric("carbs", { precision: 8, scale: 2 }).notNull().default("0"),
  fat: numeric("fat", { precision: 8, scale: 2 }).notNull().default("0"),
});

export const photoStatus = pgEnum("photo_status", ["uploaded", "analyzing", "review", "confirmed", "failed"]);
export const foodPhotos = pgTable("food_photos", { // Fase 2
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  analysisJson: jsonb("analysis_json"),
  status: photoStatus("status").notNull().default("uploaded"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const logStatus = pgEnum("log_status", ["planned_done", "substituted", "extra", "skipped"]);
export const logSource = pgEnum("log_source", ["manual", "plan", "photo"]);
export const foodLogs = pgTable("food_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(), // data local do usuário
  mealType: text("meal_type").notNull(),
  foodId: uuid("food_id").references(() => foods.id, { onDelete: "set null" }),
  description: text("description").notNull(),
  quantity: numeric("quantity", { precision: 8, scale: 2 }).notNull().default("0"),
  kcal: numeric("kcal", { precision: 8, scale: 2 }).notNull().default("0"),
  protein: numeric("protein", { precision: 8, scale: 2 }).notNull().default("0"),
  carbs: numeric("carbs", { precision: 8, scale: 2 }).notNull().default("0"),
  fat: numeric("fat", { precision: 8, scale: 2 }).notNull().default("0"),
  planItemId: uuid("plan_item_id").references(() => planItems.id, { onDelete: "set null" }),
  status: logStatus("status").notNull().default("extra"),
  source: logSource("source").notNull().default("manual"),
  photoId: uuid("photo_id").references(() => foodPhotos.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("food_logs_user_date_idx").on(t.userId, t.date)]);

export const waterLogs = pgTable("water_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  ml: integer("ml").notNull(),
}, (t) => [index("water_user_date_idx").on(t.userId, t.date)]);

export const bodyMetrics = pgTable("body_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  weightKg: numeric("weight_kg", { precision: 5, scale: 2 }).notNull(),
}, (t) => [uniqueIndex("body_metrics_user_date_uq").on(t.userId, t.date)]);

export const importStatus = pgEnum("import_status", ["uploaded", "extracting", "parsing", "review", "done", "failed"]);
export const planImports = pgTable("plan_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fileUrl: text("file_url"),
  fileType: text("file_type").notNull(),
  status: importStatus("status").notNull().default("uploaded"),
  rawText: text("raw_text"),
  parsedJson: jsonb("parsed_json"),
  error: text("error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const aiUsage = pgTable("ai_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  feature: text("feature").notNull(),
  model: text("model").notNull(),
  tokensIn: integer("tokens_in").notNull().default(0),
  tokensOut: integer("tokens_out").notNull().default(0),
  costUsd: numeric("cost_usd", { precision: 10, scale: 6 }).default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("ai_usage_user_idx").on(t.userId, t.createdAt)]);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
});
