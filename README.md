# NutriGrow Kids — Kids Nutrition & Growth Tracker

An interactive, family-friendly web application to help parents monitor children's physical growth, spot picky-eating patterns early, and keep daily nutrition balanced.

## Key Features
- **Child Profiles**: Add, edit, switch, and delete multiple child profiles with dietary restrictions and picky-eating levels.
- **Height & Weight Tracking**: Instant live BMI and WHO percentile previews plus a full measurement history table and growth velocity summary.
- **Interactive WHO Growth Charts**: Toggle between Height-for-Age, Weight-for-Age, and BMI-for-Age (3rd, 15th, 50th, 85th, and 97th WHO reference curves for ages 0–12 years) with hover tooltips.
- **Nutrition Assessment**: Log daily meals, food-group servings (Protein, Vegetables, Fruits, Whole Grains, Dairy/Calcium, Added Sugar), water intake, and mealtime behaviors for a 0–100 Balance Score.
- **Meal Suggestions & Healthy Swaps**: Personalized daily meal ideas with one-click meal logging and simple kid-friendly snack upgrades.
- **Picky-Eating Playbook**: Evidence-based feeding strategies matched to your child's logged eating behaviors.
- **Growth Alerts & Printable Report**: Automated early-warning flags and a print-ready Pediatrician Visit Summary Report.
- **Backup & Restore**: Export/import all profiles and logs as JSON (`localStorage` persisted).

## Run Locally
Because this is a zero-build static web app, you can serve it with Python:
```bash
python -m http.server 8080
```
Then open `http://localhost:8080`.

## Deploy on GitHub Pages
This repository includes `.github/workflows/deploy.yml` for automatic deployment to **GitHub Pages** whenever changes are pushed to `main` (with **Settings → Pages → Source** set to **GitHub Actions**).
