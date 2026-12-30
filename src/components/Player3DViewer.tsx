import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Club, UTCard } from '../game/types';
import { PlayerAppearance, getCardAppearance } from '../game/playerAppearance';

export type Player3DAnim = 'idle' | 'walk' | 'celebrate' | 'juggle';
export type Player3DCameraView = 'full' | 'portrait' | 'boots';

interface Player3DViewerProps {
  card: UTCard;
  club: Club;
  accentColor: string;
  mode?: 'walkout' | 'showcase';
  anim?: Player3DAnim;
  cameraView?: Player3DCameraView;
  interactive?: boolean;
  autoRotate?: boolean;
  className?: string;
}

let cachedIsSoftwareGl: boolean | null = null;
function detectSoftwareGl(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = false;
    return false;
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full || 'c69c72', 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function adjustColor(hex: string, delta: number, alpha = 1): string {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgba(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)}, ${alpha})`;
}

/**
 * Seamless 360° high-resolution jersey texture for LatheGeometry (phiStart = -PI/2).
 * u = 0.25 (x = 256) is FRONT chest center; u = 0.75 (x = 768) is BACK center.
 */
function createFullJerseyTextures(
  card: UTCard,
  club: Club,
  isIcon: boolean,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 256);

  const isGK = card.position === 'GOL';
  const primary = isIcon ? '#F3EEE0' : isGK ? club.kit.gk : club.kit.primary;
  const secondary = isIcon ? '#C9A227' : isGK ? '#101824' : club.kit.secondary;
  const trim = isIcon ? '#9E7B16' : club.kit.trim;
  const textCol = isIcon ? '#1B160C' : isGK ? '#0B0E11' : club.kit.text;

  // Base cloth
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, W, H);

  // Breathable micro-mesh knit weave in albedo & bump
  ctx.fillStyle = 'rgba(255,255,255,0.032)';
  for (let x = 0; x < W; x += 6) {
    ctx.fillRect(x, 0, 2, H);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 1.5);
  }
  bCtx.fillStyle = '#969696';
  for (let y = 0; y < 256; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < 512; x += 4) {
      bCtx.fillRect(x, y, 2, 2);
    }
  }

  // Kit patterns wrapping accurately front (0..512) & back (512..1024)
  if (!isIcon && !isGK) {
    if (club.kit.pattern === 'stripes') {
      ctx.fillStyle = secondary;
      for (const sx of [100, 224, 348, 612, 736, 860]) {
        ctx.fillRect(sx, 0, 48, H);
      }
    } else if (club.kit.pattern === 'halves') {
      ctx.fillStyle = secondary;
      ctx.fillRect(256, 0, 256, H);
      ctx.fillRect(512, 0, 256, H);
    } else if (club.kit.pattern === 'sash') {
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(40, 480);
      ctx.lineTo(390, 0);
      ctx.lineTo(485, 0);
      ctx.lineTo(135, 480);
      ctx.closePath();
      ctx.fill();
    } else if (club.kit.pattern === 'hoops') {
      ctx.fillStyle = secondary;
      for (const sy of [110, 225, 340, 435]) {
        ctx.fillRect(0, sy, W, 42);
      }
    }
  } else if (isIcon) {
    ctx.fillStyle = 'rgba(201,162,39,0.22)';
    ctx.fillRect(0, 148, W, 24);
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 172, W, 8);
    ctx.fillRect(0, 472, W, 14);
  }

  // Side ventilated athletic mesh panels (u=0/1 & u=0.5)
  ctx.fillStyle = adjustColor(trim, -15, 0.45);
  ctx.fillRect(0, 80, 22, 432);
  ctx.fillRect(W - 22, 80, 22, 432);
  ctx.fillRect(490, 80, 44, 432);
  bCtx.fillStyle = '#555555';
  bCtx.fillRect(0, 40, 10, 216);
  bCtx.fillRect(502, 40, 10, 216);
  bCtx.fillRect(246, 40, 20, 216);

  // Subtle anatomical chest, rib & abs cloth drape folds
  const chestShade = ctx.createRadialGradient(200, 170, 12, 200, 170, 120);
  chestShade.addColorStop(0, 'rgba(255,255,255,0.09)');
  chestShade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chestShade;
  ctx.fillRect(80, 60, 200, 200);

  const chestShade2 = ctx.createRadialGradient(312, 170, 12, 312, 170, 120);
  chestShade2.addColorStop(0, 'rgba(255,255,255,0.09)');
  chestShade2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chestShade2;
  ctx.fillRect(230, 60, 200, 200);

  // Lower waist fold shadows
  const waistGrad = ctx.createLinearGradient(0, 320, 0, H);
  waistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  waistGrad.addColorStop(0.55, 'rgba(0,0,0,0.09)');
  waistGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = waistGrad;
  ctx.fillRect(0, 320, W, H - 320);

  // Subtle top shoulder & hem stitching trim
  ctx.fillStyle = trim;
  ctx.fillRect(0, 0, W, 24);
  ctx.fillRect(0, H - 20, W, 20);

  // ---- FRONT (centered at x = 256) ----
  // V-neck collar cutout shading
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(204, 0);
  ctx.lineTo(256, 68);
  ctx.lineTo(308, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = adjustColor(card.skin, -18, 1);
  ctx.beginPath();
  ctx.moveTo(216, 0);
  ctx.lineTo(256, 52);
  ctx.lineTo(296, 0);
  ctx.closePath();
  ctx.fill();

  // Embroidered Club Crest (player's left chest -> viewer right x=322)
  ctx.save();
  ctx.translate(324, 134);
  ctx.fillStyle = isIcon ? '#1B160C' : secondary;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(24, -17);
  ctx.lineTo(19, 15);
  ctx.lineTo(0, 30);
  ctx.lineTo(-19, 15);
  ctx.lineTo(-24, -17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.shortName.slice(0, 3), 0, 2);
  ctx.restore();

  // Front small athletic jersey number (x=192)
  ctx.fillStyle = textCol;
  ctx.font = '800 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.number), 192, 136);

  // Subtle metallic manufacturer mark above right chest
  ctx.fillStyle = textCol;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.moveTo(176, 98);
  ctx.lineTo(206, 90);
  ctx.lineTo(198, 102);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Front sponsor wordmark
  ctx.fillStyle = textCol;
  ctx.globalAlpha = 0.9;
  ctx.font = 'italic 800 44px sans-serif';
  ctx.fillText(isIcon ? 'LEGEND' : 'FC 27', 256, 250);
  ctx.fillStyle = trim;
  ctx.fillRect(178, 280, 156, 4.5);
  ctx.globalAlpha = 1;

  // ---- BACK (centered at x = 768) ----
  const backName = card.shortName.toUpperCase().slice(0, 12);
  ctx.fillStyle = textCol;
  ctx.font = '800 42px sans-serif';
  ctx.fillText(backName, 768, 114);

  // Big crisp broadcast back number
  ctx.font = '800 206px sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 7;
  ctx.strokeText(String(card.number), 768, 286);
  ctx.fillText(String(card.number), 768, 286);

  // Small league/club badge near back collar
  ctx.fillStyle = trim;
  ctx.fillRect(746, 46, 44, 14);
  ctx.fillStyle = primary;
  ctx.font = '800 9px sans-serif';
  ctx.fillText(club.shortName.slice(0, 3), 768, 53);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  return { map, bumpMap };
}

/**
 * High-resolution procedural realistic human face texture (1024×1024)
 * Mapped onto SphereGeometry rotated Y = -PI/2 so center (x=512) faces +Z.
 */
function createRealisticFaceTextures(
  card: UTCard,
  appearance: PlayerAppearance,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Scale drawing coordinates cleanly from 512 space to 1024 space
  ctx.save();
  ctx.scale(2, 2);

  // Warm base skin
  ctx.fillStyle = card.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle subsurface forehead, cheekbones & nose tip warmth
  const foreLight = ctx.createRadialGradient(256, 174, 14, 256, 174, 98);
  foreLight.addColorStop(0, adjustColor(card.skin, 26, 0.36));
  foreLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = foreLight;
  ctx.fillRect(140, 80, 232, 168);

  const chinLight = ctx.createRadialGradient(256, 336, 6, 256, 336, 44);
  chinLight.addColorStop(0, adjustColor(card.skin, 18, 0.25));
  chinLight.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = chinLight;
  ctx.fillRect(200, 290, 112, 92);

  // Warm subsurface cheek & nose blush
  for (const cx of [208, 304]) {
    const blush = ctx.createRadialGradient(cx, 262, 6, cx, 262, 42);
    blush.addColorStop(0, 'rgba(196, 86, 76, 0.24)');
    blush.addColorStop(1, 'rgba(196, 86, 76, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(cx - 46, 218, 92, 92);
  }
  const noseFlush = ctx.createRadialGradient(256, 274, 4, 256, 274, 24);
  noseFlush.addColorStop(0, 'rgba(198, 92, 82, 0.22)');
  noseFlush.addColorStop(1, 'rgba(198, 92, 82, 0)');
  ctx.fillStyle = noseFlush;
  ctx.fillRect(228, 248, 56, 56);

  // Organic skin pores & natural tonal grain (both albedo & bump)
  for (let i = 0; i < 1800; i++) {
    const px = 148 + ((i * 97 + (i % 7) * 13) % 216);
    const py = 136 + ((i * 53 + (i % 5) * 11) % 232);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.026)' : 'rgba(255,255,255,0.022)';
    ctx.fillRect(px, py, 1.5, 1.5);
    bCtx.fillStyle = i % 2 === 0 ? '#747474' : '#8C8C8C';
    bCtx.fillRect(px, py, 2, 2);
  }

  // Hollowed temple & cheek modeling for athletic facial structure
  for (const side of [-1, 1]) {
    const cheekShade = ctx.createRadialGradient(256 + side * 62, 286, 8, 256 + side * 62, 286, 38);
    cheekShade.addColorStop(0, adjustColor(card.skin, -36, 0.24));
    cheekShade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cheekShade;
    ctx.fillRect(210 + side * 62, 240, 92, 92);

    // Subtle nasolabial fold
    ctx.strokeStyle = adjustColor(card.skin, -42, 0.26);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256 + side * 14, 274);
    ctx.quadraticCurveTo(256 + side * 28, 292, 256 + side * 30, 314);
    ctx.stroke();
  }

  // Ambient occlusion along jawline & under chin
  const jawShade = ctx.createLinearGradient(0, 318, 0, 446);
  jawShade.addColorStop(0, 'rgba(0,0,0,0)');
  jawShade.addColorStop(0.55, adjustColor(card.skin, -40, 0.36));
  jawShade.addColorStop(1, adjustColor(card.skin, -56, 0.56));
  ctx.fillStyle = jawShade;
  ctx.fillRect(0, 318, 512, 134);

  // Sculpted eye socket depth + brow ridge shadow
  for (const ex of [222, 290]) {
    const sock = ctx.createRadialGradient(ex, 224, 5, ex, 224, 30);
    sock.addColorStop(0, adjustColor(card.skin, -46, 0.48));
    sock.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sock;
    ctx.fillRect(ex - 34, 190, 68, 68);
  }

  // Nose bridge highlight & soft side shadows
  const noseLight = ctx.createLinearGradient(243, 218, 269, 218);
  noseLight.addColorStop(0, adjustColor(card.skin, -40, 0.24));
  noseLight.addColorStop(0.5, 'rgba(255,246,238,0.28)');
  noseLight.addColorStop(1, adjustColor(card.skin, -40, 0.24));
  ctx.fillStyle = noseLight;
  ctx.fillRect(243, 218, 26, 56);

  // Nostrils & under-tip AO shadow
  ctx.fillStyle = adjustColor(card.skin, -72, 0.62);
  ctx.beginPath();
  ctx.ellipse(246, 280, 4.6, 2.8, 0.28, 0, Math.PI * 2);
  ctx.ellipse(266, 280, 4.6, 2.8, -0.28, 0, Math.PI * 2);
  ctx.fill();

  // Realistic Lips (philtrum, vermilion curve, inner parting shadow, soft sheen)
  ctx.fillStyle = adjustColor(card.skin, -32, 0.32);
  ctx.beginPath();
  ctx.ellipse(256, 292, 4.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper lip
  ctx.fillStyle = adjustColor('#96514C', -18, 0.62);
  ctx.beginPath();
  ctx.moveTo(232, 309);
  ctx.quadraticCurveTo(246, 299, 256, 303);
  ctx.quadraticCurveTo(266, 299, 280, 309);
  ctx.quadraticCurveTo(256, 312, 232, 309);
  ctx.fill();

  // Mouth parting crease
  ctx.strokeStyle = adjustColor(card.skin, -86, 0.72);
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(233, 309);
  ctx.quadraticCurveTo(256, 312.5, 279, 309);
  ctx.stroke();

  // Lower lip
  ctx.fillStyle = 'rgba(178, 96, 90, 0.68)';
  ctx.beginPath();
  ctx.moveTo(235, 310);
  ctx.quadraticCurveTo(256, 326, 277, 310);
  ctx.quadraticCurveTo(256, 313, 235, 310);
  ctx.fill();

  // Lower lip moisture highlight
  ctx.fillStyle = 'rgba(255,232,226,0.34)';
  ctx.beginPath();
  ctx.ellipse(256, 315, 10, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Realistic Facial Hair (matched to player appearance)
  if (appearance.beardStyle !== 'none') {
    ctx.save();
    const hairAlpha =
      appearance.beardStyle === 'full' ? 0.74 : appearance.beardStyle === 'goatee' ? 0.62 : 0.34;
    ctx.fillStyle = adjustColor(appearance.hairColor, 0, hairAlpha);

    if (appearance.beardStyle === 'full' || appearance.beardStyle === 'stubble') {
      ctx.beginPath();
      ctx.moveTo(190, 248);
      ctx.quadraticCurveTo(196, 340, 256, 362);
      ctx.quadraticCurveTo(316, 340, 322, 248);
      ctx.lineTo(308, 258);
      ctx.quadraticCurveTo(304, 318, 256, 330);
      ctx.quadraticCurveTo(208, 318, 204, 258);
      ctx.closePath();
      ctx.fill();
    } else if (appearance.beardStyle === 'goatee') {
      ctx.beginPath();
      ctx.moveTo(230, 316);
      ctx.quadraticCurveTo(256, 358, 282, 316);
      ctx.lineTo(274, 316);
      ctx.quadraticCurveTo(256, 334, 238, 316);
      ctx.closePath();
      ctx.fill();
    }

    // Mustache
    ctx.beginPath();
    ctx.moveTo(230, 300);
    ctx.quadraticCurveTo(256, 289, 282, 300);
    ctx.lineTo(279, 306);
    ctx.quadraticCurveTo(256, 298, 233, 306);
    ctx.closePath();
    ctx.fill();

    // Directional fine beard hairs
    const hairCount = appearance.beardStyle === 'full' ? 950 : appearance.beardStyle === 'goatee' ? 420 : 620;
    for (let i = 0; i < hairCount; i++) {
      const bx = 196 + ((i * 37) % 120);
      const by = 278 + ((i * 29) % 78);
      if (appearance.beardStyle === 'goatee' && Math.abs(bx - 256) > 26) continue;
      if (Math.abs(bx - 256) < 26 && by < 322 && by > 304) continue;
      ctx.strokeStyle = i % 5 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(10,8,7,0.32)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + (bx < 256 ? 0.6 : -0.6), by + 3.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hyper-Detailed Almond Eyes (tear duct, veined sclera, striated iris, limbal ring, double glint, lashes)
  for (const side of [-1, 1]) {
    const ex = 256 + side * 34;
    const ey = 226;

    // Tear duct inner corner warmth
    ctx.fillStyle = 'rgba(178, 88, 82, 0.58)';
    ctx.beginPath();
    ctx.arc(ex - side * 13.5, ey + 1.4, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Slightly warm realistic sclera
    ctx.fillStyle = '#ECE7E2';
    ctx.beginPath();
    ctx.moveTo(ex - 14.5, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 10.5, ex + 14.5, ey + 1);
    ctx.quadraticCurveTo(ex, ey + 9.2, ex - 14.5, ey + 1);
    ctx.fill();

    // Upper lid cast shadow across eyeball
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 2.6, 13.5, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark limbal ring
    ctx.fillStyle = '#140E0A';
    ctx.beginPath();
    ctx.arc(ex, ey, 6.7, 0, Math.PI * 2);
    ctx.fill();

    // Colored iris with radial striations
    ctx.fillStyle = appearance.irisColor;
    ctx.beginPath();
    ctx.arc(ex, ey, 5.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = adjustColor(appearance.irisColor, 38, 0.45);
    ctx.lineWidth = 0.7;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 2.5, ey + Math.sin(a) * 2.5);
      ctx.lineTo(ex + Math.cos(a) * 5.2, ey + Math.sin(a) * 5.2);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.fillStyle = '#070505';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.75, 0, Math.PI * 2);
    ctx.fill();

    // Double studio catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 1.9, ey - 2.1, 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(ex + 2.1, ey + 1.8, 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line & subtle corner lashes
    ctx.strokeStyle = '#140E0A';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(ex - 15, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 10.5, ex + 15, ey + 1);
    ctx.stroke();

    // Upper eyelid crease
    ctx.strokeStyle = adjustColor(card.skin, -54, 0.42);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey - 8);
    ctx.quadraticCurveTo(ex, ey - 14.5, ex + 13, ey - 7.5);
    ctx.stroke();

    // Lower lid rim
    ctx.strokeStyle = adjustColor(card.skin, -48, 0.42);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(ex - 11.5, ey + 4.5);
    ctx.quadraticCurveTo(ex, ey + 9.4, ex + 11.5, ey + 4.5);
    ctx.stroke();

    // Realistic brushed multi-stroke eyebrow
    ctx.strokeStyle = adjustColor(appearance.hairColor, 0, 0.82);
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 17 * side, ey - 15);
    ctx.quadraticCurveTo(ex, ey - 22, ex + 17 * side, ey - 13.5);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 1.05;
    for (let j = -15; j <= 15; j += 2.6) {
      ctx.beginPath();
      ctx.moveTo(ex + j, ey - 19.5 + Math.abs(j) * 0.25);
      ctx.lineTo(ex + j + side * 2.2, ey - 14.2 + Math.abs(j) * 0.18);
      ctx.stroke();
    }
  }

  // Painted hairline & tapered athletic skin fade wrapping smoothly onto temples/back
  ctx.fillStyle = appearance.hairColor;
  ctx.fillRect(0, 0, 512, 148);

  const fadeGradLeft = ctx.createLinearGradient(0, 235, 195, 235);
  fadeGradLeft.addColorStop(0, appearance.hairColor);
  fadeGradLeft.addColorStop(0.75, adjustColor(appearance.hairColor, 0, 0.82));
  fadeGradLeft.addColorStop(1, adjustColor(appearance.hairColor, 0, 0));
  ctx.fillStyle = fadeGradLeft;
  ctx.fillRect(0, 144, 195, 146);

  const fadeGradRight = ctx.createLinearGradient(512, 235, 317, 235);
  fadeGradRight.addColorStop(0, appearance.hairColor);
  fadeGradRight.addColorStop(0.75, adjustColor(appearance.hairColor, 0, 0.82));
  fadeGradRight.addColorStop(1, adjustColor(appearance.hairColor, 0, 0));
  ctx.fillStyle = fadeGradRight;
  ctx.fillRect(317, 144, 195, 146);

  // Soft tapered forehead hairline
  const foreFade = ctx.createLinearGradient(0, 138, 0, 162);
  foreFade.addColorStop(0, appearance.hairColor);
  foreFade.addColorStop(1, adjustColor(appearance.hairColor, 0, 0));
  ctx.fillStyle = foreFade;
  ctx.fillRect(176, 138, 160, 26);

  ctx.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  return { map, bumpMap };
}

function createRibbedSockTexture(
  primary: string,
  stripe: string,
  maxAnisotropy: number
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 128;
  bCanvas.height = 128;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal ribbed knit compression lines
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 256, 2);
  }
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 128, 128);
  bCtx.fillStyle = '#A0A0A0';
  for (let y = 0; y < 128; y += 4) {
    bCtx.fillRect(0, y, 128, 2);
  }

  // Folded top cuff & stripes
  ctx.fillStyle = stripe;
  ctx.fillRect(0, 18, 256, 16);
  ctx.fillRect(0, 44, 256, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, 256, 14);
  // Subtle ankle/heel shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 214, 256, 42);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  return { map, bumpMap };
}

function createBallTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 256;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#F3F5F7';
  ctx.fillRect(0, 0, 512, 256);
  bCtx.fillStyle = '#A8A8A8';
  bCtx.fillRect(0, 0, 512, 256);

  const panels = [
    [64, 64],
    [192, 54],
    [320, 68],
    [448, 56],
    [128, 184],
    [256, 196],
    [384, 182],
  ];
  for (const [px, py] of panels) {
    ctx.fillStyle = '#11161D';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const vx = px + Math.cos(a) * 26;
      const vy = py + Math.sin(a) * 26;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();

    // Seam indentations in bump
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.arc(px, py, 27, 0, Math.PI * 2);
    bCtx.stroke();
  }
  ctx.strokeStyle = '#C8FF00';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.bezierCurveTo(128, 92, 384, 164, 512, 128);
  ctx.stroke();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = maxAnisotropy;
  return { map, bumpMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 118);
  grad.addColorStop(0, 'rgba(0,0,0,0.74)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createTurfDiscTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;
  // Mowed stadium pitch stripes
  const stripeW = 48;
  for (let x = 0; x < S; x += stripeW) {
    ctx.fillStyle = (Math.floor(x / stripeW) % 2 === 0) ? '#1B5E2E' : '#164F26';
    ctx.fillRect(x, 0, stripeW, S);
  }
  // Fine organic turf blades grain
  for (let i = 0; i < 4200; i++) {
    const gx = (i * 97) % S;
    const gy = (i * 53) % S;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(gx, gy, 2, 3);
  }
  // Center pitch circle line
  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface PlayerRig {
  root: THREE.Group;
  hips: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  ball: THREE.Mesh;
}

function buildRealisticCleat(
  bootMat: THREE.Material,
  soleMat: THREE.Material,
  accentMat: THREE.Material,
  track: <T extends { dispose: () => void }>(obj: T) => T
): THREE.Group {
  const cleat = new THREE.Group();

  // Smooth ergonomic football boot side profile extruded with bevels
  const shape = new THREE.Shape();
  shape.moveTo(-0.088, 0.012);
  shape.quadraticCurveTo(-0.098, 0.056, -0.072, 0.078); // heel counter
  shape.lineTo(-0.032, 0.082); // ankle collar
  shape.quadraticCurveTo(0.01, 0.068, 0.072, 0.044); // instep laces slope
  shape.quadraticCurveTo(0.145, 0.032, 0.145, 0.012); // tapered toe box
  shape.lineTo(0.135, 0.0);
  shape.lineTo(-0.08, 0.0);
  shape.closePath();

  const upperGeo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.074,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.011,
      bevelSegments: 4,
    })
  );
  upperGeo.rotateY(-Math.PI / 2);
  upperGeo.translate(0.037, 0.012, 0.035);
  const upper = new THREE.Mesh(upperGeo, bootMat);
  upper.castShadow = true;
  upper.receiveShadow = true;
  cleat.add(upper);

  // Soleplate
  const plateGeo = track(new THREE.BoxGeometry(0.092, 0.012, 0.235));
  const plate = new THREE.Mesh(plateGeo, soleMat);
  plate.position.set(0, 0.014, 0.052);
  cleat.add(plate);

  // Sleek side speed stripe
  const stripeGeo = track(new THREE.BoxGeometry(0.102, 0.012, 0.125));
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.position.set(0, 0.036, 0.048);
  stripe.rotation.x = 0.08;
  cleat.add(stripe);

  // Conical traction studs flush with y = 0.0
  const studGeo = track(new THREE.CylinderGeometry(0.008, 0.005, 0.014, 8));
  const studCoords: Array<[number, number]> = [
    [-0.028, -0.045],
    [0.028, -0.045],
    [-0.032, 0.08],
    [0.032, 0.08],
    [-0.026, 0.135],
    [0.026, 0.135],
  ];
  for (const [sx, sz] of studCoords) {
    const stud = new THREE.Mesh(studGeo, soleMat);
    stud.position.set(sx, 0.007, sz);
    cleat.add(stud);
  }

  return cleat;
}

function buildPlayerRig(
  card: UTCard,
  club: Club,
  accentColor: string,
  maxAnisotropy: number,
  disposeList: Array<{ dispose: () => void }>
): PlayerRig {
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposeList.push(obj);
    return obj;
  };

  const appearance = getCardAppearance(card);
  const isIcon = card.rarity === 'icone';
  const isGK = card.position === 'GOL';
  const isCaptain = card.ovr >= 85 || isIcon || card.rarity === 'toty';
  const hasWristTape = appearance.wristTape;

  const shortsHex = isIcon ? '#1B160C' : club.kit.shorts;
  const socksHex = isIcon ? '#EFECE1' : club.kit.socks;
  const sockStripeHex = isIcon ? '#C9A227' : isGK ? '#0F172A' : club.kit.secondary;
  const sleeveHex = isIcon ? '#F3EEE0' : isGK ? club.kit.gk : club.kit.primary;
  const trimHex = isIcon ? '#C9A227' : club.kit.trim;

  // Lifelike PBR materials
  const trackPair = (pair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }) => {
    disposeList.push(pair.map, pair.bumpMap);
    return pair;
  };
  const jerseyTex = trackPair(createFullJerseyTextures(card, club, isIcon, maxAnisotropy));
  const jerseyMat = track(
    new THREE.MeshPhysicalMaterial({
      map: jerseyTex.map,
      bumpMap: jerseyTex.bumpMap,
      bumpScale: 0.014,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.45,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#FFFFFF'),
    })
  );

  const sleeveMat = track(
    new THREE.MeshPhysicalMaterial({
      color: sleeveHex,
      bumpMap: jerseyTex.bumpMap,
      bumpScale: 0.011,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.42,
      sheenRoughness: 0.72,
    })
  );

  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: card.skin,
      roughness: 0.47,
      metalness: 0.02,
      sheen: 0.28,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(adjustColor(card.skin, 34, 1)),
    })
  );

  const faceTex = trackPair(createRealisticFaceTextures(card, appearance, maxAnisotropy));
  const faceMat = track(
    new THREE.MeshPhysicalMaterial({
      map: faceTex.map,
      bumpMap: faceTex.bumpMap,
      bumpScale: 0.009,
      roughness: 0.44,
      metalness: 0.02,
      sheen: 0.26,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(adjustColor(card.skin, 28, 1)),
    })
  );

  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.hairColor,
      roughness: 0.56,
      metalness: 0.08,
      sheen: 0.35,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color('#FFFFFF'),
    })
  );

  const shortsMat = track(
    new THREE.MeshPhysicalMaterial({
      color: shortsHex,
      bumpMap: jerseyTex.bumpMap,
      bumpScale: 0.01,
      roughness: 0.84,
      metalness: 0.02,
      sheen: 0.32,
      sheenRoughness: 0.74,
    })
  );

  const sockTex = trackPair(createRibbedSockTexture(socksHex, sockStripeHex, maxAnisotropy));
  const sockMat = track(
    new THREE.MeshStandardMaterial({
      map: sockTex.map,
      bumpMap: sockTex.bumpMap,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const bootMat = track(
    new THREE.MeshPhysicalMaterial({
      color: appearance.bootPrimary,
      roughness: 0.22,
      metalness: 0.26,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    })
  );
  const soleMat = track(
    new THREE.MeshStandardMaterial({
      color: '#202632',
      roughness: 0.18,
      metalness: 0.9,
    })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: appearance.bootAccent || accentColor,
      roughness: 0.22,
      metalness: 0.78,
      emissive: appearance.bootAccent || accentColor,
      emissiveIntensity: 0.18,
    })
  );
  const trimMat = track(
    new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.45, metalness: 0.35 })
  );
  const tapeMat = track(
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.9, metalness: 0.0 })
  );
  const gloveMat = track(
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.48, metalness: 0.04 })
  );
  const earInnerMat = track(
    new THREE.MeshStandardMaterial({ color: adjustColor(card.skin, -45, 1), roughness: 0.7 })
  );

  const root = new THREE.Group();
  root.scale.set(appearance.buildScaleX, appearance.heightScale, 1);
  const hips = new THREE.Group();
  hips.position.y = 0.9;
  root.add(hips);

  // Sculpted pelvis / athletic glutes-hips
  const pelvisGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.09),
        new THREE.Vector2(0.145, -0.085),
        new THREE.Vector2(0.175, -0.02),
        new THREE.Vector2(0.172, 0.075),
        new THREE.Vector2(0.164, 0.11),
        new THREE.Vector2(0.0, 0.11),
      ],
      28,
      -Math.PI / 2,
      Math.PI * 2
    )
  );
  pelvisGeo.scale(1.08, 1, 0.76);
  const pelvis = new THREE.Mesh(pelvisGeo, shortsMat);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  hips.add(pelvis);

  // Torso group with sculpted athletic V-taper + seamless 360° jersey UV
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.085;
  hips.add(torsoGroup);

  const torsoGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.168, 0.0),
        new THREE.Vector2(0.172, 0.08),
        new THREE.Vector2(0.166, 0.18), // narrow athletic waist
        new THREE.Vector2(0.188, 0.28), // ribcage flare
        new THREE.Vector2(0.222, 0.39), // broad pectoral / lat taper
        new THREE.Vector2(0.228, 0.455), // shoulder line
        new THREE.Vector2(0.195, 0.505), // trapezius slope
        new THREE.Vector2(0.105, 0.535), // collar opening
        new THREE.Vector2(0.0, 0.535),
      ],
      36,
      -Math.PI / 2,
      Math.PI * 2
    )
  );
  torsoGeo.scale(1.08, 1.0, 0.7);
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, jerseyMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Collar rim ring
  const collarGeo = track(new THREE.TorusGeometry(0.1, 0.015, 10, 28));
  const collar = new THREE.Mesh(collarGeo, trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.525, 0.01);
  collar.scale.set(1.04, 0.88, 1);
  torsoGroup.add(collar);

  // Sculpted muscular neck
  const neckGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.072, 0.0),
        new THREE.Vector2(0.062, 0.055),
        new THREE.Vector2(0.066, 0.115),
      ],
      20
    )
  );
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.515, 0.006);
  neck.castShadow = true;
  torsoGroup.add(neck);

  // Sculpted athletic head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.715, 0.014);
  torsoGroup.add(headGroup);

  const headGeo = track(new THREE.SphereGeometry(0.128, 44, 34));
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    let y = hPos.getY(i);
    let z = hPos.getZ(i);
    // Natural elongated cranium & athletic facial sculpting
    y *= 1.15;
    z *= 1.05;
    if (z > 0.04) {
      // Brow ridge prominence
      if (y > 0.025 && y < 0.068 && Math.abs(x) < 0.078) {
        z += 0.008 * Math.cos((x / 0.078) * Math.PI * 0.5);
      }
      // Subtle eye socket recess
      if (y > -0.006 && y < 0.036 && Math.abs(x) > 0.02 && Math.abs(x) < 0.072) {
        z -= 0.0065;
      }
      // Zygomatic cheekbone flare
      if (y > -0.042 && y < 0.004 && Math.abs(x) > 0.046) {
        x += Math.sign(x) * 0.006;
        z += 0.004;
      }
    }
    if (y < 0) {
      const t = Math.min(1, Math.abs(y) / 0.148);
      // Taper lower face into defined square athletic jawline
      x *= 1 - t * 0.25;
      if (z > 0) z *= 1 + t * 0.065;
      // Subtle cheek hollow under cheekbones
      if (z > 0.02 && y < -0.035 && y > -0.092 && Math.abs(x) > 0.05) {
        x -= Math.sign(x) * 0.004;
      }
    } else {
      x *= 0.94;
    }
    hPos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.rotation.y = -Math.PI / 2; // Align UV center (u=0.5) to +Z
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Multi-part sculpted 3D Nose (bridge + rounded tip + nostril wings)
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, -0.008, 0.126);
  const bridgeGeo = track(new THREE.CapsuleGeometry(0.011, 0.032, 6, 12));
  const bridge = new THREE.Mesh(bridgeGeo, skinMat);
  bridge.position.set(0, 0.008, 0.006);
  bridge.rotation.x = -0.24;
  noseGroup.add(bridge);

  const tipGeo = track(new THREE.SphereGeometry(0.0145, 14, 12));
  tipGeo.scale(1.12, 0.85, 0.95);
  const tip = new THREE.Mesh(tipGeo, skinMat);
  tip.position.set(0, -0.011, 0.015);
  noseGroup.add(tip);

  const nostrilGeo = track(new THREE.SphereGeometry(0.0085, 10, 8));
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(nostrilGeo, skinMat);
    wing.position.set(side * 0.012, -0.014, 0.006);
    noseGroup.add(wing);
  }
  headGroup.add(noseGroup);

  // Sculpted double-shell Ears with inner cavity shadow
  const earGeo = track(new THREE.SphereGeometry(0.025, 14, 12));
  earGeo.scale(0.42, 1.18, 0.72);
  const earCavGeo = track(new THREE.SphereGeometry(0.015, 10, 8));
  earCavGeo.scale(0.28, 0.92, 0.54);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.12, 0.002, -0.006);
    ear.rotation.z = side * -0.14;
    ear.rotation.y = side * 0.2;
    headGroup.add(ear);

    const inner = new THREE.Mesh(earCavGeo, earInnerMat);
    inner.position.set(side * 0.124, 0.001, -0.001);
    headGroup.add(inner);
  }

  // Glossy cornea specular lens domes for alive realistic eyes
  const corneaGeo = track(new THREE.SphereGeometry(0.0165, 12, 10));
  const corneaMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.24,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  for (const side of [-1, 1]) {
    const c = new THREE.Mesh(corneaGeo, corneaMat);
    c.position.set(side * 0.045, 0.018, 0.118);
    headGroup.add(c);
  }

  // Optional athletic headband (Haaland / Ronaldinho)
  if (appearance.hasHeadband) {
    const bandGeo = track(new THREE.TorusGeometry(0.124, 0.009, 10, 36));
    const band = new THREE.Mesh(bandGeo, trimMat);
    band.rotation.x = Math.PI / 2 - 0.18;
    band.position.set(0, 0.078, 0.005);
    band.scale.set(0.95, 1.04, 1);
    headGroup.add(band);
  }

  // 6 Lifelike 3D Hairstyles matched to real players
  if (appearance.hairStyle === 'crop') {
    const strandGeo = track(new THREE.CapsuleGeometry(0.024, 0.055, 6, 10));
    for (let i = 0; i < 16; i++) {
      const col = (i % 4) - 1.5;
      const row = Math.floor(i / 4) - 1.5;
      const s = new THREE.Mesh(strandGeo, hairMat);
      s.position.set(col * 0.036, 0.132 + (row < 0 ? 0.01 : 0.0), row * 0.04 + 0.014);
      s.rotation.x = 0.85 - row * 0.22;
      s.rotation.z = col * 0.14;
      s.castShadow = true;
      headGroup.add(s);
    }
  } else if (appearance.hairStyle === 'slick') {
    const waveGeo = track(new THREE.CapsuleGeometry(0.028, 0.11, 6, 10));
    for (let i = -2; i <= 2; i++) {
      const w = new THREE.Mesh(waveGeo, hairMat);
      w.position.set(i * 0.032, 0.122 - Math.abs(i) * 0.012, -0.005);
      w.rotation.x = Math.PI * 0.44;
      w.rotation.z = i * 0.1;
      w.castShadow = true;
      headGroup.add(w);
    }
  } else if (appearance.hairStyle === 'braids') {
    const braidGeo = track(new THREE.CapsuleGeometry(0.014, 0.125, 6, 8));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const braid = new THREE.Mesh(braidGeo, hairMat);
      braid.position.set(Math.cos(a) * 0.098, 0.105, Math.sin(a) * 0.1 - 0.015);
      braid.rotation.x = Math.sin(a) * 0.48 + 0.28;
      braid.rotation.z = -Math.cos(a) * 0.44;
      braid.castShadow = true;
      headGroup.add(braid);
    }
  } else if (appearance.hairStyle === 'curls') {
    const curlGeo = track(new THREE.SphereGeometry(0.036, 10, 8));
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39996; // golden angle dense natural distribution
      const r = Math.sqrt(i / 22) * 0.102;
      const curl = new THREE.Mesh(curlGeo, hairMat);
      curl.position.set(
        Math.cos(a) * r,
        0.15 - r * r * 3.8,
        Math.sin(a) * r * 1.06 - 0.008
      );
      curl.scale.setScalar(0.85 + (i % 3) * 0.14);
      curl.castShadow = true;
      headGroup.add(curl);
    }
  } else if (appearance.hairStyle === 'flow') {
    const flowGeo = track(new THREE.CapsuleGeometry(0.022, 0.18, 6, 10));
    for (let i = 0; i < 14; i++) {
      const angle = ((i / 13) - 0.5) * Math.PI * 1.25;
      const lock = new THREE.Mesh(flowGeo, hairMat);
      lock.position.set(Math.sin(angle) * 0.11, 0.025, -Math.cos(angle) * 0.112 - 0.01);
      lock.rotation.x = 0.28;
      lock.rotation.z = Math.sin(angle) * 0.22;
      lock.castShadow = true;
      headGroup.add(lock);
    }
    const crownGeo = track(new THREE.SphereGeometry(0.115, 20, 14));
    crownGeo.scale(0.95, 0.52, 1.05);
    const crown = new THREE.Mesh(crownGeo, hairMat);
    crown.position.set(0, 0.115, -0.01);
    headGroup.add(crown);
  } else {
    // Classic tight buzz / athletic fade
    const capGeo = track(new THREE.SphereGeometry(0.129, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.48));
    capGeo.scale(0.95, 1.14, 1.04);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.012, -0.008);
    headGroup.add(cap);
  }

  // ---- MUSCULAR ARMS (LatheGeometry) ----
  const upperArmGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.044, -0.26), // elbow
        new THREE.Vector2(0.052, -0.17), // bicep peak
        new THREE.Vector2(0.058, -0.09), // upper arm
        new THREE.Vector2(0.068, -0.015), // deltoid
        new THREE.Vector2(0.048, 0.025),
      ],
      18
    )
  );
  const sleeveGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.06, -0.145),
        new THREE.Vector2(0.068, -0.08),
        new THREE.Vector2(0.076, -0.01),
        new THREE.Vector2(0.055, 0.03),
      ],
      20
    )
  );
  const forearmGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.032, -0.24), // wrist
        new THREE.Vector2(0.042, -0.12),
        new THREE.Vector2(0.048, -0.04), // forearm swell
        new THREE.Vector2(0.042, 0.01), // elbow joint
      ],
      16
    )
  );
  const palmGeo = track(new THREE.SphereGeometry(isGK ? 0.048 : 0.036, 12, 10));
  palmGeo.scale(0.75, 1.25, 0.65);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.275, 0.455, 0.004);

    // Rounded deltoid cap
    const shoulderCap = new THREE.Mesh(sleeveGeo, sleeveMat);
    shoulderCap.castShadow = true;
    shoulder.add(shoulderCap);

    // Stitched sleeve cuff trim
    const cuffGeo = track(new THREE.TorusGeometry(0.06, 0.008, 8, 20));
    const cuff = new THREE.Mesh(cuffGeo, trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.145;
    shoulder.add(cuff);

    const upperArmMat = appearance.longSleeve ? sleeveMat : skinMat;
    const upperArm = new THREE.Mesh(upperArmGeo, upperArmMat);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    // Captain's armband on left arm (side === 1) for stars
    if (isCaptain && side === 1) {
      const bandGeo = track(new THREE.CylinderGeometry(0.056, 0.053, 0.044, 18));
      const band = new THREE.Mesh(bandGeo, accentMat);
      band.position.y = -0.175;
      shoulder.add(band);
    }

    const elbow = new THREE.Group();
    elbow.position.y = -0.255;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, appearance.longSleeve ? sleeveMat : skinMat);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (hasWristTape && side === -1 && !isGK) {
      const tapeGeo = track(new THREE.CylinderGeometry(0.036, 0.035, 0.048, 14));
      const tape = new THREE.Mesh(tapeGeo, tapeMat);
      tape.position.y = -0.21;
      elbow.add(tape);
    }

    // Articulated athletic hand (palm + thumb + curved 4-finger cluster)
    const handGroup = new THREE.Group();
    handGroup.position.y = -0.268;
    const hMat = isGK ? gloveMat : skinMat;
    const palm = new THREE.Mesh(palmGeo, hMat);
    palm.castShadow = true;
    handGroup.add(palm);

    const thumbGeo = track(new THREE.CapsuleGeometry(isGK ? 0.011 : 0.008, 0.028, 4, 8));
    const thumb = new THREE.Mesh(thumbGeo, hMat);
    thumb.position.set(side * -0.024, -0.006, 0.014);
    thumb.rotation.z = side * 0.65;
    thumb.rotation.x = 0.25;
    handGroup.add(thumb);

    const fingerGeo = track(new THREE.CapsuleGeometry(isGK ? 0.009 : 0.0065, 0.03, 4, 6));
    for (let f = 0; f < 4; f++) {
      const fg = new THREE.Mesh(fingerGeo, hMat);
      fg.position.set((f - 1.5) * 0.01, -0.036, 0.008);
      fg.rotation.x = 0.35;
      handGroup.add(fg);
    }
    elbow.add(handGroup);

    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // ---- MUSCULAR LEGS (LatheGeometry) ----
  const shortLegGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.095, -0.25),
        new THREE.Vector2(0.105, -0.14),
        new THREE.Vector2(0.114, -0.02),
        new THREE.Vector2(0.095, 0.02),
      ],
      24
    )
  );
  const thighGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.058, -0.415), // knee
        new THREE.Vector2(0.073, -0.31), // lower quad
        new THREE.Vector2(0.088, -0.18), // muscular quad peak
        new THREE.Vector2(0.092, -0.05),
      ],
      22
    )
  );
  const calfSockGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.043, -0.415), // slim athletic ankle
        new THREE.Vector2(0.052, -0.3),
        new THREE.Vector2(0.068, -0.16), // calf muscle swell
        new THREE.Vector2(0.064, -0.05),
        new THREE.Vector2(0.062, 0.0), // below knee
      ],
      24
    )
  );
  const kneeCapGeo = track(new THREE.SphereGeometry(0.061, 16, 12));

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.108, -0.015, 0);

    const shortLeg = new THREE.Mesh(shortLegGeo, shortsMat);
    shortLeg.castShadow = true;
    shortLeg.receiveShadow = true;
    hip.add(shortLeg);

    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.41;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(kneeCapGeo, skinMat);
    knee.add(kneeCap);

    const sock = new THREE.Mesh(calfSockGeo, sockMat);
    sock.castShadow = true;
    sock.receiveShadow = true;
    knee.add(sock);

    const cleat = buildRealisticCleat(bootMat, soleMat, accentMat, track);
    cleat.position.set(0, -0.475, 0);
    knee.add(cleat);

    hips.add(hip);
    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Realistic stitched 3D Football
  const ballTex = trackPair(createBallTextures(maxAnisotropy));
  const ballGeo = track(new THREE.SphereGeometry(0.115, 28, 22));
  const ballMat = track(
    new THREE.MeshPhysicalMaterial({
      map: ballTex.map,
      bumpMap: ballTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.34,
      metalness: 0.05,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
    })
  );
  const ball = new THREE.Mesh(ballGeo, ballMat);
  ball.position.set(0.36, 0.115, 0.28);
  ball.castShadow = true;
  root.add(ball);

  return {
    root,
    hips,
    torsoGroup,
    headGroup,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    ball,
  };
}

export function Player3DViewer({
  card,
  club,
  accentColor,
  mode = 'showcase',
  anim = mode === 'walkout' ? 'walk' : 'idle',
  cameraView = 'full',
  interactive = mode === 'showcase',
  autoRotate = mode === 'showcase',
  className = '',
}: Player3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Player3DAnim>(anim);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const cameraViewRef = useRef<Player3DCameraView>(cameraView);
  const camTransitionRef = useRef<boolean>(false);

  useEffect(() => {
    animRef.current = anim;
  }, [anim]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    cameraViewRef.current = cameraView;
    camTransitionRef.current = true;
  }, [cameraView]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const disposeList: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposeList.push(obj);
      return obj;
    };

    const width = Math.max(container.clientWidth, 120);
    const height = Math.max(container.clientHeight, 120);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#06090D');
    scene.fog = new THREE.FogExp2('#06090D', mode === 'walkout' ? 0.08 : 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();
    track(envRT);

    const camera = new THREE.PerspectiveCamera(
      mode === 'walkout' ? 35 : 32,
      width / height,
      0.1,
      50
    );
    camera.position.set(
      mode === 'walkout' ? 0.25 : 0.42,
      mode === 'walkout' ? 1.38 : 1.42,
      mode === 'walkout' ? 4.15 : 3.45
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = interactive;
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.minDistance = 1.65;
    controls.maxDistance = 5.4;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(0, 1.0, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.9;
    controls.update();
    const onControlStart = () => {
      camTransitionRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    // Realistic stadium 3-point warm/cool lighting
    const hemi = new THREE.HemisphereLight('#C2DBFF', '#1F2630', 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF4E4', 2.55);
    keyLight.position.set(2.8, 4.8, 3.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 15;
      const d = 2.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#9AC2FF', 0.95);
    fillLight.position.set(-3.2, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(accentColor, 2.3);
    rimLight.position.set(0, 2.8, -3.4);
    scene.add(rimLight);

    const underGlow = new THREE.PointLight(accentColor, 2.2, 4.8, 2);
    underGlow.position.set(0, 0.25, 0.35);
    scene.add(underGlow);

    // Stage floor extending to horizon fog
    const floorGeo = track(new THREE.CircleGeometry(18, 48));
    const floorMat = track(
      new THREE.MeshStandardMaterial({ color: '#0A0E14', roughness: 0.3, metalness: 0.6 })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.14;
    floor.receiveShadow = true;
    scene.add(floor);

    // Real mowed stadium turf disc inset inside beveled UT pedestal
    const pedGeo = track(new THREE.CylinderGeometry(0.95, 1.08, 0.14, 52));
    const pedMat = track(
      new THREE.MeshStandardMaterial({ color: '#111720', roughness: 0.36, metalness: 0.72 })
    );
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.07;
    ped.receiveShadow = true;
    scene.add(ped);

    const turfTex = track(createTurfDiscTexture(renderer.capabilities.getMaxAnisotropy()));
    const turfGeo = track(new THREE.CircleGeometry(0.92, 52));
    const turfMat = track(
      new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.92, metalness: 0.0 })
    );
    const turfDisc = new THREE.Mesh(turfGeo, turfMat);
    turfDisc.rotation.x = -Math.PI / 2;
    turfDisc.position.y = 0.002;
    turfDisc.receiveShadow = true;
    scene.add(turfDisc);

    const ringGeo = track(new THREE.TorusGeometry(0.96, 0.024, 14, 64));
    const ringMat = track(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.95,
        roughness: 0.18,
        metalness: 0.92,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.006;
    scene.add(ring);

    const innerRingGeo = track(new THREE.TorusGeometry(0.72, 0.009, 10, 56));
    const innerRing = new THREE.Mesh(innerRingGeo, ringMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.005;
    scene.add(innerRing);

    // Soft contact shadow directly under cleats
    const shadowTex = track(createContactShadowTexture());
    const shadowGeo = track(new THREE.PlaneGeometry(1.38, 1.38));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.64,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.008;
    scene.add(contactShadow);

    // Stadium tunnel light pillars
    const pillarGeo = track(new THREE.BoxGeometry(0.075, 6.2, 0.075));
    const pillarMat = track(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: mode === 'walkout' ? 1.85 : 0.85,
        roughness: 0.15,
        metalness: 0.8,
      })
    );
    const pillarCount = mode === 'walkout' ? 8 : 4;
    for (let i = 0; i < pillarCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(side * (1.72 + row * 0.44), 2.8, -1.6 - row * 1.45);
      scene.add(p);
    }

    if (mode === 'walkout') {
      const archGeo = track(new THREE.TorusGeometry(2.35, 0.055, 12, 48, Math.PI));
      const arch = new THREE.Mesh(archGeo, pillarMat);
      arch.position.set(0, 0.1, -2.55);
      scene.add(arch);
    }

    // Floating rarity embers/sparks
    const sparkCount = 46;
    const sparkGeo = track(new THREE.OctahedronGeometry(0.022, 0));
    const sparkMat = track(
      new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: mode === 'walkout' ? 0.88 : 0.5,
      })
    );
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparks.frustumCulled = false;
    const sparkData = Array.from({ length: sparkCount }, (_, i) => ({
      x: ((i * 73) % 100) / 25 - 2.0,
      y: ((i * 37) % 100) / 28,
      z: ((i * 53) % 100) / 35 - 1.6,
      spd: 0.32 + ((i * 19) % 10) * 0.045,
      phase: i * 0.7,
    }));
    scene.add(sparks);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = buildPlayerRig(card, club, accentColor, maxAniso, disposeList);
    if (mode === 'walkout') rig.root.position.set(0, 0, -2.4);
    scene.add(rig.root);

    const _dummy = new THREE.Object3D();

    if (!isSoftwareGl) renderer.compile(scene, camera);

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastTime = performance.now();

    function applyPose(time: number) {
      const activeAnim = animRef.current;

      if (mode === 'walkout') {
        const approachDur = 1.55;
        const p = Math.min(1, time / approachDur);
        const eased = 1 - Math.pow(1 - p, 3);
        rig.root.position.z = THREE.MathUtils.lerp(-2.4, 0, eased);
        contactShadow.position.z = rig.root.position.z;

        if (time < approachDur) {
          const stride = time * 8.0;
          rig.hips.position.y = 0.9 + Math.abs(Math.sin(stride)) * 0.04;
          rig.hips.rotation.y = Math.sin(stride) * 0.09;
          rig.torsoGroup.rotation.x = 0.06;
          rig.torsoGroup.rotation.y = -Math.sin(stride) * 0.11;
          rig.leftHip.rotation.x = Math.sin(stride) * 0.54;
          rig.rightHip.rotation.x = -Math.sin(stride) * 0.54;
          rig.leftKnee.rotation.x = Math.max(0, -Math.sin(stride) * 0.62);
          rig.rightKnee.rotation.x = Math.max(0, Math.sin(stride) * 0.62);
          rig.leftShoulder.rotation.x = -Math.sin(stride) * 0.44;
          rig.leftShoulder.rotation.z = -0.14;
          rig.rightShoulder.rotation.x = Math.sin(stride) * 0.44;
          rig.rightShoulder.rotation.z = 0.14;
          rig.leftElbow.rotation.x = -0.34;
          rig.rightElbow.rotation.x = -0.34;
          rig.headGroup.rotation.y = Math.sin(time * 1.4) * 0.07;
          rig.ball.visible = false;
        } else {
          const ct = time - approachDur;
          const breathe = Math.sin(ct * 2.6) * 0.012;
          rig.hips.position.y = 0.9 + breathe;
          rig.hips.rotation.y = THREE.MathUtils.lerp(rig.hips.rotation.y, 0.16, 0.14);
          rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, -0.05, 0.14);
          rig.torsoGroup.rotation.y = THREE.MathUtils.lerp(rig.torsoGroup.rotation.y, -0.12, 0.14);
          rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, -0.08, 0.16);
          rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, 0.1, 0.16);
          rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.05, 0.16);
          rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.07, 0.16);
          rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -0.58, 0.12);
          rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -1.08, 0.12);
          rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -0.68, 0.12);
          rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, 1.15, 0.12);
          rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.46, 0.12);
          rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.52, 0.12);
          rig.headGroup.rotation.y = Math.sin(ct * 1.4) * 0.12;
          rig.headGroup.rotation.x = -0.04;
          rig.ball.visible = true;
          rig.ball.position.set(0.38, 0.115, 0.25);
        }

        const targetCamX = Math.sin(time * 0.52) * 0.36;
        const targetCamZ = THREE.MathUtils.lerp(4.25, 2.85, Math.min(1, time / 2.2));
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.08);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.08);
        camera.lookAt(0, 1.08, rig.root.position.z * 0.35);
        return;
      }

      rig.root.position.z = 0;
      contactShadow.position.z = 0;

      if (activeAnim === 'walk') {
        const stride = time * 6.2;
        rig.hips.position.y = 0.9 + Math.abs(Math.sin(stride)) * 0.036;
        rig.hips.rotation.y = Math.sin(stride) * 0.08;
        rig.torsoGroup.rotation.x = 0.05;
        rig.torsoGroup.rotation.y = -Math.sin(stride) * 0.1;
        rig.leftHip.rotation.x = Math.sin(stride) * 0.5;
        rig.rightHip.rotation.x = -Math.sin(stride) * 0.5;
        rig.leftKnee.rotation.x = Math.max(0, -Math.sin(stride) * 0.58);
        rig.rightKnee.rotation.x = Math.max(0, Math.sin(stride) * 0.58);
        rig.leftShoulder.rotation.x = -Math.sin(stride) * 0.4;
        rig.leftShoulder.rotation.z = -0.14;
        rig.rightShoulder.rotation.x = Math.sin(stride) * 0.4;
        rig.rightShoulder.rotation.z = 0.14;
        rig.leftElbow.rotation.x = -0.32;
        rig.rightElbow.rotation.x = -0.32;
        rig.headGroup.rotation.x = 0;
        rig.headGroup.rotation.y = 0;
        rig.ball.visible = false;
      } else if (activeAnim === 'celebrate') {
        const wave = Math.sin(time * 3.6) * 0.07;
        rig.hips.position.y = 0.9 + Math.abs(Math.sin(time * 2.4)) * 0.03;
        rig.hips.rotation.y = 0.12;
        rig.torsoGroup.rotation.x = -0.06;
        rig.torsoGroup.rotation.y = -0.1;
        rig.leftHip.rotation.x = -0.1;
        rig.rightHip.rotation.x = 0.11;
        rig.leftKnee.rotation.x = 0.06;
        rig.rightKnee.rotation.x = 0.05;
        rig.leftShoulder.rotation.x = -0.7 + wave;
        rig.leftShoulder.rotation.z = -1.16;
        rig.rightShoulder.rotation.x = -0.82 - wave;
        rig.rightShoulder.rotation.z = 1.22;
        rig.leftElbow.rotation.x = -0.45;
        rig.rightElbow.rotation.x = -0.48;
        rig.headGroup.rotation.x = -0.08;
        rig.headGroup.rotation.y = Math.sin(time * 1.4) * 0.12;
        rig.ball.visible = true;
        rig.ball.position.set(0.38, 0.115, 0.24);
      } else if (activeAnim === 'juggle') {
        const j = time * 6.5;
        const rightKick = Math.max(0, Math.sin(j));
        const leftKick = Math.max(0, -Math.sin(j));
        rig.hips.position.y = 0.88 + Math.sin(j * 2) * 0.015;
        rig.hips.rotation.y = Math.sin(j) * 0.08;
        rig.torsoGroup.rotation.x = 0.12;
        rig.torsoGroup.rotation.y = -Math.sin(j) * 0.06;
        rig.rightHip.rotation.x = -rightKick * 0.72;
        rig.rightKnee.rotation.x = rightKick * 0.68;
        rig.leftHip.rotation.x = -leftKick * 0.72;
        rig.leftKnee.rotation.x = leftKick * 0.68;
        rig.leftShoulder.rotation.x = 0.2;
        rig.leftShoulder.rotation.z = -0.45;
        rig.rightShoulder.rotation.x = 0.2;
        rig.rightShoulder.rotation.z = 0.45;
        rig.leftElbow.rotation.x = -0.48;
        rig.rightElbow.rotation.x = -0.48;
        rig.headGroup.rotation.x = 0.24;
        rig.headGroup.rotation.y = 0;

        rig.ball.visible = true;
        const arc = Math.abs(Math.sin(j));
        rig.ball.position.set(Math.sin(j) * 0.16, 0.22 + (1 - arc) * 0.56, 0.34);
        rig.ball.rotation.x += 0.12;
        rig.ball.rotation.z += 0.08;
      } else {
        const breathe = Math.sin(time * 2.1) * 0.012;
        rig.hips.position.y = 0.9 + breathe;
        rig.hips.rotation.y = 0.08;
        rig.torsoGroup.rotation.x = 0.015 + breathe * 0.3;
        rig.torsoGroup.rotation.y = -0.05;
        rig.leftHip.rotation.x = -0.04;
        rig.rightHip.rotation.x = 0.05;
        rig.leftHip.rotation.z = -0.045;
        rig.rightHip.rotation.z = 0.045;
        rig.leftKnee.rotation.x = 0.04;
        rig.rightKnee.rotation.x = 0.03;
        rig.leftShoulder.rotation.x = -0.14;
        rig.leftShoulder.rotation.z = -0.19;
        rig.rightShoulder.rotation.x = -0.08;
        rig.rightShoulder.rotation.z = 0.19;
        rig.leftElbow.rotation.x = -0.42;
        rig.rightElbow.rotation.x = -0.34;
        rig.headGroup.rotation.x = -0.02;
        rig.headGroup.rotation.y = Math.sin(time * 0.85) * 0.1;
        rig.ball.visible = true;
        rig.ball.position.set(0.36, 0.115, 0.28);
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      applyPose(elapsed);

      for (let i = 0; i < sparkCount; i++) {
        const s = sparkData[i];
        const y = (s.y + elapsed * s.spd) % 3.6;
        _dummy.position.set(s.x + Math.sin(elapsed + s.phase) * 0.12, y, s.z);
        _dummy.rotation.set(elapsed * 1.4 + s.phase, elapsed * 1.1, 0);
        const sc = 0.55 + Math.sin(elapsed * 2 + s.phase) * 0.3;
        _dummy.scale.setScalar(sc);
        _dummy.updateMatrix();
        sparks.setMatrixAt(i, _dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      // Cancel scripted camera transition when the user manually orbits
      controls.autoRotate =
        !isSoftwareGl &&
        autoRotateRef.current &&
        mode === 'showcase' &&
        cameraViewRef.current === 'full';

      if (mode === 'showcase') {
        if (camTransitionRef.current) {
          const v = cameraViewRef.current;
          const targetPos =
            v === 'portrait'
              ? { x: 0.14, y: 1.56, z: 1.28 }
              : v === 'boots'
              ? { x: 0.72, y: 0.34, z: 1.38 }
              : { x: 0.42, y: 1.42, z: 3.35 };
          const targetLook =
            v === 'portrait'
              ? { x: 0, y: 1.52, z: 0 }
              : v === 'boots'
              ? { x: 0.12, y: 0.2, z: 0.08 }
              : { x: 0, y: 1.0, z: 0 };

          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 5.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 5.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 5.5, dt);

          const dist = Math.hypot(
            camera.position.x - targetPos.x,
            camera.position.y - targetPos.y,
            camera.position.z - targetPos.z
          );
          if (dist < 0.015) camTransitionRef.current = false;
        }
        controls.update();
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    const ro = new ResizeObserver((entries) => {
      if (disposed) return;
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 120);
      const h = Math.max(entry.contentRect.height, 120);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      for (const item of disposeList) item.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [
    card.uid,
    card.name,
    card.shortName,
    card.number,
    card.position,
    card.skin,
    card.hair,
    card.rarity,
    card.ovr,
    club.shortName,
    club.kit.primary,
    club.kit.secondary,
    club.kit.trim,
    club.kit.shorts,
    club.kit.socks,
    club.kit.text,
    club.kit.gk,
    club.kit.pattern,
    accentColor,
    mode,
    interactive,
  ]);

  return <div ref={mountRef} className={`relative w-full h-full overflow-hidden ${className}`} />;
}
