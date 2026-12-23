import { createHash } from 'crypto';
import { CHARTE, CONDITIONS } from '../src/lib/textes';
import { VERSION_TEXTES } from '../src/lib/versionTextes';

test('la version des textes acceptés suit la charte et les conditions', () => {
  const empreinte = createHash('sha256').update(CHARTE + CONDITIONS).digest('hex').slice(0, 12);
  // La charte ou les conditions ont changé ? Mets la date du jour dans src/lib/versionTextes.ts, puis les deux valeurs ici.
  expect([VERSION_TEXTES, empreinte]).toEqual(['2026-12-23.2', '15332ea39dd7']);
});
