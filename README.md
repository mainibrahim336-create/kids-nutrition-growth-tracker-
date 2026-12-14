# NutriGrow Kids — AI Kids Nutrition & Growth Tracker

An interactive, client-side web application built following the **Semester Project Guide** for **Kids Nutrition & Growth Tracker**.

## Problem It Solves
Parents struggle to monitor children's physical growth consistently, identify poor or picky eating habits early, and maintain balanced daily nutrition across developmental stages.

## AI Techniques Implemented
1. **Growth-Chart Analysis (`js/who-standards.js`, `js/charts.js`)**
   - Uses WHO Child Growth Standards **LMS Box-Cox modeling** ($L, M, S$ reference parameters for boys & girls ages 0–12 years) to calculate exact Z-scores and percentiles for **Height-for-Age**, **Weight-for-Age**, and **BMI-for-Age**.
   - Renders interactive SVG percentile curves (3rd, 15th, 50th, 85th, 97th) with growth velocity calculation (cm/year, kg/year).
2. **Structured Data Analysis (`js/ai-engine.js`)**
   - Aggregates 7-day food group intake (Protein, Vegetables, Fruits, Whole Grains, Dairy/Calcium, Added Sugar, Water) and mealtime behavior tags against age-adjusted pediatric targets to compute a **0–100 Nutrition Balance Score**, nutrient deficits, and sugar/behavior flags.
3. **LLM-Based Nutrition Recommendations (`js/ai-engine.js`)**
   - Includes a **Built-in Structured Pediatric AI Engine** (works offline with zero API keys) plus optional live **Google Gemini API** or **OpenAI-compatible API** support (configured in **AI Engine Settings**, stored locally in browser `localStorage`).

## Key Features
- **Child Profiles**: Add, edit, switch, and delete multiple child profiles with dietary restrictions and picky-eating levels.
- **Height & Weight Tracking**: Instant live BMI and WHO percentile previews + full measurement history table.
- **Interactive WHO Growth Charts**: Toggle between Height-for-Age, Weight-for-Age, and BMI-for-Age with hover tooltips.
- **Nutrition Assessment**: Log meals, servings by food group, water cups, and eating behaviors.
- **AI Meal Suggestions & Coach**: Personalized daily meal plans with one-click meal logging + interactive AI nutritionist chat.
- **Picky-Eating Playbook**: Evidence-based strategies dynamically matched to the child's logged meal behaviors.
- **Growth Alerts & Print Summary**: Automated early-warning flags + print-ready Pediatrician Visit Summary Report.
- **Backup & Restore**: Export/import all profiles and logs as JSON.

## Run Locally
Because this is a zero-build static web app, you can serve it with Python:
```bash
python -m http.server 8080
```
Then open `http://localhost:8080`.

## Deploy on GitHub Pages
This repository includes `.github/workflows/deploy.yml` for automatic deployment to **GitHub Pages** whenever changes are pushed to `main` (ensure **Settings → Pages → Source** is set to **GitHub Actions**).
