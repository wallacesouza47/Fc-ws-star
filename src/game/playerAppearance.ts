import { UTCard } from './types';

export type HairStyleId = 'buzz' | 'crop' | 'slick' | 'curls' | 'braids' | 'flow';
export type BeardStyleId = 'none' | 'stubble' | 'full' | 'goatee';

export interface PlayerAppearance {
  hairStyle: HairStyleId;
  beardStyle: BeardStyleId;
  hairColor: string;
  irisColor: string;
  hasHeadband: boolean;
  longSleeve: boolean;
  wristTape: boolean;
  bootPrimary: string;
  bootAccent: string;
  buildScaleX: number; // athletic shoulder/chest width variation
  heightScale: number;
}

export function hashAppearance(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Maps real-world stars & legends to recognizable hairstyles, facial hair,
 * iris color, sleeve length, and boot colors used consistently across both
 * 2D UT Cards and the 3D WebGL Player Model.
 */
export function getPlayerAppearance(
  name: string,
  uid: string,
  defaultHair: string,
  position: string,
  ovr: number,
  rarity?: string
): PlayerAppearance {
  const n = name.toLowerCase();
  const seed = hashAppearance(uid + name);

  const irisPalette = ['#3B2618', '#4F3521', '#2B1B12', '#52442D', '#2D4F45', '#476A8A'];
  let hairStyle: HairStyleId = (['buzz', 'crop', 'slick', 'curls', 'braids', 'flow'] as HairStyleId[])[
    seed % 6
  ];
  // Bias procedural pool toward modern cuts
  if (hairStyle === 'flow' && seed % 3 !== 0) hairStyle = 'crop';

  let beardStyle: BeardStyleId = seed % 3 === 0 ? 'stubble' : seed % 5 === 0 ? 'full' : 'none';
  let hairColor = defaultHair;
  let irisColor = irisPalette[seed % irisPalette.length];
  let hasHeadband = false;
  let longSleeve = rarity === 'icone' && seed % 2 === 0;
  let wristTape = seed % 2 === 0;
  let bootPrimary = '#131820';
  let bootAccent = '#C8FF00';
  let buildScaleX = 1.0;
  let heightScale = 1.0;

  if (n.includes('viní') || n.includes('vinici')) {
    hairStyle = 'braids';
    beardStyle = 'stubble';
    hairColor = '#141110';
    irisColor = '#2B1B12';
    bootPrimary = '#11161E';
    bootAccent = '#FACC15';
    wristTape = true;
  } else if (n.includes('mbapp')) {
    hairStyle = 'buzz';
    beardStyle = 'stubble';
    hairColor = '#161311';
    irisColor = '#3B2618';
    bootPrimary = '#F8FAFC';
    bootAccent = '#38BDF8';
    buildScaleX = 1.02;
  } else if (n.includes('haaland')) {
    hairStyle = 'flow';
    beardStyle = 'none';
    hairColor = '#D4B46A';
    irisColor = '#4D7EA8';
    hasHeadband = true;
    bootPrimary = '#0F172A';
    bootAccent = '#38BDF8';
    buildScaleX = 1.08;
    heightScale = 1.05;
  } else if (n.includes('messi')) {
    hairStyle = 'crop';
    beardStyle = 'full';
    hairColor = '#3D2A1C';
    irisColor = '#3B2618';
    bootPrimary = '#F1F5F9';
    bootAccent = '#F5C542';
    heightScale = 0.96;
    buildScaleX = 0.98;
  } else if (n.includes('neymar')) {
    hairStyle = 'crop';
    beardStyle = 'stubble';
    hairColor = '#221A14';
    irisColor = '#4F3521';
    wristTape = true;
    bootPrimary = '#C8FF00';
    bootAccent = '#0B0E11';
    heightScale = 0.98;
  } else if (n.includes('cristiano') || (n.includes('ronaldo') && !n.includes('ronaldinho') && !n.includes('fenômeno') && !n.includes('nazário'))) {
    hairStyle = 'slick';
    beardStyle = 'stubble';
    hairColor = '#1C1613';
    irisColor = '#3B2618';
    longSleeve = true;
    bootPrimary = '#F8FAFC';
    bootAccent = '#C8FF00';
    buildScaleX = 1.06;
    heightScale = 1.03;
  } else if (n.includes('fenômeno') || n.includes('nazário')) {
    hairStyle = 'buzz';
    beardStyle = 'none';
    hairColor = '#171412';
    irisColor = '#2B1B12';
    bootPrimary = '#1E3A8A';
    bootAccent = '#FACC15';
    buildScaleX = 1.05;
  } else if (n.includes('ronaldinho')) {
    hairStyle = 'braids';
    beardStyle = 'goatee';
    hairColor = '#171210';
    irisColor = '#2B1B12';
    hasHeadband = true;
    bootPrimary = '#F8FAFC';
    bootAccent = '#D4AF37';
  } else if (n.includes('pelé') || n.includes('pele')) {
    hairStyle = 'buzz';
    beardStyle = 'none';
    hairColor = '#141110';
    irisColor = '#2B1B12';
    bootPrimary = '#18181B';
    bootAccent = '#D4AF37';
  } else if (n.includes('bellingham')) {
    hairStyle = 'crop';
    beardStyle = 'stubble';
    hairColor = '#181412';
    irisColor = '#2B1B12';
    bootPrimary = '#0F172A';
    bootAccent = '#F5C542';
    heightScale = 1.03;
    buildScaleX = 1.03;
  } else if (n.includes('yamal')) {
    hairStyle = 'curls';
    beardStyle = 'none';
    hairColor = '#1A1613';
    irisColor = '#3B2618';
    bootPrimary = '#EC4899';
    bootAccent = '#F8FAFC';
    heightScale = 0.99;
  } else if (n.includes('salah')) {
    hairStyle = 'curls';
    beardStyle = 'full';
    hairColor = '#171412';
    irisColor = '#2B1B12';
    bootPrimary = '#EF4444';
    bootAccent = '#F8FAFC';
  } else if (n.includes('bruyne')) {
    hairStyle = 'slick';
    beardStyle = 'stubble';
    hairColor = '#B56E3E';
    irisColor = '#5382A1';
    bootPrimary = '#38BDF8';
    bootAccent = '#FFFFFF';
  } else if (n.includes('zidane')) {
    hairStyle = 'buzz';
    beardStyle = 'stubble';
    hairColor = '#2F2722';
    irisColor = '#3D5E4C';
    bootPrimary = '#141414';
    bootAccent = '#F8FAFC';
    heightScale = 1.02;
  } else if (n.includes('maradona')) {
    hairStyle = 'curls';
    beardStyle = 'stubble';
    hairColor = '#161210';
    irisColor = '#2B1B12';
    heightScale = 0.94;
    buildScaleX = 1.04;
  } else if (n.includes('van dijk')) {
    hairStyle = 'slick';
    beardStyle = 'full';
    hairColor = '#1B1613';
    irisColor = '#2B1B12';
    heightScale = 1.06;
    buildScaleX = 1.07;
  } else if (n.includes('kane') || n.includes('lewandowski')) {
    hairStyle = 'slick';
    beardStyle = 'stubble';
    hairColor = '#5C432B';
    irisColor = '#4D7EA8';
    heightScale = 1.03;
    buildScaleX = 1.04;
  } else if (n.includes('alisson') || n.includes('courtois') || n.includes('ederson') || position === 'GOL') {
    hairStyle = 'crop';
    beardStyle = seed % 2 === 0 ? 'full' : 'stubble';
    heightScale = 1.05;
    buildScaleX = 1.04;
    longSleeve = true;
  }

  if (ovr >= 91 && beardStyle === 'none' && hairStyle !== 'curls') {
    bootAccent = '#F5C542';
  }

  return {
    hairStyle,
    beardStyle,
    hairColor,
    irisColor,
    hasHeadband,
    longSleeve,
    wristTape,
    bootPrimary,
    bootAccent,
    buildScaleX,
    heightScale,
  };
}

export function getCardAppearance(card: UTCard): PlayerAppearance {
  return getPlayerAppearance(
    card.name,
    card.uid,
    card.hair,
    card.position,
    card.ovr,
    card.rarity
  );
}
