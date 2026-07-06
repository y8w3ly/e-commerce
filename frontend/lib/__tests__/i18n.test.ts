import { getDirection } from '@/lib/utils';
import { localize, t } from '@/lib/i18n';

describe('i18n', () => {
  it('returns nested translations', () => {
    expect(t('fr', 'nav.home')).toBe('Accueil');
    expect(t('ar', 'nav.home')).toBe('الرئيسية');
  });

  it('mirrors layout direction for arabic', () => {
    expect(getDirection('fr')).toBe('ltr');
    expect(getDirection('ar')).toBe('rtl');
  });

  it('localizes label objects', () => {
    expect(localize('fr', { fr: 'Dashboard', ar: 'لوحة التحكم' })).toBe('Dashboard');
    expect(localize('ar', { fr: 'Dashboard', ar: 'لوحة التحكم' })).toBe('لوحة التحكم');
  });
});
