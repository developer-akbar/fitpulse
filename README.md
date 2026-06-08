# FitPulse 💪
> Dark Sports HUD Fitness Tracker | React + Capacitor + SQLite

## Features
- **Steps & Activity** — Accelerometer-based step counter (Capacitor Motion API), manual entry, 7-day chart, workout logging (8 types, intensity, auto calorie estimate)
- **Nutrition** — Meal-based food log (Breakfast/Lunch/Dinner/Snack), 30 quick-add Indian + common foods, custom entry with macros (protein/carbs/fat), 7-day calorie chart
- **Sleep** — Bedtime/wake time logger, quality rating (1–5 stars), deep/REM/light sleep stages, 7-day trend, 30-day averages
- **Vitals** — Water intake with animated bottle, Blood Pressure, Heart Rate, SpO2, Weight, Temperature, BMI — each with history sparkline
- **Mood** — Daily mood score (5-point emoji scale), energy & stress sliders, tagging, 7-day bar chart
- **Goals** — Editable daily targets for steps, calories, water, sleep, weight
- **Stats** — Wellness radar chart (6 dimensions), per-metric scores
- **Dashboard** — Multi-ring overview, step + calorie + water + sleep rings, streak counter, 7-day mini charts, stat tiles

## Stack
- React 18 + Vite
- Capacitor 5 (Android)
- @capacitor-community/sqlite (Android native SQLite)
- IndexedDB (web fallback, automatic)
- Recharts (charts)
- Lucide React (icons)

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Web dev server
```bash
npm run dev
```

### 3. Android build
```bash
# First time: add Android platform
npx cap add android

# Build + sync
npm run cap:sync

# Open in Android Studio
npm run cap:open
```

### 4. Android permissions (AndroidManifest.xml)
Add inside `<manifest>`:
```xml
<uses-permission android:name="android.permission.BODY_SENSORS" />
<uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />
```

### 5. Capacitor SQLite plugin setup (build.gradle)
Follow: https://github.com/capacitor-community/sqlite#android

## App ID
`com.akbar.fitpulse`

## Project Structure
```
src/
  db/          — SQLite + IndexedDB unified layer
  hooks/       — useStepCounter (Motion API)
  pages/       — Dashboard, Activity, Nutrition, Sleep, Vitals, More
  components/
    charts/    — RingChart, SparkBar
    nav/       — BottomNav
    ui/        — SplashScreen
  styles/      — global.css (design tokens, utilities)
```

## Design System
- **Font**: Rajdhani (display), Space Mono (numbers/mono), Exo 2 (body)
- **Palette**: `#040810` void black → `#00d4ff` cyan primary → `#7c3aed` purple secondary → `#f59e0b` amber accent
- **Effects**: HUD grid background, ring charts with glow, animated water fill, pulse tracking dot
