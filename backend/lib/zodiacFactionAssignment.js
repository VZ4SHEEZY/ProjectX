'use strict';

function getZodiacSign(dateStr) {
  const date = new Date(dateStr);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'Aries';
  if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'Taurus';
  if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'Gemini';
  if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'Cancer';
  if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'Leo';
  if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'Virgo';
  if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'Libra';
  if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'Scorpio';
  if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'Sagittarius';
  if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'Capricorn';
  if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'Aquarius';
  return 'Pisces';
}

const ZODIAC_FACTIONS = {
  Aries: { name: 'Inferno Grid', color: '#FF4500' },
  Taurus: { name: 'Iron Veil', color: '#8C8C8C' },
  Gemini: { name: 'Void Circuit', color: '#00FFFF' },
  Cancer: { name: 'Steel Covenant', color: '#4A7FA5' },
  Leo: { name: 'Gold Syndicate', color: '#FFD700' },
  Virgo: { name: 'Toxic Bloom', color: '#7FFF00' },
  Libra: { name: 'Azure Phantom', color: '#00CCFF' },
  Scorpio: { name: 'Neon Wraith', color: '#9B59B6' },
  Sagittarius: { name: 'Nova Rift', color: '#FF69B4' },
  Capricorn: { name: 'Obsidian Pact', color: '#4B0082' },
  Aquarius: { name: 'Quantum Veil', color: '#7DF9FF' },
  Pisces: { name: 'Phantom Signal', color: '#E8E8E8' },
};

const EXTRA_FACTION_COLORS = {
  Unaffiliated: '#39FF14',
  'Crimson Static': '#DC143C',
  'Scarlet Dominion': '#8B0000',
  'Chrome Legion': '#C0C0C0',
  'Ember Protocol': '#FF6B00',
  'Violet Surge': '#8A2BE2',
  'Binary Ghost': '#00FF41',
  'Copper Throne': '#B87333',
  'Silver Wraith': '#B8B8B8',
};

function buildFactionColorMap() {
  const colors = { ...EXTRA_FACTION_COLORS };
  for (const faction of Object.values(ZODIAC_FACTIONS)) {
    colors[faction.name] = faction.color;
  }
  return colors;
}

const FACTION_COLORS = buildFactionColorMap();

/**
 * Blueprint: zodiac sign from birth date assigns faction at signup.
 * Independent path opts into Unaffiliated without a birth date.
 */
function resolveSignupFaction({ dateOfBirth, independent }) {
  if (independent === true) {
    return {
      faction: 'Unaffiliated',
      factionColor: FACTION_COLORS.Unaffiliated,
      zodiacSign: '',
      membershipSource: null,
      factionAssignmentLocked: false,
    };
  }
  if (!dateOfBirth) {
    return { error: 'BIRTH_DATE_OR_INDEPENDENT_REQUIRED' };
  }
  const zodiacSign = getZodiacSign(dateOfBirth);
  const mapped = ZODIAC_FACTIONS[zodiacSign] || ZODIAC_FACTIONS.Aquarius;
  return {
    faction: mapped.name,
    factionColor: mapped.color,
    zodiacSign,
    membershipSource: 'zodiac_signup',
    factionAssignmentLocked: true,
  };
}

function isZodiacLockedMembershipSource(source) {
  return source === 'zodiac_signup';
}

module.exports = {
  getZodiacSign,
  ZODIAC_FACTIONS,
  FACTION_COLORS,
  resolveSignupFaction,
  isZodiacLockedMembershipSource,
};