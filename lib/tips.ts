import type { WareraUser, WareraCompany, Tip } from './types';

const INACTIVE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 h

export function isInactive(user: WareraUser, now: Date = new Date()): boolean {
  const lastSeen = new Date(user.dates.lastConnectionAt).getTime();
  return now.getTime() - lastSeen > INACTIVE_THRESHOLD_MS;
}

export function computeTips(
  user: WareraUser,
  companies: WareraCompany[],
  previousDayAt: string
): Tip[] {
  const tips: Tip[] = [];
  const prevDay = new Date(previousDayAt).getTime();

  if (new Date(user.dates.lastDailyRewardClaimedAt).getTime() < prevDay) {
    tips.push({ id: 'dailyReward', icon: '🎁', label: 'Daily reward unclaimed', priority: 1 });
  }

  if (new Date(user.dates.lastDailyCalendarClaimedAt).getTime() < prevDay) {
    tips.push({ id: 'dailyCalendar', icon: '📅', label: 'Calendar unclaimed', priority: 2 });
  }

  const { hunger, energy, health } = user.skills;
  if (hunger.currentBarValue >= hunger.total) {
    tips.push({ id: 'hunger', icon: '🍖', label: 'Hungry — go work', priority: 3 });
  }
  if (energy.currentBarValue / energy.total < 0.25) {
    tips.push({ id: 'energy', icon: '⚡', label: 'Energy critical', priority: 4 });
  }
  if (health.currentBarValue / health.total < 0.25) {
    tips.push({ id: 'health', icon: '❤️', label: 'Health critical', priority: 5 });
  }

  for (const c of companies) {
    if (c.isFull) {
      tips.push({ id: `companyFull:${c._id}`, icon: '🏭', label: `${c.name} full`, priority: 6 });
    }
    if (c.workerCount === 0) {
      tips.push({ id: `companyEmpty:${c._id}`, icon: '👷', label: `${c.name} empty`, priority: 7 });
    }
  }

  if (user.leveling.availableSkillPoints > 0) {
    tips.push({ id: 'skillPoints', icon: '⬆️', label: 'Skill points available', priority: 8 });
  }

  return tips.sort((a, b) => a.priority - b.priority);
}
