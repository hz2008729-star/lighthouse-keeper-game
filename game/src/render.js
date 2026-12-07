// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is painted in code — gradient dusk sky, sea, rocks, lighthouse,
// keeper, hotspots, dialogue and inventory — so the game ships no image files at all.
import { FIELD, FONT, SERIF, HOTSPOTS, ITEMS, KEEPER, LIGHTHOUSE, PALETTE, HORIZON_Y, SHORE_Y } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const DIALOGUE_BOX = { x: 180, y: 572, width: 920, height: 72 };
const INVENTORY_BAR = { x: 0, y: 652, width: FIELD.width, height: 68 };
const SLOT = { width: 76, height: 52, gap: 12 };
const PANEL = { width: 640, top: 150, line: 32, bottom: 66 };

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.arcTo(x + width, y, x + width, y + radius, radius);
  context.lineTo(x + width, y + height - radius);
  context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  context.lineTo(x + radius, y + height);
  context.arcTo(x, y + height, x, y + height - radius, radius);
  context.lineTo(x, y + radius);
  context.arcTo(x, y, x + radius, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Map a client (CSS pixel) point to logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width * FIELD.width;
    const y = (clientY - rect.top) / rect.height * FIELD.height;
    return { x, y, inside: x >= 0 && x < FIELD.width && y >= 0 && y < FIELD.height };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function wrapText(value, maxWidth, size, font) {
    const key = `${size}|${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    context.font = fonts.get(key);
    const words = value.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line === '' ? word : `${line} ${word}`;
      if (context.measureText(test).width > maxWidth && line !== '') {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line !== '') lines.push(line);
    return lines;
  }

  function drawSky(state) {
    const gradient = context.createLinearGradient(0, 0, 0, HORIZON_Y);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, HORIZON_Y + 2);
    // Early stars, twinkling.
    for (const star of state.stars) {
      const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(state.time * 1.5 + star.phase));
      context.fillStyle = `rgba(244, 234, 216, ${alpha.toFixed(3)})`;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    // The low sun, half-sunk, with its glow.
    const glow = context.createRadialGradient(170, 330, 8, 170, 330, 150);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 160, 340, 340);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(170, 330, 42, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyLow;
    context.fillRect(120, 330, 100, 80);
    // Gulls drifting home.
    context.strokeStyle = 'rgba(36, 29, 46, 0.85)';
    context.lineWidth = 2;
    for (const gull of state.gulls) {
      const flap = Math.sin(state.time * 3 + gull.phase) * 4;
      context.beginPath();
      context.moveTo(gull.x - 10, gull.y + flap);
      context.quadraticCurveTo(gull.x, gull.y - 5 - flap, gull.x + 10, gull.y + flap);
      context.stroke();
    }
    // A dark headland on the far shore.
    context.fillStyle = '#241a30';
    context.beginPath();
    context.moveTo(0, HORIZON_Y);
    context.lineTo(0, 372);
    context.lineTo(90, 352);
    context.lineTo(190, 378);
    context.lineTo(260, 366);
    context.lineTo(330, HORIZON_Y);
    context.closePath();
    context.fill();
  }

  function drawSea(state) {
    const gradient = context.createLinearGradient(0, HORIZON_Y, 0, SHORE_Y);
    gradient.addColorStop(0, PALETTE.seaLight);
    gradient.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = gradient;
    context.fillRect(0, HORIZON_Y, FIELD.width, SHORE_Y - HORIZON_Y);
    // The sun's path on the water.
    context.fillStyle = 'rgba(255, 179, 71, 0.35)';
    for (let row = 0; row < 4; row += 1) {
      const y = HORIZON_Y + 14 + row * 22;
      const width = 120 - row * 18;
      const wobble = Math.sin(state.time * 1.4 + row * 1.7) * 8;
      context.fillRect(170 - width / 2 + wobble, y, width, 4);
    }
    // Slow rolling wave lines.
    context.strokeStyle = 'rgba(244, 234, 216, 0.28)';
    context.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      const y = HORIZON_Y + 34 + row * 26;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const waveY = y + Math.sin(x * 0.012 + state.time * 1.1 + row * 2.1) * 4;
        if (x === 0) context.moveTo(x, waveY);
        else context.lineTo(x, waveY);
      }
      context.stroke();
    }
    // The lamp's light on the water once it burns.
    if (state.lampLit) {
      context.fillStyle = 'rgba(255, 217, 122, 0.3)';
      for (let row = 0; row < 3; row += 1) {
        const y = HORIZON_Y + 18 + row * 26;
        const width = 150 - row * 30;
        const wobble = Math.sin(state.time * 1.8 + row) * 10;
        context.fillRect(1073 - width / 2 + wobble, y, width, 4);
      }
    }
  }

  function drawRocks() {
    context.fillStyle = PALETTE.rockDark;
    context.beginPath();
    context.moveTo(0, SHORE_Y);
    context.lineTo(0, 556);
    context.lineTo(FIELD.width, 556);
    context.lineTo(FIELD.width, SHORE_Y);
    context.lineTo(1120, 512);
    context.lineTo(980, 528);
    context.lineTo(820, 506);
    context.lineTo(640, 526);
    context.lineTo(470, 508);
    context.lineTo(300, 524);
    context.lineTo(140, 506);
    context.closePath();
    context.fill();
    // Lighter rock tops catching the last sun.
    context.fillStyle = PALETTE.rockLight;
    const tops = [[60, 512, 90, 16], [300, 516, 120, 14], [640, 514, 130, 14], [880, 512, 110, 14], [1180, 512, 100, 14]];
    for (const [x, y, w, h] of tops) {
      context.beginPath();
      context.ellipse(x + w / 2, y, w / 2, h / 2, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawLighthouse(state) {
    const { x, width, baseY, topY, lampHeight } = LIGHTHOUSE;
    const lampY = topY;
    // Tower, slightly tapered, cream with red bands.
    context.fillStyle = PALETTE.tower;
    context.beginPath();
    context.moveTo(x + 8, baseY);
    context.lineTo(x + 22, topY + lampHeight);
    context.lineTo(x + width - 22, topY + lampHeight);
    context.lineTo(x + width - 8, baseY);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.towerShade;
    context.beginPath();
    context.moveTo(x + width - 30, topY + lampHeight);
    context.lineTo(x + width - 22, topY + lampHeight);
    context.lineTo(x + width - 8, baseY);
    context.lineTo(x + width - 34, baseY);
    context.closePath();
    context.fill();
    // Red bands.
    context.fillStyle = PALETTE.towerRed;
    context.fillRect(x + 16, 268, width - 32, 34);
    context.fillRect(x + 12, 408, width - 24, 34);
    // Lamp room: gallery rail, glass, domed cap.
    context.fillStyle = '#3a2f45';
    context.fillRect(x + 8, lampY + lampHeight - 8, width - 16, 8);
    context.fillStyle = state.lampLit ? '#ffd97a' : PALETTE.lampGlass;
    context.fillRect(x + 26, lampY + 8, width - 52, lampHeight - 16);
    context.strokeStyle = '#241d2e';
    context.lineWidth = 3;
    context.strokeRect(x + 26, lampY + 8, width - 52, lampHeight - 16);
    context.beginPath();
    context.moveTo(x + 26, lampY + 8);
    context.lineTo(x + width / 2, lampY + 8);
    context.moveTo(x + width - 26, lampY + 8);
    context.lineTo(x + width / 2, lampY + 8);
    context.stroke();
    context.fillStyle = PALETTE.towerRed;
    context.beginPath();
    context.moveTo(x + 20, lampY + 8);
    context.lineTo(x + width - 20, lampY + 8);
    context.lineTo(x + width / 2, lampY - 18);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + width / 2, lampY - 20, 4, 0, Math.PI * 2);
    context.fill();
    if (state.lampLit) {
      // Warm halo and a slow sweeping beam.
      const lampCX = x + width / 2;
      const lampCY = lampY + lampHeight / 2;
      const halo = context.createRadialGradient(lampCX, lampCY, 6, lampCX, lampCY, 130);
      halo.addColorStop(0, 'rgba(255, 217, 122, 0.7)');
      halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = halo;
      context.fillRect(lampCX - 130, lampCY - 130, 260, 260);
      const angle = -0.5 + Math.sin(state.time * 0.45) * 0.55;
      context.save();
      context.translate(lampCX, lampCY);
      context.rotate(angle);
      const beam = context.createLinearGradient(0, 0, 760, 0);
      beam.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
      beam.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -10);
      context.lineTo(760, -70);
      context.lineTo(760, 70);
      context.lineTo(0, 10);
      context.closePath();
      context.fill();
      context.restore();
    }
    // The lamp-room door at the tower's foot.
    const doorX = x + 12;
    const doorY = 372;
    const doorW = 114;
    const doorH = 176;
    context.fillStyle = PALETTE.woodDark;
    roundedRect(context, doorX - 6, doorY - 6, doorW + 12, doorH + 6, 10);
    context.fill();
    context.fillStyle = PALETTE.wood;
    context.beginPath();
    context.moveTo(doorX, doorY + doorH);
    context.lineTo(doorX, doorY + 26);
    context.quadraticCurveTo(doorX + doorW / 2, doorY - 22, doorX + doorW, doorY + 26);
    context.lineTo(doorX + doorW, doorY + doorH);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 2;
    for (let plank = 1; plank < 3; plank += 1) {
      context.beginPath();
      context.moveTo(doorX + (doorW / 3) * plank, doorY + 8);
      context.lineTo(doorX + (doorW / 3) * plank, doorY + doorH);
      context.stroke();
    }
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(doorX + doorW - 18, doorY + 96, 6, 0, Math.PI * 2);
    context.fill();
    // A small lamp above the door, lit once the tower burns.
    context.fillStyle = state.lampLit ? '#ffd97a' : '#5a4a3a';
    context.beginPath();
    context.arc(doorX + doorW / 2, doorY - 16, 7, 0, Math.PI * 2);
    context.fill();
  }

  function drawRadio(state) {
    // A wooden crate, then the brass radio with its dial, grille and antenna.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(104, 500, 126, 48);
    context.fillStyle = PALETTE.wood;
    context.fillRect(110, 506, 114, 36);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 2;
    context.strokeRect(110, 506, 114, 36);
    context.beginPath();
    context.moveTo(110, 506);
    context.lineTo(224, 542);
    context.moveTo(224, 506);
    context.lineTo(110, 542);
    context.stroke();
    // Antenna, swaying gently.
    const sway = Math.sin(state.time * 0.9) * 3;
    context.strokeStyle = '#8b93a3';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(196, 452);
    context.lineTo(228 + sway, 396);
    context.stroke();
    context.fillStyle = PALETTE.brassLight;
    context.beginPath();
    context.arc(228 + sway, 396, 4, 0, Math.PI * 2);
    context.fill();
    // Radio body.
    context.fillStyle = PALETTE.brass;
    roundedRect(context, 112, 452, 118, 52, 8);
    context.fill();
    context.fillStyle = '#7a5a1e';
    roundedRect(context, 120, 460, 46, 36, 5);
    context.fill();
    // Speaker grille.
    context.strokeStyle = '#3a2a10';
    context.lineWidth = 2;
    for (let line = 0; line < 4; line += 1) {
      context.beginPath();
      context.moveTo(126, 468 + line * 7);
      context.lineTo(160, 468 + line * 7);
      context.stroke();
    }
    // Tuning dial, glowing faintly when the radio has spoken.
    context.fillStyle = state.radioHeard ? '#ffe9a8' : '#f4ead8';
    context.beginPath();
    context.arc(196, 478, 14, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#3a2a10';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(196, 478, 14, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(196, 478);
    context.lineTo(196 + Math.cos(-0.7) * 11, 478 + Math.sin(-0.7) * 11);
    context.stroke();
    // Two little knobs.
    context.fillStyle = '#3a2a10';
    context.beginPath();
    context.arc(180, 496, 4, 0, Math.PI * 2);
    context.arc(212, 496, 4, 0, Math.PI * 2);
    context.fill();
  }

  function drawChest(state) {
    const chestX = 566;
    const chestY = 446;
    const chestW = 168;
    const chestH = 102;
    // Warm glow from inside once it stands open.
    if (state.chestOpen) {
      const glow = context.createRadialGradient(chestX + chestW / 2, chestY, 10, chestX + chestW / 2, chestY, 110);
      glow.addColorStop(0, 'rgba(255, 217, 122, 0.45)');
      glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
      context.fillStyle = glow;
      context.fillRect(chestX - 60, chestY - 110, chestW + 120, 220);
    }
    // Lid: closed flat, or thrown back on its hinge when open.
    context.fillStyle = PALETTE.woodDark;
    if (state.chestOpen) {
      // Hinged at the top edge, swung up and back so it reads as an open lid.
      context.save();
      context.translate(chestX + chestW / 2, chestY + 4);
      context.rotate(-0.95);
      roundedRect(context, -(chestW - 8) / 2, -26, chestW - 8, 26, 8);
      context.fill();
      context.fillStyle = PALETTE.wood;
      roundedRect(context, -(chestW - 8) / 2 + 6, -21, chestW - 20, 8, 4);
      context.fill();
      context.restore();
      // The brass hinge where the lid meets the chest.
      context.fillStyle = PALETTE.brass;
      context.fillRect(chestX + chestW / 2 - 10, chestY - 2, 20, 6);
    } else {
      roundedRect(context, chestX, chestY - 4, chestW, 34, 12);
      context.fill();
    }
    // Body with iron bands.
    context.fillStyle = PALETTE.wood;
    roundedRect(context, chestX, chestY + 26, chestW, chestH - 26, 6);
    context.fill();
    context.fillStyle = '#2c2438';
    context.fillRect(chestX + 18, chestY + 26, 10, chestH - 26);
    context.fillRect(chestX + chestW - 28, chestY + 26, 10, chestH - 26);
    // Brass lock, or its open hasp.
    if (!state.chestOpen) {
      context.fillStyle = PALETTE.brassLight;
      roundedRect(context, chestX + chestW / 2 - 14, chestY + 18, 28, 26, 5);
      context.fill();
      context.fillStyle = '#3a2a10';
      context.beginPath();
      context.arc(chestX + chestW / 2, chestY + 32, 4, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.brass;
      context.fillRect(chestX + chestW / 2 - 12, chestY + 8, 24, 10);
    }
  }

  function drawKeeper(state) {
    const bob = Math.sin(state.time * 1.2) * 2;
    const x = KEEPER.x;
    const feetY = KEEPER.feetY + bob;
    const blink = (state.time % 4.2) < 0.14;
    // Long shadow toward the viewer.
    context.fillStyle = 'rgba(20, 12, 28, 0.5)';
    context.beginPath();
    context.ellipse(x + 6, feetY + 4, 52, 8, 0, 0, Math.PI * 2);
    context.fill();
    // Oilskin coat.
    context.fillStyle = PALETTE.keeperCoat;
    context.beginPath();
    context.moveTo(x - 34, feetY);
    context.lineTo(x - 30, feetY - 96);
    context.quadraticCurveTo(x, feetY - 112, x + 30, feetY - 96);
    context.lineTo(x + 34, feetY);
    context.closePath();
    context.fill();
    // Coat collar and brass buttons.
    context.fillStyle = '#1d2536';
    context.beginPath();
    context.moveTo(x - 16, feetY - 96);
    context.lineTo(x, feetY - 82);
    context.lineTo(x + 16, feetY - 96);
    context.lineTo(x + 10, feetY - 108);
    context.lineTo(x - 10, feetY - 108);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.brassLight;
    for (let button = 0; button < 3; button += 1) {
      context.beginPath();
      context.arc(x, feetY - 88 + button * 20, 3, 0, Math.PI * 2);
      context.fill();
    }
    // Arm reaching toward the chest, and the other holding a hand lantern.
    context.strokeStyle = PALETTE.keeperCoat;
    context.lineWidth = 12;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + 24, feetY - 84);
    context.lineTo(x + 52, feetY - 58);
    context.stroke();
    context.beginPath();
    context.moveTo(x - 24, feetY - 84);
    context.lineTo(x - 46, feetY - 52);
    context.stroke();
    // Hand lantern, warm and lit.
    const lanternX = x - 48;
    const lanternY = feetY - 44;
    const lanternGlow = context.createRadialGradient(lanternX, lanternY, 4, lanternX, lanternY, 46);
    lanternGlow.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
    lanternGlow.addColorStop(1, 'rgba(255, 217, 122, 0)');
    context.fillStyle = lanternGlow;
    context.fillRect(lanternX - 46, lanternY - 46, 92, 92);
    context.fillStyle = '#2c2438';
    roundedRect(context, lanternX - 9, lanternY - 12, 18, 26, 4);
    context.fill();
    context.fillStyle = '#ffd97a';
    roundedRect(context, lanternX - 6, lanternY - 8, 12, 18, 3);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.fillRect(lanternX - 11, lanternY - 15, 22, 4);
    // Head, cap and white beard.
    context.fillStyle = PALETTE.keeperSkin;
    context.beginPath();
    context.arc(x, feetY - 128, 21, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.keeperBeard;
    context.beginPath();
    context.moveTo(x - 18, feetY - 122);
    context.quadraticCurveTo(x - 14, feetY - 96, x, feetY - 100);
    context.quadraticCurveTo(x + 14, feetY - 96, x + 18, feetY - 122);
    context.quadraticCurveTo(x, feetY - 112, x - 18, feetY - 122);
    context.closePath();
    context.fill();
    // Cap.
    context.fillStyle = '#1d2536';
    context.beginPath();
    context.arc(x, feetY - 134, 21, Math.PI, 0);
    context.closePath();
    context.fill();
    context.fillRect(x - 24, feetY - 138, 48, 6);
    // Eyes (blinking) and a weathered nose.
    if (!blink) {
      context.fillStyle = '#241d2e';
      context.beginPath();
      context.arc(x - 8, feetY - 130, 2.2, 0, Math.PI * 2);
      context.arc(x + 8, feetY - 130, 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = PALETTE.keeperSkin;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, feetY - 128);
    context.lineTo(x + 2, feetY - 121);
    context.stroke();
  }

  function drawHotspotMarkers(state) {
    for (const hot of HOTSPOTS) {
      const isHover = state.hover === hot.id;
      const pulse = state.pulse.id === hot.id ? state.pulse.t : 0;
      const cx = hot.x + hot.width / 2;
      // A small twinkling star to say "click me".
      const twinkle = 0.6 + 0.4 * Math.sin(state.time * 3 + hot.x);
      context.fillStyle = `rgba(255, 217, 122, ${twinkle.toFixed(3)})`;
      context.font = '18px ' + FONT;
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillText('✦', hot.x + hot.width - 6, hot.y + 16);
      // The click pulse: an expanding golden ring.
      if (pulse > 0) {
        const progress = 1 - pulse / 0.35;
        context.strokeStyle = `rgba(255, 217, 122, ${(0.9 * (1 - progress)).toFixed(3)})`;
        context.lineWidth = 3;
        roundedRect(context, hot.x - 6 - progress * 14, hot.y - 6 - progress * 14, hot.width + 12 + progress * 28, hot.height + 12 + progress * 28, 14);
        context.stroke();
      }
      // Hover glow: a warm outline and a wash of light.
      if (isHover) {
        const glowAlpha = 0.55 + 0.3 * Math.sin(state.time * 6);
        context.fillStyle = `rgba(255, 217, 122, ${0.1 * glowAlpha})`;
        roundedRect(context, hot.x - 4, hot.y - 4, hot.width + 8, hot.height + 8, 12);
        context.fill();
        context.strokeStyle = `rgba(255, 217, 122, ${glowAlpha.toFixed(3)})`;
        context.lineWidth = 3;
        roundedRect(context, hot.x - 4, hot.y - 4, hot.width + 8, hot.height + 8, 12);
        context.stroke();
      }
      // The label chip above the hotspot, always visible.
      const label = hot.label;
      context.font = '15px ' + FONT;
      const labelWidth = context.measureText(label).width + 20;
      const chipX = cx - labelWidth / 2;
      const chipY = hot.y - 30;
      context.fillStyle = isHover ? 'rgba(58, 42, 16, 0.95)' : 'rgba(36, 26, 46, 0.9)';
      roundedRect(context, chipX, chipY, labelWidth, 22, 11);
      context.fill();
      context.strokeStyle = isHover ? PALETTE.brassLight : '#6b5580';
      context.lineWidth = 1.5;
      roundedRect(context, chipX, chipY, labelWidth, 22, 11);
      context.stroke();
      context.fillStyle = isHover ? '#ffe9a8' : PALETTE.text;
      context.font = '15px ' + FONT;
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillText(label, cx, chipY + 16);
    }
  }

  function drawObjective(state) {
    context.fillStyle = 'rgba(26, 18, 38, 0.75)';
    roundedRect(context, 16, 12, 560, 34, 17);
    context.fill();
    text('⬢  ' + state.objective, 32, 35, 18, PALETTE.objective, 'left');
    text('Night 1 — before dawn', FIELD.width - 24, 35, 16, PALETTE.muted, 'right');
  }

  function drawDialogue(state) {
    const box = DIALOGUE_BOX;
    context.fillStyle = PALETTE.dialogue;
    roundedRect(context, box.x, box.y, box.width, box.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundedRect(context, box.x, box.y, box.width, box.height, 12);
    context.stroke();
    context.fillStyle = PALETTE.brassLight;
    context.beginPath();
    context.moveTo(box.x + 14, box.y + 14);
    context.lineTo(box.x + 22, box.y + 22);
    context.lineTo(box.x + 14, box.y + 30);
    context.closePath();
    context.fill();
    text(state.dialogue.speaker, box.x + 32, box.y + 25, 14, PALETTE.brassLight, 'left');
    const lines = wrapText(state.dialogue.line, box.width - 48, 19, FONT);
    for (let index = 0; index < lines.length && index < 2; index += 1) {
      text(lines[index], box.x + 24, box.y + 50 + index * 22, 19, PALETTE.text, 'left');
    }
  }

  function drawItemIcon(id, cx, cy) {
    if (id === 'key') {
      context.strokeStyle = PALETTE.brassLight;
      context.fillStyle = PALETTE.brassLight;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(cx - 12, cy, 8, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(cx - 4, cy);
      context.lineTo(cx + 16, cy);
      context.stroke();
      context.fillRect(cx + 9, cy, 4, 9);
      context.fillRect(cx + 15, cy, 4, 7);
    } else if (id === 'matches') {
      context.fillStyle = '#b8452f';
      roundedRect(context, cx - 16, cy - 10, 32, 22, 3);
      context.fill();
      context.fillStyle = '#f4ead8';
      context.fillRect(cx - 12, cy - 16, 3, 12);
      context.fillRect(cx - 4, cy - 18, 3, 14);
      context.fillRect(cx + 4, cy - 15, 3, 11);
      context.fillStyle = '#7a3b63';
      context.fillRect(cx - 13, cy - 18, 5, 4);
      context.fillRect(cx - 5, cy - 20, 5, 4);
      context.fillRect(cx + 3, cy - 17, 5, 4);
    } else if (id === 'oil') {
      context.fillStyle = '#3a2f45';
      roundedRect(context, cx - 12, cy - 8, 26, 20, 5);
      context.fill();
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.moveTo(cx + 12, cy - 2);
      context.lineTo(cx + 22, cy - 14);
      context.lineTo(cx + 25, cy - 10);
      context.lineTo(cx + 16, cy + 2);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.brass;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(cx - 2, cy - 12, 8, Math.PI * 1.1, Math.PI * 1.9);
      context.stroke();
      context.fillStyle = PALETTE.brassLight;
      context.fillRect(cx - 4, cy - 16, 8, 5);
    }
  }

  function drawInventory(state) {
    const bar = INVENTORY_BAR;
    context.fillStyle = PALETTE.inventory;
    context.fillRect(bar.x, bar.y, bar.width, bar.height);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(bar.x, bar.y, bar.width, 2);
    text('INVENTORY', 28, bar.y + 40, 15, PALETTE.muted, 'left');
    const slots = Math.max(3, state.inventory.length);
    for (let index = 0; index < slots; index += 1) {
      const slotX = 180 + index * (SLOT.width + SLOT.gap);
      const slotY = bar.y + 8;
      context.fillStyle = PALETTE.slot;
      roundedRect(context, slotX, slotY, SLOT.width, SLOT.height, 8);
      context.fill();
      context.strokeStyle = PALETTE.slotEdge;
      context.lineWidth = 1.5;
      roundedRect(context, slotX, slotY, SLOT.width, SLOT.height, 8);
      context.stroke();
      const item = state.inventory[index];
      if (item) {
        drawItemIcon(item, slotX + SLOT.width / 2, slotY + 20);
        text(ITEMS[item].name, slotX + SLOT.width / 2, slotY + 46, 11, PALETTE.text, 'center');
      } else {
        context.strokeStyle = 'rgba(107, 85, 128, 0.6)';
        context.setLineDash([4, 4]);
        roundedRect(context, slotX + 8, slotY + 8, SLOT.width - 16, SLOT.height - 16, 6);
        context.stroke();
        context.setLineDash([]);
      }
    }
    const hint = state.won ? 'The light is back.' : 'Click a glowing hotspot to use it. M mutes the sound.';
    text(hint, FIELD.width - 28, bar.y + 40, 14, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(26, 18, 38, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundedRect(context, x, y, PANEL.width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundedRect(context, x, y, PANEL.width, height, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 40, PALETTE.text, 'center', SERIF);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, PALETTE.brassLight, 'center');
  }

  const TITLE_LINES = [
    'The lamp is dark, the ships are out, and dawn is coming.',
    'Listen to the radio, open the sea chest, relight the lamp.',
    'Click the glowing hotspots. Hover to see what they are.',
  ];
  const OVER_LINES = [
    'Dawn finds the ships safe, and the keeper smiles at last.',
    'The light is back — and it will burn all night, every night.',
    '',
  ];

  /** Paint one frame: the painted scene, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawSea(state);
    drawRocks();
    drawLighthouse(state);
    drawRadio(state);
    drawChest(state);
    drawKeeper(state);
    drawHotspotMarkers(state);
    drawObjective(state);
    drawDialogue(state);
    drawInventory(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('The Lighthouse Keeper\'s Last Night', TITLE_LINES, 'Click or press Space to begin');
      return;
    }
    if (screen === SCREEN_OVER) {
      OVER_LINES[2] = best > 0 ? `Fastest lighting: ${best} seconds.` : '';
      drawPanel('The Light Is Back', OVER_LINES, 'Click or press Space to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
