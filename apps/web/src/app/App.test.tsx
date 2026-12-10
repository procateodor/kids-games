import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { App } from './App';
import { initI18n, getI18n } from '@/platform/i18n/init';

describe('App (Phase 1)', () => {
  beforeEach(async () => { await initI18n('ro'); });

  it('renders the name and the Romanian paragraph, then switches to English', async () => {
    render(<I18nextProvider i18n={getI18n()}><App /></I18nextProvider>);
    expect(screen.getByRole('heading', { name: 'Poiana' })).toBeInTheDocument();
    expect(screen.getByText(/încercând și descoperind/)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ro');
    await act(async () => { await userEvent.click(screen.getByRole('button', { name: 'English' })); });
    expect(await screen.findByText(/trying and discovering/)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('Romanian plurals (doc 19 §4)', () => {
  it('uses one, few and other with „de”', async () => {
    const i18n = await initI18n('ro');
    const t = i18n.getFixedT('ro');
    expect(t('count.level', { count: 1 })).toBe('1 nivel');
    expect(t('count.level', { count: 2 })).toBe('2 niveluri');
    expect(t('count.level', { count: 19 })).toBe('19 niveluri');
    expect(t('count.level', { count: 20 })).toBe('20 de niveluri');
    expect(t('count.level', { count: 101 })).toBe('101 niveluri');
    expect(t('count.level', { count: 120 })).toBe('120 de niveluri');
    expect(t('count.level', { count: 0 })).toBe('0 niveluri');
  });
});
