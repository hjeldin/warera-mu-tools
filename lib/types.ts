// Warera API response shapes

export interface SkillStat {
  level: number;
  total: number;
}

export interface WareraUser {
  _id: string;
  username: string;
  avatarUrl: string;
  leveling: {
    level: number;
    availableSkillPoints: number;
  };
  skills: {
    energy: { currentBarValue: number; total: number };
    health: { currentBarValue: number; total: number };
    hunger: { currentBarValue: number; total: number };
    attack: { buffsPercent: number; total?: number; level?: number };
    criticalChance?: SkillStat;
    criticalDamages?: SkillStat;
    armor?: SkillStat;
    precision?: SkillStat;
    dodge?: SkillStat;
    lootChance?: SkillStat;
    companies?: SkillStat;
    production?: SkillStat;
    management?: SkillStat;
  };
  stats: {
    wealth: { money: number };
  };
  equipment: {
    weapon?: string;
    helmet?: string;
    chest?: string;
    boots?: string;
    gloves?: string;
    pants?: string;
  };
  dates: {
    lastConnectionAt: string;
    lastDailyRewardClaimedAt: string;
    lastDailyCalendarClaimedAt: string;
  };
  isActive: boolean;
  rankings?: {
    userDamages?: { value: number; rank: number; tier: string };
    weeklyUserDamages?: { value: number; rank: number; tier: string };
  };
}

export interface WareraCompany {
  _id: string;
  user: string;  // owner userId — filter by this to get per-player companies
  name: string;
  itemCode: string;
  isFull: boolean;
  workerCount: number;
  activeUpgradeLevels: {
    automatedEngine?: number;
    storage?: number;
    breakRoom?: number;
  };
}

export interface WareraMu {
  _id: string;
  name: string;
  user: string;      // owner userId — include in roster
  members: string[]; // non-owner member userIds
}

export interface GameDates {
  previousDayAt: string;
  nextDayAt: string;
}

export interface Tip {
  id: string;
  icon: string;
  label: string;
  priority: number;
}

export interface CompanyResult {
  company: WareraCompany;
  error?: never;
}
export interface CompanyError {
  companyId: string;
  error: string;
  company?: never;
}
export type CompanyFetchResult = CompanyResult | CompanyError;

export interface PlayerData {
  userId: string;
  user: WareraUser;
  companies: WareraCompany[];
  failedCompanyIds: string[];
  tips: Tip[];
  isInactive: boolean;
}

export interface MuRoster {
  muId: string;
  name: string;
  memberIds: string[]; // all members including owner
}

export interface AppSettings {
  muId: string;
  pollIntervalMs: number;
}

export interface RosterEntry {
  userId: string;
  user?: WareraUser;
  companies?: WareraCompany[];
  failedCompanyIds?: string[];
  error?: string;
}
