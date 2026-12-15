/**
 * Universal Anthropometry & Body Fat Engine
 * - US Navy Circumference Formula + Deurenberg BMI-Age Formula
 * - Lean Body Mass (LBM) & Calisthenics Strength-to-Weight Leverage Score
 */

export function calculateBodyMetrics(input) {
  const { gender, age, height, weight, targetWeight, neck, waist, hip } = input;
  const hMeters = height / 100;
  const bmi = weight / (hMeters * hMeters);

  // 1. US Navy Body Fat %
  let navyBf = 18;
  if (gender === "male") {
    const diff = Math.max(10, waist - neck);
    navyBf = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(height)) - 450;
  } else {
    const diff = Math.max(15, waist + hip - neck);
    navyBf = 495 / (1.29579 - 0.35004 * Math.log10(diff) + 0.22100 * Math.log10(height)) - 450;
  }

  // 2. Deurenberg Formula
  const sexFactor = gender === "male" ? 1 : 0;
  const deurenbergBf = 1.2 * bmi + 0.23 * age - 10.8 * sexFactor - 5.4;

  // Weighted blend clamped to realistic physiological range
  const bodyFat = Math.max(4, Math.min(50, navyBf * 0.7 + deurenbergBf * 0.3));
  const fatMass = weight * (bodyFat / 100);
  const lbm = weight - fatMass;

  // Ideal Calisthenics skill weight range for height
  const idealMin = Math.round(hMeters * hMeters * 20.5);
  const idealMax = Math.round(hMeters * hMeters * 22.8);

  return {
    ...input,
    bmi: +bmi.toFixed(1),
    bodyFat: +bodyFat.toFixed(1),
    fatMass: +fatMass.toFixed(1),
    lbm: +lbm.toFixed(1),
    idealRange: `${idealMin}–${idealMax} kg`
  };
}
