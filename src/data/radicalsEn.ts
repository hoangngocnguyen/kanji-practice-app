import type { Locale } from '../i18n/types';
import { RadicalComponent, RadicalInfo } from '../types/radical';
import { getRadicalNumber } from './radicalsData';

/**
 * Authoritative English names for all 214 Kangxi Radicals (Unicode standard order).
 */
export const RADICAL_NAMES_EN: Record<number, string> = {
  1: 'One', 2: 'Line', 3: 'Dot', 4: 'Slash', 5: 'Second', 6: 'Hook',
  7: 'Two', 8: 'Lid', 9: 'Person', 10: 'Legs', 11: 'Enter', 12: 'Eight',
  13: 'Down box', 14: 'Cover', 15: 'Ice', 16: 'Table', 17: 'Open box', 18: 'Knife',
  19: 'Power', 20: 'Wrap', 21: 'Spoon', 22: 'Right open box', 23: 'Hiding enclosure', 24: 'Ten',
  25: 'Divination', 26: 'Seal', 27: 'Cliff', 28: 'Private', 29: 'Again', 30: 'Mouth',
  31: 'Enclosure', 32: 'Earth', 33: 'Scholar', 34: 'Go', 35: 'Go slowly', 36: 'Evening',
  37: 'Big', 38: 'Woman', 39: 'Child', 40: 'Roof', 41: 'Inch', 42: 'Small',
  43: 'Lame', 44: 'Corpse', 45: 'Sprout', 46: 'Mountain', 47: 'River', 48: 'Work',
  49: 'Oneself', 50: 'Towel', 51: 'Dry', 52: 'Short thread', 53: 'Dotted cliff', 54: 'Long stride',
  55: 'Two hands', 56: 'Shoot', 57: 'Bow', 58: 'Snout', 59: 'Bristle', 60: 'Step',
  61: 'Heart', 62: 'Halberd', 63: 'Door', 64: 'Hand', 65: 'Branch', 66: 'Rap',
  67: 'Script', 68: 'Dipper', 69: 'Axe', 70: 'Square', 71: 'Not', 72: 'Sun',
  73: 'Say', 74: 'Moon', 75: 'Tree', 76: 'Lack', 77: 'Stop', 78: 'Death',
  79: 'Weapon', 80: 'Do not', 81: 'Compare', 82: 'Fur', 83: 'Clan', 84: 'Steam',
  85: 'Water', 86: 'Fire', 87: 'Claw', 88: 'Father', 89: 'Double X', 90: 'Split wood',
  91: 'Slice', 92: 'Fang', 93: 'Cow', 94: 'Dog', 95: 'Profound', 96: 'Jade',
  97: 'Melon', 98: 'Tile', 99: 'Sweet', 100: 'Life', 101: 'Use', 102: 'Field',
  103: 'Bolt of cloth', 104: 'Sickness', 105: 'Dotted tent', 106: 'White', 107: 'Skin', 108: 'Dish',
  109: 'Eye', 110: 'Spear', 111: 'Arrow', 112: 'Stone', 113: 'Spirit', 114: 'Track',
  115: 'Grain', 116: 'Cave', 117: 'Stand', 118: 'Bamboo', 119: 'Rice', 120: 'Silk',
  121: 'Jar', 122: 'Net', 123: 'Sheep', 124: 'Feather', 125: 'Old', 126: 'And',
  127: 'Plow', 128: 'Ear', 129: 'Brush', 130: 'Meat', 131: 'Minister', 132: 'Self',
  133: 'Arrive', 134: 'Mortar', 135: 'Tongue', 136: 'Oppose', 137: 'Boat', 138: 'Stopping',
  139: 'Color', 140: 'Grass', 141: 'Tiger', 142: 'Insect', 143: 'Blood', 144: 'Walk enclosure',
  145: 'Clothes', 146: 'West', 147: 'See', 148: 'Horn', 149: 'Speech', 150: 'Valley',
  151: 'Bean', 152: 'Pig', 153: 'Badger', 154: 'Shell', 155: 'Red', 156: 'Run',
  157: 'Foot', 158: 'Body', 159: 'Cart', 160: 'Bitter', 161: 'Morning', 162: 'Walk',
  163: 'City', 164: 'Wine', 165: 'Distinguish', 166: 'Village', 167: 'Gold', 168: 'Long',
  169: 'Gate', 170: 'Mound', 171: 'Slave', 172: 'Short-tailed bird', 173: 'Rain', 174: 'Blue',
  175: 'Wrong', 176: 'Face', 177: 'Leather', 178: 'Tanned leather', 179: 'Leek', 180: 'Sound',
  181: 'Leaf', 182: 'Wind', 183: 'Fly', 184: 'Eat', 185: 'Head', 186: 'Fragrant',
  187: 'Horse', 188: 'Bone', 189: 'Tall', 190: 'Hair', 191: 'Fight', 192: 'Sacrificial wine',
  193: 'Cauldron', 194: 'Ghost', 195: 'Fish', 196: 'Bird', 197: 'Salt', 198: 'Deer',
  199: 'Wheat', 200: 'Hemp', 201: 'Yellow', 202: 'Millet', 203: 'Black', 204: 'Embroidery',
  205: 'Frog', 206: 'Tripod', 207: 'Drum', 208: 'Rat', 209: 'Nose', 210: 'Even',
  211: 'Tooth', 212: 'Dragon', 213: 'Turtle', 214: 'Flute',
};

export function getRadicalNameEn(radicalNumber?: number | null): string | undefined {
  if (!radicalNumber) return undefined;
  return RADICAL_NAMES_EN[radicalNumber];
}

export function getRadicalDisplayName(
  rad:
    | Pick<RadicalInfo, 'number' | 'hanViet' | 'meaning'>
    | Pick<RadicalComponent, 'radical' | 'variant' | 'hanViet' | 'meaning'>,
  locale: Locale
): string {
  if (locale === 'en') {
    const num =
      'number' in rad
        ? rad.number
        : getRadicalNumber(rad.radical) ?? (rad.variant ? getRadicalNumber(rad.variant) : null);
    if (num && RADICAL_NAMES_EN[num]) return RADICAL_NAMES_EN[num];
    return num ? `Radical #${num}` : '';
  }
  return rad.hanViet;
}
