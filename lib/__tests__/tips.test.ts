import { describe, it, expect } from 'vitest';
import { computeTips, isInactive } from '../tips';
import type { WareraUser, WareraCompany } from '../types';

function makeUser(overrides: Partial<WareraUser> = {}): WareraUser {
  return {
    _id: 'u1', username: 'test', avatarUrl: '', isActive: true,
    leveling: { level: 30, availableSkillPoints: 0 },
    skills: {
      energy: { currentBarValue: 80, total: 80 },
      health: { currentBarValue: 140, total: 140 },
      hunger: { currentBarValue: 0, total: 7 },
      attack: { buffsPercent: 0 },
    },
    stats: { wealth: { money: 500 } },
    equipment: {},
    dates: {
      lastConnectionAt: new Date().toISOString(),
      lastDailyRewardClaimedAt: new Date().toISOString(),
      lastDailyCalendarClaimedAt: new Date().toISOString(),
    },
    ...overrides,
  };
}

const YESTERDAY = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
const TODAY_MIDNIGHT = new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString();

describe('isInactive', () => {
  it('returns false when connected within 24h', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: '', lastDailyCalendarClaimedAt: '' } });
    expect(isInactive(user)).toBe(false);
  });
  it('returns true when last connection was 25h ago', () => {
    const ago25h = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
    const user = makeUser({ dates: { lastConnectionAt: ago25h, lastDailyRewardClaimedAt: '', lastDailyCalendarClaimedAt: '' } });
    expect(isInactive(user)).toBe(true);
  });
});

describe('computeTips', () => {
  it('returns empty array when player has no issues', () => {
    const user = makeUser();
    expect(computeTips(user, [], TODAY_MIDNIGHT)).toHaveLength(0);
  });

  it('fires daily reward tip when last claimed before previousDayAt', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: YESTERDAY, lastDailyCalendarClaimedAt: new Date().toISOString() } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'dailyReward')).toBe(true);
  });

  it('fires daily calendar tip when last claimed before previousDayAt', () => {
    const user = makeUser({ dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: new Date().toISOString(), lastDailyCalendarClaimedAt: YESTERDAY } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'dailyCalendar')).toBe(true);
  });

  it('fires hunger tip when hunger bar is full', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 80, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 7, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'hunger')).toBe(true);
  });

  it('fires energy tip when energy is below 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 7, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'energy')).toBe(true);
  });

  it('does NOT fire energy tip at exactly 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 20, total: 80 }, health: { currentBarValue: 140, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'energy')).toBe(false);
  });

  it('fires health tip when health is below 25%', () => {
    const user = makeUser({ skills: { energy: { currentBarValue: 80, total: 80 }, health: { currentBarValue: 20, total: 140 }, hunger: { currentBarValue: 0, total: 7 }, attack: { buffsPercent: 0 } } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'health')).toBe(true);
  });

  it('fires per-company full tip with company name', () => {
    const user = makeUser();
    const company: WareraCompany = { _id: 'c1', name: 'Stalka', itemCode: 'iron', isFull: true, workerCount: 3, activeUpgradeLevels: { automatedEngine: 4, storage: 1 } };
    const tips = computeTips(user, [company], TODAY_MIDNIGHT);
    const tip = tips.find((t) => t.id === 'companyFull:c1');
    expect(tip).toBeDefined();
    expect(tip?.label).toBe('Stalka full');
    expect(tip?.icon).toBe('🏭');
  });

  it('fires per-company empty tip when workerCount is 0', () => {
    const user = makeUser();
    const company: WareraCompany = { _id: 'c2', name: 'FarmOne', itemCode: 'food', isFull: false, workerCount: 0, activeUpgradeLevels: {} };
    const tips = computeTips(user, [company], TODAY_MIDNIGHT);
    const tip = tips.find((t) => t.id === 'companyEmpty:c2');
    expect(tip).toBeDefined();
    expect(tip?.label).toBe('FarmOne empty');
    expect(tip?.icon).toBe('👷');
  });

  it('fires skill points tip when availableSkillPoints > 0', () => {
    const user = makeUser({ leveling: { level: 30, availableSkillPoints: 3 } });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    expect(tips.some((t) => t.id === 'skillPoints')).toBe(true);
  });

  it('returns tips sorted by priority ascending', () => {
    const user = makeUser({
      leveling: { level: 30, availableSkillPoints: 3 },
      dates: { lastConnectionAt: new Date().toISOString(), lastDailyRewardClaimedAt: YESTERDAY, lastDailyCalendarClaimedAt: YESTERDAY },
    });
    const tips = computeTips(user, [], TODAY_MIDNIGHT);
    for (let i = 1; i < tips.length; i++) {
      expect(tips[i].priority).toBeGreaterThanOrEqual(tips[i - 1].priority);
    }
  });
});
