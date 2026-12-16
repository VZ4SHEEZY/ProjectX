export function getZodiacSign(dateStr: string): string {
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

const ZODIAC_FACTIONS: Record<string, { name: string; color: string }> = {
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

export function previewFactionFromBirthDate(dateOfBirth: string) {
  if (!dateOfBirth) return null;
  const sign = getZodiacSign(dateOfBirth);
  return { sign, ...ZODIAC_FACTIONS[sign] };
}