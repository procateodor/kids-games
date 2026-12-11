import { initI18n } from './init';

describe('Romanian plurals (doc 19 §4)', () => {
  it('uses one, few and other with „de”', async () => {
    const t = (await initI18n('ro')).getFixedT('ro');
    expect(t('count.level', { count: 1 })).toBe('1 nivel');
    expect(t('count.level', { count: 2 })).toBe('2 niveluri');
    expect(t('count.level', { count: 19 })).toBe('19 niveluri');
    expect(t('count.level', { count: 20 })).toBe('20 de niveluri');
    expect(t('count.level', { count: 101 })).toBe('101 niveluri');
    expect(t('count.level', { count: 120 })).toBe('120 de niveluri');
  });
  it('switches to English with its own plural forms and keeps <html lang> in step', async () => {
    const i18n = await initI18n('en');
    expect(document.documentElement.lang).toBe('en');
    await i18n.loadNamespaces('common');
    expect(i18n.t('count.level', { count: 1 })).toBe('1 level');
    expect(i18n.t('count.level', { count: 20 })).toBe('20 levels');
  });
});
