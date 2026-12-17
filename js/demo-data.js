/**
 * Pre-loaded realistic demo data (dates relative to today) + Picky-Eating Playbook
 */
window.DemoData = (function () {
  function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  function isoMonthsAgo(months) {
    const d = new Date();
    d.setMonth(d.getMonth() - months);
    return d.toISOString().slice(0, 10);
  }

  function createInitialState() {
    return {
      activeChildId: 'child-ayaan',
      aiSettings: {
        mode: 'builtin',
        apiKey: '',
        model: 'gemini-2.5-flash'
      },
      children: [
        {
          id: 'child-ayaan',
          name: 'Ayaan',
          sex: 'boy',
          dob: isoMonthsAgo(50), // ~4y 2m
          pickyLevel: 'high',
          diet: 'Nut-free, Halal',
          measurements: [
            { id: 'm1', date: isoMonthsAgo(18), height: 92.4, weight: 13.6, note: '32-month checkup' },
            { id: 'm2', date: isoMonthsAgo(12), height: 96.5, weight: 14.5, note: 'Annual wellness visit' },
            { id: 'm3', date: isoMonthsAgo(6), height: 100.4, weight: 15.1, note: 'Steady height, picky phase started' },
            { id: 'm4', date: isoDaysAgo(10), height: 103.6, weight: 14.7, note: 'Recent dip after viral flu + veggie refusal' }
          ],
          meals: [
            {
              id: 'ml1', date: isoDaysAgo(0), type: 'Breakfast',
              name: 'Plain toast with butter & warm milk',
              groups: { protein: 0.5, veggies: 0, fruits: 0, grains: 1.5, dairy: 1, sugar: 0.5 },
              water: 1, behavior: 'Small portion'
            },
            {
              id: 'ml2', date: isoDaysAgo(0), type: 'Lunch',
              name: 'Chicken nuggets & white rice (pushed peas aside)',
              groups: { protein: 1, veggies: 0, fruits: 0, grains: 1.5, dairy: 0, sugar: 0 },
              water: 1, behavior: 'Refused veggies'
            },
            {
              id: 'ml3', date: isoDaysAgo(1), type: 'Snack',
              name: 'Juice box & sweet biscuits',
              groups: { protein: 0, veggies: 0, fruits: 0.5, grains: 1, dairy: 0, sugar: 2 },
              water: 0.5, behavior: 'Requested snacks only'
            },
            {
              id: 'ml4', date: isoDaysAgo(1), type: 'Dinner',
              name: 'Lentil soup with flatbread & yogurt',
              groups: { protein: 1, veggies: 0.5, fruits: 0, grains: 1, dairy: 1, sugar: 0 },
              water: 1, behavior: 'Ate well'
            },
            {
              id: 'ml5', date: isoDaysAgo(2), type: 'Breakfast',
              name: 'Scrambled egg & banana slices',
              groups: { protein: 1, veggies: 0, fruits: 1, grains: 0.5, dairy: 0.5, sugar: 0 },
              water: 1, behavior: 'Ate well'
            },
            {
              id: 'ml6', date: isoDaysAgo(2), type: 'Dinner',
              name: 'Pasta with mild tomato sauce (refused broccoli)',
              groups: { protein: 0.5, veggies: 0.5, fruits: 0, grains: 2, dairy: 0.5, sugar: 0.5 },
              water: 1, behavior: 'Refused veggies'
            }
          ]
        },
        {
          id: 'child-maya',
          name: 'Maya',
          sex: 'girl',
          dob: isoMonthsAgo(90), // 7y 6m
          pickyLevel: 'low',
          diet: 'No restrictions',
          measurements: [
            { id: 'my1', date: isoMonthsAgo(18), height: 115.2, weight: 20.5, note: '6-year school checkup' },
            { id: 'my2', date: isoMonthsAgo(12), height: 118.4, weight: 21.8, note: 'Active in swimming' },
            { id: 'my3', date: isoMonthsAgo(6), height: 121.3, weight: 23.1, note: 'Healthy trajectory' },
            { id: 'my4', date: isoDaysAgo(5), height: 124.2, weight: 24.4, note: '7.5y wellness check' }
          ],
          meals: [
            {
              id: 'mm1', date: isoDaysAgo(0), type: 'Breakfast',
              name: 'Oatmeal with berries, chia & milk',
              groups: { protein: 1, veggies: 0, fruits: 1, grains: 1.5, dairy: 1, sugar: 0 },
              water: 2, behavior: 'Ate well'
            },
            {
              id: 'mm2', date: isoDaysAgo(0), type: 'Lunch',
              name: 'Grilled chicken wrap with cucumber & hummus',
              groups: { protein: 1.5, veggies: 1.5, fruits: 0, grains: 1.5, dairy: 0.5, sugar: 0 },
              water: 2, behavior: 'Ate well'
            },
            {
              id: 'mm3', date: isoDaysAgo(1), type: 'Dinner',
              name: 'Baked salmon, sweet potato mash & steamed carrots',
              groups: { protein: 1.5, veggies: 1.5, fruits: 0.5, grains: 1, dairy: 0.5, sugar: 0 },
              water: 2, behavior: 'Tried new food'
            }
          ]
        }
      ]
    };
  }

  const PICKY_TIPS = [
    {
      id: 'pt1',
      category: 'veggies',
      title: 'Food Chaining: Bridge from Safe Foods',
      badge: 'Veggie Refusal',
      trigger: 'Refused veggies',
      summary: 'Connect a food your child already loves to a nearby vegetable in color, crunch, or shape.',
      steps: [
        'If they love crispy fries → try baked sweet potato wedges → then roasted carrot sticks.',
        'If they love tomato pasta → blend 2 tbsp roasted red pepper or spinach into the warm sauce.',
        'Serve only 1–2 tiny "learning pieces" alongside a familiar favorite so the plate feels safe.'
      ]
    },
    {
      id: 'pt2',
      category: 'veggies',
      title: 'The "Dip & Dunk" Strategy',
      badge: 'Veggie Refusal',
      trigger: 'Refused veggies',
      summary: 'Kids eat up to 40% more raw or steamed veggies when given control over a tasty dip.',
      steps: [
        'Pair cucumber coins, bell pepper strips, or steamed broccoli trees with Greek yogurt ranch, hummus, or guacamole.',
        'Let your child name the dip (e.g., "Dinosaur Tree Sauce") to lower mealtime resistance.'
      ]
    },
    {
      id: 'pt3',
      category: 'texture',
      title: 'Deconstruct Mixed Meals',
      badge: 'Texture & Sensory',
      trigger: 'Small portion',
      summary: 'Many selective eaters reject casseroles or soups because textures touch or feel unpredictable.',
      steps: [
        'Use a divided plate so protein, grains, and vegetables stay separate.',
        'Offer crunchy vs. soft textures intentionally (e.g., crisp apple slices beside soft scrambled eggs).'
      ]
    },
    {
      id: 'pt4',
      category: 'appetite',
      title: 'Division of Responsibility & Grazing Reset',
      badge: 'Small Appetite',
      trigger: 'Small portion',
      summary: 'Constant grazing or milk between meals blunts hunger signals at main meals.',
      steps: [
        'Parent decides WHAT, WHEN, and WHERE food is served; child decides IF and HOW MUCH to eat.',
        'Keep a 2.5–3 hour gap with water only between scheduled meals and snacks.',
        'Cap milk at 400–500 ml/day so it does not crowd out iron-rich solid foods.'
      ]
    },
    {
      id: 'pt5',
      category: 'sugar',
      title: 'Sweet-Snack Swap Ladder',
      badge: 'Snack & Sugar Battles',
      trigger: 'Requested snacks only',
      summary: 'Replace ultra-processed sweet snacks gradually without triggering scarcity battles.',
      steps: [
        'Swap juice boxes for whole fruit + water infused with orange or berries.',
        'Pair a small treat alongside protein/fiber (e.g., 2 dark chocolate chips with banana & oat bites) to stabilize energy.',
        'Keep sweet snacks out of sight on regular weekdays and schedule predictable snack times.'
      ]
    },
    {
      id: 'pt6',
      category: 'texture',
      title: 'Low-Pressure 15-Exposure Rule',
      badge: 'Sensory Confidence',
      trigger: 'Tried new food',
      summary: 'It often takes 10–15 calm exposures before a child tastes a new food.',
      steps: [
        'Count looking, smelling, touching, or licking as progress — never force "one more bite".',
        'Involve your child in washing produce or stirring batter to build familiarity before eating.'
      ]
    }
  ];

  return {
    createInitialState,
    PICKY_TIPS
  };
})();
