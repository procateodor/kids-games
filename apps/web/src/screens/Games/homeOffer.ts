import { homeWay, type HomeWay } from '@/platform/offline/homeScreen';

/**
 * Whether the page of games offers a grown-up to put Poiana on the Home Screen: on one day only, once that day's goal is
 * reached (the child has liked it, and it is a good place to stop), on a phone or a tablet that has it not there yet.
 * On an iPhone or iPad the icon starts from zero, so it is said on the first day alone, when hardly anything is won.
 */
export function homeOffer({ asked, today, goalMet, days, way = homeWay(), touch = window.matchMedia?.('(pointer: coarse)').matches }: {
  /** `settings.homeAsked`. */
  asked: string; today: string; goalMet: boolean; /** Days with XP, today counted. */ days: number; way?: HomeWay | null; touch?: boolean;
}): HomeWay | null {
  if (!way || way === 'desktop' || !touch || !goalMet) return null;
  if (asked !== '' && asked !== today) return null;
  return way === 'ios' && days > 1 ? null : way;
}
