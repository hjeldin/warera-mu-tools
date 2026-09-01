// PROTOTYPE — mock data matching real Warera API shape

export type Tip = {
  id: string;
  icon: string;
  label: string;
  priority: number;
};

export type Company = {
  id: string;
  name: string;
  itemCode: string;
  isFull: boolean;
  workerCount: number;
  automationLevel: number;
  storageLevel: number;
};

export type Player = {
  id: string;
  username: string;
  avatarUrl: string;
  level: number;
  money: number;
  buffActive: boolean;
  isInactive: boolean;
  isStale: boolean;
  lastRefreshedAt: Date;
  skills: {
    energy: { current: number; total: number };
    health: { current: number; total: number };
    hunger: { current: number; total: number };
  };
  leveling: { availableSkillPoints: number };
  equipment: { weapon: string; helmet: string; chest: string; boots: string; gloves: string; pants: string };
  companies: Company[];
  tips: Tip[];
};

function makeTips(p: Omit<Player, "tips">): Tip[] {
  const tips: Tip[] = [];
  const now = new Date();
  const previousDayAt = new Date(); previousDayAt.setUTCHours(0, 0, 0, 0);

  if (p.skills.hunger.current >= p.skills.hunger.total) tips.push({ id: "hunger", icon: "🍖", label: "Hungry — go work", priority: 3 });
  if (p.skills.energy.current / p.skills.energy.total < 0.25) tips.push({ id: "energy", icon: "⚡", label: "Energy critical", priority: 4 });
  if (p.skills.health.current / p.skills.health.total < 0.25) tips.push({ id: "health", icon: "❤️", label: "Health critical", priority: 5 });
  for (const c of p.companies) {
    if (c.isFull) tips.push({ id: `full-${c.id}`, icon: "🏭", label: `${c.name} full`, priority: 6 });
    if (c.workerCount === 0) tips.push({ id: `empty-${c.id}`, icon: "👷", label: `${c.name} empty`, priority: 7 });
  }
  if (p.leveling.availableSkillPoints > 0) tips.push({ id: "skillpoints", icon: "⬆️", label: "Skill points available", priority: 8 });
  return tips.sort((a, b) => a.priority - b.priority);
}

function player(overrides: Partial<Player> & { id: string; username: string }): Player {
  const base: Omit<Player, "tips"> = {
    avatarUrl: "",
    level: 30 + Math.floor(Math.random() * 20),
    money: Math.floor(Math.random() * 5000),
    buffActive: Math.random() > 0.7,
    isInactive: false,
    isStale: false,
    lastRefreshedAt: new Date(),
    skills: {
      energy: { current: Math.floor(Math.random() * 80), total: 80 },
      health: { current: Math.floor(Math.random() * 140), total: 140 },
      hunger: { current: Math.floor(Math.random() * 10), total: 10 },
    },
    leveling: { availableSkillPoints: Math.random() > 0.6 ? Math.floor(Math.random() * 5) + 1 : 0 },
    equipment: { weapon: "Sword", helmet: "Iron Helm", chest: "Chain Mail", boots: "Leather Boots", gloves: "Iron Gloves", pants: "Chain Pants" },
    companies: [],
    ...overrides,
  };
  return { ...base, tips: makeTips(base) };
}

export const MOCK_PLAYERS: Player[] = [
  player({
    id: "1", username: "hjeldin",
    level: 35, money: 1367,
    skills: { energy: { current: 5, total: 30 }, health: { current: 105, total: 140 }, hunger: { current: 7, total: 7 } },
    leveling: { availableSkillPoints: 5 },
    companies: [
      { id: "c1", name: "Stalka", itemCode: "iron", isFull: false, workerCount: 0, automationLevel: 4, storageLevel: 1 },
      { id: "c2", name: "AlGhazali INC. 1", itemCode: "food", isFull: true, workerCount: 3, automationLevel: 2, storageLevel: 2 },
    ],
  }),
  player({
    id: "2", username: "BlackKnight99",
    level: 42, money: 3200,
    skills: { energy: { current: 60, total: 90 }, health: { current: 20, total: 140 }, hunger: { current: 4, total: 7 } },
    companies: [
      { id: "c3", name: "Steel Corp", itemCode: "iron", isFull: false, workerCount: 5, automationLevel: 3, storageLevel: 3 },
    ],
  }),
  player({
    id: "3", username: "Leonida_IT",
    level: 28, money: 890,
    isInactive: true,
    skills: { energy: { current: 80, total: 80 }, health: { current: 140, total: 140 }, hunger: { current: 0, total: 7 } },
    companies: [],
  }),
  player({
    id: "4", username: "CapoClan",
    level: 55, money: 12400,
    isStale: true,
    skills: { energy: { current: 25, total: 100 }, health: { current: 140, total: 140 }, hunger: { current: 7, total: 7 } },
    leveling: { availableSkillPoints: 0 },
    companies: [
      { id: "c4", name: "War Machine", itemCode: "weapon", isFull: true, workerCount: 0, automationLevel: 5, storageLevel: 5 },
      { id: "c5", name: "Food Hub", itemCode: "food", isFull: false, workerCount: 8, automationLevel: 1, storageLevel: 2 },
      { id: "c6", name: "Oil Fields", itemCode: "oil", isFull: false, workerCount: 0, automationLevel: 3, storageLevel: 1 },
    ],
  }),
  player({ id: "5", username: "Verdiana_F", level: 31, money: 2100, companies: [{ id: "c7", name: "Farm One", itemCode: "food", isFull: false, workerCount: 4, automationLevel: 2, storageLevel: 1 }] }),
  player({ id: "6", username: "TigerMario", level: 38, money: 560, companies: [] }),
  player({ id: "7", username: "SilentBob_ITA", level: 22, money: 4500, isStale: true, companies: [{ id: "c8", name: "Bob's Iron", itemCode: "iron", isFull: true, workerCount: 0, automationLevel: 1, storageLevel: 1 }] }),
  player({ id: "8", username: "NightOwl", level: 47, money: 8800, companies: [] }),
];
