/**
 * NutriGrow AI Engine
 * 1) Growth-Chart Analysis (WHO LMS Z-scores, velocity, percentile crossing alerts)
 * 2) Structured Data Analysis (7-day food group balance, hydration, habit patterns)
 * 3) LLM-Based Nutrition Recommendations (Built-in structured AI + optional Gemini/OpenAI API)
 */
window.AIEngine = (function () {
  function analyzeGrowth(child) {
    const sorted = [...(child.measurements || [])]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(m => {
        const ageMonths = WHOStandards.monthsBetween(child.dob, m.date);
        const evalRes = WHOStandards.evaluateMeasurement(child.sex, ageMonths, Number(m.height), Number(m.weight));
        return { ...m, ...evalRes };
      });

    const todayAgeMonths = WHOStandards.monthsBetween(child.dob, new Date().toISOString().slice(0, 10));
    if (sorted.length === 0) {
      return {
        evaluated: [],
        latest: null,
        previous: null,
        todayAgeMonths,
        velocity: null,
        alerts: [{
          id: 'no-data',
          severity: 'watch',
          title: 'No growth measurements recorded yet',
          detail: 'Add at least two height and weight measurements to unlock growth velocity and percentile-trend alerts.',
          action: 'Go to Growth Charts & Logs to enter a measurement.'
        }]
      };
    }

    const latest = sorted[sorted.length - 1];
    const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
    const earliest = sorted[0];

    let velocity = null;
    if (previous) {
      const dtYears = Math.max(0.05, (latest.ageMonths - previous.ageMonths) / 12);
      const dHeight = latest.height - previous.height;
      const dWeight = latest.weight - previous.weight;
      velocity = {
        monthsSpan: Math.round((latest.ageMonths - previous.ageMonths) * 10) / 10,
        heightPerYear: Math.round((dHeight / dtYears) * 10) / 10,
        weightPerYear: Math.round((dWeight / dtYears) * 10) / 10,
        weightDelta: Math.round(dWeight * 10) / 10,
        heightDelta: Math.round(dHeight * 10) / 10,
        weightPctShift: Math.round((latest.weightPct - previous.weightPct) * 10) / 10,
        heightPctShift: Math.round((latest.heightPct - previous.heightPct) * 10) / 10,
        bmiPctShift: Math.round((latest.bmiPct - previous.bmiPct) * 10) / 10
      };
    }

    const alerts = [];

    // 1. Weight or BMI percentile drop
    if (velocity && (velocity.weightPctShift <= -12 || latest.weightZ - previous.weightZ <= -0.55)) {
      alerts.push({
        id: 'weight-dip',
        severity: 'high',
        title: `Weight percentile dropped by ${Math.abs(velocity.weightPctShift).toFixed(0)} points`,
        detail: `${child.name}'s Weight-for-Age moved from the ${WHOStandards.formatPercentile(previous.weightPct)} to ${WHOStandards.formatPercentile(latest.weightPct)} percentile over ${velocity.monthsSpan} months (${velocity.weightDelta >= 0 ? '+' : ''}${velocity.weightDelta} kg).`,
        action: 'Increase nutrient-dense healthy fats & iron-rich proteins; monitor recovery over 4–6 weeks and consult your pediatrician if downward trend continues.'
      });
    }

    // 2. Underweight / low BMI flag
    if (latest.bmiPct < 5 || latest.weightPct < 5) {
      alerts.push({
        id: 'underweight-risk',
        severity: 'high',
        title: 'Low Weight / BMI-for-Age (< 5th percentile)',
        detail: `Latest BMI is ${latest.bmi} kg/m² (${WHOStandards.formatPercentile(latest.bmiPct)} percentile), below the typical 5th percentile threshold.`,
        action: 'Prioritize calorie-dense whole foods (eggs, yogurt, avocado, nut/seed butters, lentils) and schedule a pediatric growth review.'
      });
    }

    // 3. Overweight / elevated BMI flag
    if (latest.bmiPct >= 95) {
      alerts.push({
        id: 'bmi-high',
        severity: 'high',
        title: 'Elevated BMI-for-Age (≥ 95th percentile)',
        detail: `Latest BMI is ${latest.bmi} kg/m² (${WHOStandards.formatPercentile(latest.bmiPct)} percentile).`,
        action: 'Focus on whole vegetables, water instead of sugary drinks, active daily play, and balanced portion sizes without restrictive dieting.'
      });
    } else if (latest.bmiPct >= 85) {
      alerts.push({
        id: 'bmi-watch',
        severity: 'watch',
        title: 'BMI-for-Age Watch Zone (85th–94th percentile)',
        detail: `Latest BMI is ${latest.bmi} kg/m² (${WHOStandards.formatPercentile(latest.bmiPct)} percentile).`,
        action: 'Swap refined snacks for fruit/protein pairings and encourage 60+ minutes of active movement daily.'
      });
    }

    // 4. Height percentile or slow linear velocity
    if (latest.heightPct < 3) {
      alerts.push({
        id: 'height-low',
        severity: 'high',
        title: 'Height-for-Age below 3rd percentile',
        detail: `${child.name}'s height (${latest.height} cm) tracks at the ${WHOStandards.formatPercentile(latest.heightPct)} percentile.`,
        action: 'Ensure adequate protein, zinc, calcium, and vitamin D intake; review family height pattern with a pediatrician.'
      });
    } else if (velocity && latest.ageMonths >= 24 && velocity.monthsSpan >= 4 && velocity.heightPerYear < 4.2) {
      alerts.push({
        id: 'height-velocity-slow',
        severity: 'watch',
        title: 'Slower-than-expected height velocity',
        detail: `Annualized height gain is ${velocity.heightPerYear} cm/year (typical childhood rate is 5–7 cm/year between ages 2–10).`,
        action: 'Verify measurement accuracy (standing barefoot against wall) and re-measure in 3 months.'
      });
    }

    // 5. Positive steady growth if no growth flags
    if (alerts.length === 0) {
      const spanMonths = Math.round((latest.ageMonths - earliest.ageMonths) * 10) / 10;
      alerts.push({
        id: 'growth-steady',
        severity: 'good',
        title: 'Healthy, Steady Growth Trajectory',
        detail: `${child.name} tracks smoothly at the ${WHOStandards.formatPercentile(latest.heightPct)} percentile for height and ${WHOStandards.formatPercentile(latest.weightPct)} for weight${spanMonths > 0 ? ` across ${spanMonths} months` : ''}.`,
        action: 'Continue regular quarterly height/weight check-ins and diverse balanced meals.'
      });
    }

    return {
      evaluated: sorted,
      latest,
      previous,
      todayAgeMonths,
      velocity,
      alerts
    };
  }

  function analyzeNutrition(child) {
    const ageMonths = WHOStandards.monthsBetween(child.dob, new Date().toISOString().slice(0, 10));
    const targets = WHOStandards.getDailyTargets(ageMonths);
    const meals = child.meals || [];

    // Filter last 7 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    const recentMeals = meals.filter(m => m.date >= cutoffIso);
    const sample = recentMeals.length > 0 ? recentMeals : meals;

    if (sample.length === 0) {
      return {
        ageMonths,
        targets,
        daysTracked: 0,
        score: 0,
        averages: { protein: 0, veggies: 0, fruits: 0, grains: 0, dairy: 0, sugar: 0, water: 0 },
        adequacy: {},
        deficits: ['Vegetables', 'Protein', 'Fruits'],
        excesses: [],
        behaviorCounts: {},
        alerts: [{
          id: 'no-meals',
          severity: 'watch',
          title: 'No recent meals logged',
          detail: 'Log meals for 2–3 days so structured data analysis can identify nutrient gaps and eating patterns.',
          action: 'Use "+ Log Meal" to record breakfast, lunch, dinner, or snacks.'
        }]
      };
    }

    const uniqueDays = new Set(sample.map(m => m.date));
    const daysTracked = Math.max(1, uniqueDays.size);

    const totals = { protein: 0, veggies: 0, fruits: 0, grains: 0, dairy: 0, sugar: 0, water: 0 };
    const behaviorCounts = {};

    sample.forEach(m => {
      const g = m.groups || {};
      totals.protein += Number(g.protein || 0);
      totals.veggies += Number(g.veggies || 0);
      totals.fruits += Number(g.fruits || 0);
      totals.grains += Number(g.grains || 0);
      totals.dairy += Number(g.dairy || 0);
      totals.sugar += Number(g.sugar || 0);
      totals.water += Number(m.water || 0);
      if (m.behavior) {
        behaviorCounts[m.behavior] = (behaviorCounts[m.behavior] || 0) + 1;
      }
    });

    const averages = {
      protein: round1(totals.protein / daysTracked),
      veggies: round1(totals.veggies / daysTracked),
      fruits: round1(totals.fruits / daysTracked),
      grains: round1(totals.grains / daysTracked),
      dairy: round1(totals.dairy / daysTracked),
      sugar: round1(totals.sugar / daysTracked),
      water: round1(totals.water / daysTracked)
    };

    const adequacy = {
      protein: Math.min(120, Math.round((averages.protein / targets.protein) * 100)),
      veggies: Math.min(120, Math.round((averages.veggies / targets.veggies) * 100)),
      fruits: Math.min(120, Math.round((averages.fruits / targets.fruits) * 100)),
      grains: Math.min(120, Math.round((averages.grains / targets.grains) * 100)),
      dairy: Math.min(120, Math.round((averages.dairy / targets.dairy) * 100)),
      water: Math.min(120, Math.round((averages.water / targets.water) * 100))
    };

    // Weighted Nutrition Score (0 - 100)
    const positiveScore =
      (Math.min(100, adequacy.protein) * 0.24) +
      (Math.min(100, adequacy.veggies) * 0.24) +
      (Math.min(100, adequacy.fruits) * 0.16) +
      (Math.min(100, adequacy.grains) * 0.14) +
      (Math.min(100, adequacy.dairy) * 0.12) +
      (Math.min(100, adequacy.water) * 0.10);

    const sugarPenalty = averages.sugar > targets.sugarMax
      ? Math.min(22, (averages.sugar - targets.sugarMax) * 11)
      : 0;

    const score = Math.max(15, Math.min(100, Math.round(positiveScore - sugarPenalty)));

    const deficits = [];
    if (adequacy.veggies < 65) deficits.push('Vegetables (fiber & micronutrients)');
    if (adequacy.protein < 70) deficits.push('Protein & Iron');
    if (adequacy.fruits < 65) deficits.push('Whole Fruits (Vitamin C)');
    if (adequacy.dairy < 65) deficits.push('Calcium / Dairy');
    if (adequacy.grains < 65) deficits.push('Whole Grains');
    if (adequacy.water < 65) deficits.push('Hydration');

    const excesses = [];
    if (averages.sugar > targets.sugarMax) {
      excesses.push(`Added Sugar (${averages.sugar} vs max ${targets.sugarMax} svg/day)`);
    }

    const alerts = [];
    if (adequacy.veggies < 45) {
      alerts.push({
        id: 'low-veggies',
        severity: 'watch',
        title: `Low vegetable intake (${averages.veggies} vs ${targets.veggies} target servings/day)`,
        detail: `Across ${daysTracked} tracked day(s), vegetable adequacy is ${adequacy.veggies}%.`,
        action: 'Use food-chaining or blended sauces (e.g., spinach-tomato pasta, carrot muffins) and pair raw sticks with a preferred dip.'
      });
    }
    if (averages.sugar > targets.sugarMax) {
      alerts.push({
        id: 'high-sugar',
        severity: 'watch',
        title: `Added sugar above pediatric daily limit (${averages.sugar} svg/day)`,
        detail: `Frequent sweet snacks or juices can crowd out appetite for iron- and protein-rich meals.`,
        action: 'Replace juice boxes with whole fruit + water and pair snacks with protein.'
      });
    }
    if ((behaviorCounts['Refused veggies'] || 0) >= 2 || (behaviorCounts['Small portion'] || 0) >= 2) {
      alerts.push({
        id: 'picky-pattern',
        severity: 'watch',
        title: 'Recurring picky-eating pattern detected',
        detail: `Logged ${behaviorCounts['Refused veggies'] || 0} veggie refusal(s) and ${behaviorCounts['Small portion'] || 0} small-portion meal(s).`,
        action: 'Check the Picky-Eating Tips tab for low-pressure 15-exposure and dip-pairing strategies.'
      });
    }

    return {
      ageMonths,
      targets,
      daysTracked,
      mealsCount: sample.length,
      score,
      averages,
      adequacy,
      deficits,
      excesses,
      behaviorCounts,
      alerts
    };
  }

  function buildMealPlan(child, growth, nutrition, variantSeed = 0) {
    const dietLower = (child.diet || '').toLowerCase();
    const nutFree = dietLower.includes('nut');
    const veg = dietLower.includes('veg');
    const dairyFree = dietLower.includes('lactose') || dietLower.includes('dairy');
    const lowWeight = growth.alerts.some(a => a.id === 'weight-dip' || a.id === 'underweight-risk');
    const highBmi = growth.alerts.some(a => a.id === 'bmi-high' || a.id === 'bmi-watch');
    const needsVeggies = nutrition.adequacy.veggies < 75;
    const needsProtein = nutrition.adequacy.protein < 75;

    const breakfasts = [
      {
        title: nutFree ? 'Warm Cinnamon Oats with Sunflower Seed Butter & Berries' : 'Warm Cinnamon Oats with Almond Butter & Berries',
        why: 'Combines whole-grain energy, iron-absorption Vitamin C from berries, and healthy fats.',
        tags: ['Whole Grains', 'Fruit', lowWeight ? 'Calorie-Dense' : 'Balanced'],
        pickyHack: 'Let child sprinkle cinnamon or arrange berries into a smiley face.'
      },
      {
        title: dairyFree ? 'Soft Scrambled Eggs with Spinach & Whole-Grain Toast Soldiers' : 'Cheesy Scrambled Eggs with Finely Minced Spinach & Whole-Grain Toast',
        why: 'High bioavailable protein + choline for brain development; finely chopped spinach blends smoothly.',
        tags: ['High Protein', 'Hidden Veggie', 'Iron'],
        pickyHack: 'Cut toast into "dipper soldiers" so breakfast feels playful.'
      },
      {
        title: 'Banana-Oat Mini Pancakes with Greek Yogurt Dip',
        why: 'Naturally sweet without added sugar; yogurt adds calcium and probiotics.',
        tags: ['No Added Sugar', 'Calcium', 'Kid Favorite'],
        pickyHack: 'Serve yogurt in a small dipping cup alongside mini silver-dollar pancakes.'
      }
    ];

    const lunches = [
      {
        title: veg ? 'Creamy Red Lentil & Carrot Soup with Whole-Wheat Pita Triangles' : 'Mini Chicken & Veggie Meatballs with Whole-Wheat Pasta & Marinara',
        why: needsVeggies ? 'Blended carrot/zucchini inside marinara or soup boosts veggie servings invisibly.' : 'Balanced protein + complex carbs for sustained afternoon energy.',
        tags: ['Iron-Rich', 'Veggie Boost', 'Deconstructable'],
        pickyHack: 'Serve pasta, meatballs, and sauce in separate compartments if child dislikes mixed textures.'
      },
      {
        title: veg ? 'Chickpea Smash & Cucumber Roll-Up Wrap' : 'Turkey & Mild Cheddar Bento Box with Cucumber Coins & Apple Slices',
        why: 'Divided bento format lowers sensory overwhelm while covering 4 food groups.',
        tags: ['Bento Format', '4 Food Groups', 'School-Ready'],
        pickyHack: 'Use fun cookie cutters on wraps or cheese slices.'
      },
      {
        title: 'Egg Fried Brown Rice with Sweet Corn & Peas',
        why: 'Familiar mild flavor profile with easy-to-pick-up colorful veggies.',
        tags: ['Protein + Grain', 'Colorful Veggies'],
        pickyHack: 'Start with a tiny spoonful of sweet corn/peas on the side if child picks them out.'
      }
    ];

    const snacks = [
      {
        title: highBmi ? 'Crisp Cucumber & Bell Pepper Sticks with Hummus' : 'Apple Slices with Sunflower Seed Butter & Chia',
        why: lowWeight ? 'Adds healthy plant fats and steady calories between meals.' : 'Fiber + plant protein prevents sugar crashes.',
        tags: ['Smart Snack', 'Zero Added Sugar'],
        pickyHack: 'Offer a toothpick or fun fork for dipping.'
      },
      {
        title: dairyFree ? 'Berry-Spinach "Monster Green" Oat Milk Smoothie' : 'Berry-Spinach "Hulk" Kefir/Yogurt Smoothie',
        why: 'Delivers 1 full veggie + 1 fruit serving effortlessly in a sweet, cold drink.',
        tags: ['Hidden Greens', 'Hydration', 'Probiotics'],
        pickyHack: 'Serve in an opaque cup with a fun reusable straw.'
      }
    ];

    const dinners = [
      {
        title: veg ? 'Mild Chickpea & Sweet Potato Curry over Jasmine/Brown Rice' : 'Baked Lemon-Herb Salmon (or Chicken) Bites with Mashed Sweet Potato & Broccoli Trees',
        why: needsProtein ? 'Prioritizes growth-supporting protein, Vitamin A, and omega-3s.' : 'Gentle flavors with bright colors.',
        tags: ['Growth Support', 'Omega-3 / Protein', 'Vitamin A'],
        pickyHack: 'Call broccoli "mini trees" and serve a yogurt-herb dip on the side.'
      },
      {
        title: veg ? 'Black Bean & Mild Cheese Quesadilla with Guacamole' : 'Shredded Chicken & Zucchini Quesadilla with Avocado Dip',
        why: 'Grated zucchini melts inside warm tortillas while avocado supplies healthy calories.',
        tags: ['Hidden Zucchini', 'Healthy Fats', 'Iron + Vit C'],
        pickyHack: 'Cut into crispy triangles and let child dip in guacamole or salsa.'
      }
    ];

    const pick = (arr, offset) => arr[(variantSeed + offset) % arr.length];

    const slots = [
      { slot: 'Breakfast', ...pick(breakfasts, 0) },
      { slot: 'Lunch', ...pick(lunches, 1) },
      { slot: 'Afternoon Snack', ...pick(snacks, 0) },
      { slot: 'Dinner', ...pick(dinners, 1) }
    ];

    return {
      focusSummary: [
        lowWeight ? 'Calorie & protein enrichment for weight recovery' : (highBmi ? 'High-fiber, low-added-sugar satiety' : 'Balanced maintenance nutrition'),
        needsVeggies ? 'Gentle veggie integration' : 'Diverse food-group variety',
        child.diet ? `Respects: ${child.diet}` : 'Standard pediatric guidelines'
      ].join(' • '),
      slots
    };
  }

  function buildBuiltinCoachReply(question, child, growth, nutrition) {
    const q = question.toLowerCase();
    const ageStr = WHOStandards.formatAge(growth.todayAgeMonths);
    const latest = growth.latest;
    const growthLine = latest
      ? `${child.name} (${ageStr}) is currently at the ${WHOStandards.formatPercentile(latest.heightPct)} percentile for height and ${WHOStandards.formatPercentile(latest.weightPct)} for weight (BMI ${latest.bmi}).`
      : `${child.name} (${ageStr}) does not have height/weight measurements yet.`;

    if (q.includes('weight') || q.includes('gain') || q.includes('dropping') || q.includes('underweight')) {
      return `${growthLine}\n\nTo support healthy weight gain without relying on sugary junk food:\n1. Add healthy calorie boosters to existing favorites (olive oil or butter on rice/pasta, avocado, full-fat yogurt, ${child.diet && child.diet.toLowerCase().includes('nut') ? 'sunflower seed butter' : 'nut butter'} on toast).\n2. Serve 3 meals + 2 structured snacks every 2.5–3 hours, keeping water between meals so appetite stays strong.\n3. Pair iron-rich proteins (eggs, lentils, chicken) with Vitamin C (orange, berries, bell pepper) for better absorption.\n\nIf the downward weight trend persists over 4–6 weeks, share the Growth Alerts summary with your pediatrician.`;
    }

    if (q.includes('iron') || q.includes('lunch') || q.includes('protein')) {
      return `Iron-Rich Picky-Eater Lunchbox Ideas for ${child.name} (${ageStr}):\n• Main: Mini chicken/lentil meatballs or scrambled egg muffin cups.\n• Carb: Whole-wheat pita triangles or fortified oat crackers.\n• Vitamin C Booster (doubles iron absorption!): Orange segments, strawberries, or cherry tomatoes.\n• Crunch/Dip: Cucumber coins with hummus.\n\nTip: Avoid serving large glasses of cow's milk right at the same meal as iron-rich foods, since excess calcium can slightly reduce iron uptake.`;
    }

    if (q.includes('sugar') || q.includes('snack') || q.includes('sweet')) {
      return `Your 7-day average added sugar is ${nutrition.averages.sugar} serving(s)/day (recommended max: ${nutrition.targets.sugarMax}).\n\nEasy Sweet-Snack Swaps:\n1. Juice box → Water + sliced strawberries or orange wedges.\n2. Sweet biscuits → Banana-oat cookies or whole-grain crackers with cream cheese.\n3. Flavored yogurt → Plain Greek yogurt drizzled with 1 tsp mashed berries.\n\nKeep sweets out of sight on weekdays and pair any treat with protein/fiber to prevent blood-sugar spikes.`;
    }

    const topDeficit = nutrition.deficits[0] || 'balanced variety';
    return `${growthLine}\n\nNutrition Score: ${nutrition.score}/100 (based on ${nutrition.daysTracked} tracked day(s)).\nPriority focus: ${topDeficit}.\n\nPractical next steps for ${child.name}:\n• Use the "Dip & Dunk" method for vegetables (yogurt ranch or hummus).\n• Keep portions small and approachable on a divided plate.\n• Try the Meal Plan on the left — you can click "Ask LLM Coach" anytime or configure a live Gemini/OpenAI key in ⚙️ AI Engine Settings for custom recipes.`;
  }

  async function askAiCoach(question, child, growth, nutrition, aiSettings) {
    if (!aiSettings || aiSettings.mode === 'builtin' || !aiSettings.apiKey) {
      return {
        source: 'Built-in Structured AI',
        text: buildBuiltinCoachReply(question, child, growth, nutrition)
      };
    }

    const contextPrompt = [
      `You are a supportive, evidence-based pediatric nutritionist assistant.`,
      `Child: ${child.name}, sex: ${child.sex}, age: ${WHOStandards.formatAge(growth.todayAgeMonths)}, picky-eating level: ${child.pickyLevel}, dietary restrictions: ${child.diet || 'none'}.`,
      growth.latest
        ? `Latest WHO percentiles: Height ${growth.latest.height} cm (${growth.latest.heightPct}%ile), Weight ${growth.latest.weight} kg (${growth.latest.weightPct}%ile), BMI ${growth.latest.bmi} (${growth.latest.bmiPct}%ile).`
        : `No measurements logged yet.`,
      `Active alerts: ${growth.alerts.concat(nutrition.alerts).map(a => a.title).join('; ') || 'None'}.`,
      `7-day Nutrition Score: ${nutrition.score}/100. Daily averages: Protein ${nutrition.averages.protein}/${nutrition.targets.protein}, Veggies ${nutrition.averages.veggies}/${nutrition.targets.veggies}, Fruits ${nutrition.averages.fruits}/${nutrition.targets.fruits}, Grains ${nutrition.averages.grains}/${nutrition.targets.grains}, Dairy ${nutrition.averages.dairy}/${nutrition.targets.dairy}, Added Sugar ${nutrition.averages.sugar}/${nutrition.targets.sugarMax}, Water ${nutrition.averages.water}/${nutrition.targets.water} cups.`,
      `Deficits: ${nutrition.deficits.join(', ') || 'None'}.`,
      `Parent question: ${question}`,
      `Give practical, concise, safe pediatric guidance (under 220 words) with bullet points. Remind them to consult a pediatrician for medical concerns.`
    ].join('\n');

    try {
      if (aiSettings.mode === 'gemini') {
        const model = encodeURIComponent(aiSettings.model || 'gemini-2.5-flash');
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(aiSettings.apiKey.trim())}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: contextPrompt }] }]
          })
        });
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('Empty Gemini response');
        return { source: `Gemini (${aiSettings.model || 'gemini-2.5-flash'})`, text };
      }

      if (aiSettings.mode === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${aiSettings.apiKey.trim()}`
          },
          body: JSON.stringify({
            model: aiSettings.model || 'gpt-4o-mini',
            messages: [{ role: 'user', content: contextPrompt }],
            temperature: 0.6
          })
        });
        if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (!text) throw new Error('Empty OpenAI response');
        return { source: `OpenAI (${aiSettings.model || 'gpt-4o-mini'})`, text };
      }
    } catch (err) {
      return {
        source: 'Built-in AI Fallback',
        text: `(Live LLM unavailable: ${err.message} — using Built-in Structured AI)\n\n` + buildBuiltinCoachReply(question, child, growth, nutrition)
      };
    }

    return {
      source: 'Built-in Structured AI',
      text: buildBuiltinCoachReply(question, child, growth, nutrition)
    };
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  return {
    analyzeGrowth,
    analyzeNutrition,
    buildMealPlan,
    askAiCoach
  };
})();
