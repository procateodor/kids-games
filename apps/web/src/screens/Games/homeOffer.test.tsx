import { act, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { homeWay, install, listenForInstall } from '@/platform/offline/homeScreen';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import HomeCard from './HomeCard';
import { homeOffer } from './homeOffer';

const day = { asked: '', today: '2026-12-26', goalMet: true, days: 1, way: 'android' as const, touch: true };
const nav = (userAgent: string, maxTouchPoints = 5) => ({ userAgent, maxTouchPoints });
afterEach(() => act(() => useSettings.setState({ homeAsked: '' })));

describe('the Home Screen, offered to a grown-up', () => {
  it('once the day’s goal is reached, on a phone or a tablet, for one day', () => {
    expect(homeOffer(day)).toBe('android');
    expect(homeOffer({ ...day, goalMet: false })).toBeNull();
    expect(homeOffer({ ...day, touch: false, way: 'ask' })).toBeNull();
    expect(homeOffer({ ...day, way: null })).toBeNull();
    expect(homeOffer({ ...day, way: 'desktop' })).toBeNull();
    expect(homeOffer({ ...day, asked: '2026-12-26' })).toBe('android');
    expect(homeOffer({ ...day, asked: '2026-12-25' })).toBeNull();
    expect(homeOffer({ ...day, asked: 'no' })).toBeNull();
  });

  it('on an iPhone, where the icon starts from zero, on the first day alone', () => {
    expect(homeOffer({ ...day, way: 'ios' })).toBe('ios');
    expect(homeOffer({ ...day, way: 'ios', days: 2 })).toBeNull();
    expect(homeOffer({ ...day, days: 2 })).toBe('android');
  });

  it('knows the way there: an iPad that says it is a Mac, a phone, and an app already opened from its icon', () => {
    expect(homeWay(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)'), false, false)).toBe('ios');
    expect(homeWay(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X)'), false, false)).toBe('ios');
    expect(homeWay(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0), false, false)).toBe('desktop');
    expect(homeWay(nav('Mozilla/5.0 (Linux; Android 15)'), false, false)).toBe('android');
    expect(homeWay(nav('Mozilla/5.0 (Linux; Android 15)'), true, false)).toBe('ask');
    expect(homeWay(nav('Mozilla/5.0 (Linux; Android 15)'), true, true)).toBeNull();
    expect(homeWay({ ...nav('Mozilla/5.0 (iPhone)'), standalone: true }, false, false)).toBeNull();
  });

  it('the browser’s own bar is held back, and its question asked by the key, once', () => {
    listenForInstall();
    const prompt = vi.fn(() => Promise.resolve());
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(homeWay(nav('Android'))).toBe('ask');
    install();
    install();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(homeWay(nav('Android'))).toBe('android');
  });

  it('the card notes the day it was shown and is closed for good', async () => {
    await renderWithI18n(<MemoryRouter><HomeCard way="ios" today="2026-12-26" locale="ro" /></MemoryRouter>);
    expect(useSettings.getState().homeAsked).toBe('2026-12-26');
    expect(screen.getByRole('region', { name: 'Pentru un adult' })).toHaveTextContent('începe de la zero');
    expect(screen.getByRole('link', { name: 'Vezi cum' })).toHaveAttribute('href', '/#ecran');
    fireEvent.click(screen.getByRole('button', { name: 'Nu, mulțumim' }));
    expect(useSettings.getState().homeAsked).toBe('no');
  });
});
