const RAD = Math.PI / 180;
const sin = (deg: number) => Math.sin(deg * RAD);
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);

/** New moon number k since January 2000 (Meeus, Astronomical Algorithms, ch. 49). */
const newMoon = (k: number): Date => {
  const T = k / 1236.85;
  const E = 1 - 0.002516 * T;
  const M = 2.5534 + 29.1053567 * k;
  const Mm = 201.5643 + 385.81693528 * k;
  const F = 160.7108 + 390.67050284 * k;
  const days =
    5.09766 +
    29.530588861 * k +
    0.00015437 * T * T -
    0.4072 * sin(Mm) +
    0.17241 * E * sin(M) +
    0.01608 * sin(2 * Mm) +
    0.01039 * sin(2 * F) +
    0.00739 * E * sin(Mm - M) -
    0.00514 * E * sin(Mm + M) +
    0.00208 * E * E * sin(2 * M);
  return new Date(J2000 + days * DAY - 70_000);
};

export const nextNewMoon = (from: Date): Date => {
  let k = Math.floor((from.getTime() - J2000) / DAY / 29.530588861) - 1;
  while (newMoon(k) < from) k++;
  return newMoon(k);
};

/** Illuminated fraction (0–1) and direction of the moon (Meeus, ch. 48). */
export const moonAt = (date: Date) => {
  const T = (date.getTime() - J2000) / DAY / 36525;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mm = 134.9633964 + 477198.8675055 * T;
  const angle =
    180 -
    D -
    6.289 * sin(Mm) +
    2.1 * sin(M) -
    1.274 * sin(2 * D - Mm) -
    0.658 * sin(2 * D) -
    0.214 * sin(2 * Mm) -
    0.11 * sin(D);
  const lit = (1 + Math.cos(angle * RAD)) / 2;
  const waxing = ((D % 360) + 360) % 360 < 180;
  const direction = waxing ? "waxing" : "waning";
  const name =
    lit < 0.02
      ? "new moon"
      : lit > 0.98
        ? "full moon"
        : lit > 0.45 && lit < 0.55
          ? waxing
            ? "first quarter"
            : "last quarter"
          : `${direction} ${lit < 0.5 ? "crescent" : "gibbous"}`;
  return { lit, waxing, name };
};
