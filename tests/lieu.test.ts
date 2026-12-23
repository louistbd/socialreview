import { jourDuTop } from '../src/lib/lieu';

test('le mois du top suit la base : minuit à Montréal, pas à Paris', () => {
  expect(jourDuTop(new Date('2026-12-31T23:30:00Z')).getMonth()).toBe(11); // 0 h 30 le 1er janvier à Paris
  expect(jourDuTop(new Date('2027-01-01T05:30:00Z')).getMonth()).toBe(0);
  expect(jourDuTop(new Date('2026-07-01T03:30:00Z')).getMonth()).toBe(5); // heure d'été
});
