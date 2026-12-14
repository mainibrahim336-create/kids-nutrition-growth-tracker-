/**
 * WHO Child Growth Standards (0-5 yrs) & WHO Reference (5-12 yrs) LMS Tables
 * Each key is age in months; values are [L, M, S] for Box-Cox LMS method.
 * Z = ((value / M)^L - 1) / (L * S)  [or ln(value / M) / S when L == 0]
 */
window.WHOStandards = (function () {
  const LMS = {
    boy: {
      height: {
        0: [1, 49.9, 0.0379], 3: [1, 61.4, 0.0334], 6: [1, 67.6, 0.0319],
        9: [1, 72.0, 0.0315], 12: [1, 75.7, 0.0315], 18: [1, 82.3, 0.0322],
        24: [1, 87.1, 0.0352], 30: [1, 91.9, 0.0365], 36: [1, 96.1, 0.0379],
        42: [1, 99.9, 0.0390], 48: [1, 103.3, 0.0402], 54: [1, 106.7, 0.0411],
        60: [1, 110.0, 0.0420], 72: [1, 116.0, 0.0432], 84: [1, 121.7, 0.0442],
        96: [1, 127.3, 0.0450], 108: [1, 132.6, 0.0457], 120: [1, 137.8, 0.0466],
        132: [1, 143.1, 0.0475], 144: [1, 149.1, 0.0485]
      },
      weight: {
        0: [0.3487, 3.346, 0.1460], 3: [0.1738, 6.376, 0.1173], 6: [0.1419, 7.934, 0.1096],
        9: [0.1116, 8.900, 0.1072], 12: [0.0821, 9.648, 0.1063], 18: [0.0253, 10.941, 0.1074],
        24: [-0.0298, 12.151, 0.1102], 30: [-0.0819, 13.304, 0.1135], 36: [-0.1306, 14.343, 0.1168],
        42: [-0.1757, 15.328, 0.1202], 48: [-0.2173, 16.349, 0.1235], 54: [-0.2557, 17.345, 0.1268],
        60: [-0.2911, 18.337, 0.1302], 72: [-0.3600, 20.510, 0.1380], 84: [-0.4200, 22.890, 0.1470],
        96: [-0.4600, 25.410, 0.1570], 108: [-0.4800, 28.120, 0.1680], 120: [-0.4900, 31.180, 0.1790],
        132: [-0.4900, 34.950, 0.1890], 144: [-0.4800, 39.850, 0.1950]
      },
      bmi: {
        0: [-0.0631, 13.41, 0.0952], 3: [0.0480, 16.89, 0.0812], 6: [-0.0200, 17.30, 0.0794],
        9: [-0.0800, 17.10, 0.0785], 12: [-0.1450, 16.82, 0.0781], 18: [-0.2600, 16.14, 0.0789],
        24: [-0.3700, 15.74, 0.0802], 30: [-0.4700, 15.62, 0.0815], 36: [-0.5600, 15.56, 0.0829],
        42: [-0.6400, 15.42, 0.0846], 48: [-0.7100, 15.32, 0.0865], 54: [-0.7700, 15.27, 0.0886],
        60: [-0.8200, 15.26, 0.0910], 72: [-0.9000, 15.30, 0.0970], 84: [-0.9600, 15.49, 0.1045],
        96: [-1.0000, 15.74, 0.1125], 108: [-1.0200, 16.04, 0.1200], 120: [-1.0200, 16.43, 0.1265],
        132: [-1.0000, 16.95, 0.1320], 144: [-0.9600, 17.56, 0.1360]
      }
    },
    girl: {
      height: {
        0: [1, 49.1, 0.0379], 3: [1, 59.8, 0.0345], 6: [1, 65.7, 0.0335],
        9: [1, 70.1, 0.0332], 12: [1, 74.0, 0.0333], 18: [1, 80.7, 0.0341],
        24: [1, 85.7, 0.0365], 30: [1, 90.7, 0.0379], 36: [1, 95.1, 0.0391],
        42: [1, 99.0, 0.0402], 48: [1, 102.7, 0.0413], 54: [1, 106.2, 0.0422],
        60: [1, 109.4, 0.0430], 72: [1, 115.1, 0.0442], 84: [1, 120.8, 0.0452],
        96: [1, 126.6, 0.0460], 108: [1, 132.5, 0.0468], 120: [1, 138.6, 0.0476],
        132: [1, 145.0, 0.0472], 144: [1, 151.2, 0.0458]
      },
      weight: {
        0: [0.3809, 3.232, 0.1417], 3: [0.1095, 5.845, 0.1219], 6: [0.0680, 7.297, 0.1165],
        9: [0.0310, 8.225, 0.1145], 12: [-0.0040, 8.948, 0.1139], 18: [-0.0690, 10.228, 0.1151],
        24: [-0.1280, 11.478, 0.1178], 30: [-0.1810, 12.697, 0.1211], 36: [-0.2290, 13.851, 0.1246],
        42: [-0.2720, 14.970, 0.1282], 48: [-0.3110, 16.070, 0.1319], 54: [-0.3460, 17.163, 0.1356],
        60: [-0.3780, 18.220, 0.1394], 72: [-0.4300, 20.210, 0.1475], 84: [-0.4600, 22.390, 0.1565],
        96: [-0.4700, 25.020, 0.1660], 108: [-0.4600, 28.180, 0.1755], 120: [-0.4400, 31.890, 0.1835],
        132: [-0.4100, 36.450, 0.1890], 144: [-0.3800, 41.520, 0.1910]
      },
      bmi: {
        0: [-0.0630, 13.34, 0.0928], 3: [0.0420, 16.39, 0.0840], 6: [-0.0400, 16.89, 0.0825],
        9: [-0.1100, 16.71, 0.0818], 12: [-0.1800, 16.40, 0.0816], 18: [-0.2900, 15.79, 0.0826],
        24: [-0.3900, 15.44, 0.0842], 30: [-0.4800, 15.38, 0.0859], 36: [-0.5600, 15.35, 0.0877],
        42: [-0.6300, 15.29, 0.0897], 48: [-0.6900, 15.26, 0.0919], 54: [-0.7400, 15.25, 0.0942],
        60: [-0.7800, 15.26, 0.0968], 72: [-0.8400, 15.30, 0.1030], 84: [-0.8800, 15.45, 0.1105],
        96: [-0.9000, 15.72, 0.1180], 108: [-0.8900, 16.10, 0.1255], 120: [-0.8600, 16.61, 0.1320],
        132: [-0.8200, 17.26, 0.1370], 144: [-0.7700, 18.01, 0.1400]
      }
    }
  };

  const AGE_KEYS = [0, 3, 6, 9, 12, 18, 24, 30, 36, 42, 48, 54, 60, 72, 84, 96, 108, 120, 132, 144];

  function getLMS(sex, metric, ageMonths) {
    const table = (LMS[sex] || LMS.boy)[metric];
    const clamped = Math.max(0, Math.min(144, ageMonths));
    for (let i = 0; i < AGE_KEYS.length - 1; i++) {
      const a0 = AGE_KEYS[i];
      const a1 = AGE_KEYS[i + 1];
      if (clamped >= a0 && clamped <= a1) {
        const t = a1 === a0 ? 0 : (clamped - a0) / (a1 - a0);
        const [L0, M0, S0] = table[a0];
        const [L1, M1, S1] = table[a1];
        return [
          L0 + (L1 - L0) * t,
          M0 + (M1 - M0) * t,
          S0 + (S1 - S0) * t
        ];
      }
    }
    return table[144];
  }

  // Standard normal CDF approximation (Abramowitz & Stegun)
  function zToPercentile(z) {
    const sign = z < 0 ? -1 : 1;
    const x = Math.abs(z) / Math.sqrt(2);
    const t = 1 / (1 + 0.3275911 * x);
    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x);
    const cdf = 0.5 * (1 + sign * erf);
    return Math.max(0.1, Math.min(99.9, Math.round(cdf * 1000) / 10));
  }

  function valueToZ(value, sex, metric, ageMonths) {
    if (!value || value <= 0) return 0;
    const [L, M, S] = getLMS(sex, metric, ageMonths);
    if (Math.abs(L) < 1e-6) {
      return Math.log(value / M) / S;
    }
    return (Math.pow(value / M, L) - 1) / (L * S);
  }

  function zToValue(z, sex, metric, ageMonths) {
    const [L, M, S] = getLMS(sex, metric, ageMonths);
    if (Math.abs(L) < 1e-6) {
      return M * Math.exp(S * z);
    }
    const base = 1 + L * S * z;
    if (base <= 0.05) return M * 0.5;
    return M * Math.pow(base, 1 / L);
  }

  function evaluateMeasurement(sex, ageMonths, heightCm, weightKg) {
    const bmi = heightCm > 0 ? weightKg / Math.pow(heightCm / 100, 2) : 0;
    const hZ = valueToZ(heightCm, sex, 'height', ageMonths);
    const wZ = valueToZ(weightKg, sex, 'weight', ageMonths);
    const bZ = valueToZ(bmi, sex, 'bmi', ageMonths);

    return {
      ageMonths: Math.round(ageMonths * 10) / 10,
      bmi: Math.round(bmi * 10) / 10,
      heightZ: Math.round(hZ * 100) / 100,
      weightZ: Math.round(wZ * 100) / 100,
      bmiZ: Math.round(bZ * 100) / 100,
      heightPct: zToPercentile(hZ),
      weightPct: zToPercentile(wZ),
      bmiPct: zToPercentile(bZ)
    };
  }

  function monthsBetween(dobStr, dateStr) {
    const dob = new Date(dobStr + 'T00:00:00');
    const target = new Date(dateStr + 'T00:00:00');
    const days = (target - dob) / (1000 * 60 * 60 * 24);
    return Math.max(0, days / 30.4375);
  }

  function formatAge(months) {
    const mTotal = Math.max(0, Math.round(months));
    const yrs = Math.floor(mTotal / 12);
    const mos = mTotal % 12;
    if (yrs === 0) return `${mos}m`;
    if (mos === 0) return `${yrs}y`;
    return `${yrs}y ${mos}m`;
  }

  function formatPercentile(pct) {
    const rounded = Math.round(pct);
    const mod100 = rounded % 100;
    let suffix = 'th';
    if (mod100 < 11 || mod100 > 13) {
      if (rounded % 10 === 1) suffix = 'st';
      else if (rounded % 10 === 2) suffix = 'nd';
      else if (rounded % 10 === 3) suffix = 'rd';
    }
    return `${pct.toFixed(0)}${suffix}`;
  }

  // Age-adjusted daily recommended servings (AAP / USDA pediatric ranges)
  function getDailyTargets(ageMonths) {
    const yrs = ageMonths / 12;
    if (yrs < 3) {
      return { protein: 2, veggies: 2, fruits: 1.5, grains: 3, dairy: 2, sugarMax: 0.5, water: 4 };
    }
    if (yrs < 6) {
      return { protein: 2.5, veggies: 2.5, fruits: 2, grains: 4, dairy: 2.5, sugarMax: 1, water: 5 };
    }
    if (yrs < 9) {
      return { protein: 3, veggies: 3, fruits: 2, grains: 5, dairy: 2.5, sugarMax: 1, water: 6 };
    }
    return { protein: 3.5, veggies: 3.5, fruits: 2.5, grains: 6, dairy: 3, sugarMax: 1, water: 7 };
  }

  return {
    AGE_KEYS,
    getLMS,
    zToPercentile,
    valueToZ,
    zToValue,
    evaluateMeasurement,
    monthsBetween,
    formatAge,
    formatPercentile,
    getDailyTargets
  };
})();
