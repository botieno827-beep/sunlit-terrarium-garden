import { CROPS, STAGE_NAMES, getCropStage } from './crops.js';
import { getDayForecast } from './calendar.js';
import { GRID_COLS, GRID_ROWS, getPlot } from './garden.js';

/**
 * Compute board pixel metrics inside the canvas so both renderer and pointer hit-testing share exact coordinates.
 */
export function computeBoardLayout(width, height) {
  const padX = Math.max(40, width * 0.065);
  const topSpace = 14;
  const bottomSpace = 34;
  const availW = width - padX * 2;
  const availH = height - topSpace - bottomSpace;
  const gap = Math.max(12, Math.min(20, Math.round(availW * 0.018)));
  const cellW = Math.floor((availW - gap * (GRID_COLS - 1)) / GRID_COLS);
  const cellH = Math.floor((availH - gap * (GRID_ROWS - 1)) / GRID_ROWS);
  const cellSize = Math.min(cellW, Math.round(cellH * 1.18));
  const boxW = cellSize;
  const boxH = Math.min(cellH, Math.round(cellSize * 0.86));
  const boardW = boxW * GRID_COLS + gap * (GRID_COLS - 1);
  const boardH = boxH * GRID_ROWS + gap * (GRID_ROWS - 1);
  const originX = Math.round((width - boardW) / 2);
  const originY = Math.round((height - boardH - 18) / 2);
  return { originX, originY, boxW, boxH, gap, boardW, boardH };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGardenBackdrop(ctx, width, height, forecast, timeSec, isDusk) {
  // Warm limestone & moss courtyard floor
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isDusk) {
    bgGrad.addColorStop(0, '#44323b');
    bgGrad.addColorStop(0.55, '#5b4540');
    bgGrad.addColorStop(1, '#3d342b');
  } else if (forecast.weather === 'rainy') {
    bgGrad.addColorStop(0, '#5a6e6a');
    bgGrad.addColorStop(1, '#43554d');
  } else {
    bgGrad.addColorStop(0, '#748a5b');
    bgGrad.addColorStop(0.55, '#667b4f');
    bgGrad.addColorStop(1, '#586b44');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Flagstone paving pattern around perimeter
  ctx.save();
  ctx.strokeStyle = isDusk ? 'rgba(255,220,180,0.06)' : 'rgba(255,248,225,0.08)';
  ctx.lineWidth = 2;
  const tile = 76;
  for (let y = 0; y < height; y += tile) {
    const offset = (Math.floor(y / tile) % 2) * (tile / 2);
    for (let x = -tile; x < width + tile; x += tile) {
      drawRoundedRect(ctx, x + offset + 3, y + 3, tile - 6, tile - 6, 10);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Warm sunbeams / dusk glow
  ctx.save();
  ctx.fillStyle = isDusk
    ? 'rgba(255, 162, 92, 0.14)'
    : forecast.weatherInfo.tint;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.42, 0);
  ctx.lineTo(width * 0.78, height);
  ctx.lineTo(width * 0.18, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Corner terracotta herb pots & creeping ivy accents for botanical atmosphere
  const corners = [
    [28, 28],
    [width - 28, 28],
    [28, height - 28],
    [width - 28, height - 28],
  ];
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.fillStyle = '#3f5a34';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + timeSec * 0.25;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 14, cy + Math.sin(a) * 12, 11, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c86a42';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f4b32';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft animated rain streaks on rainy days
  if (forecast.weather === 'rainy' && !isDusk) {
    ctx.save();
    ctx.strokeStyle = 'rgba(204, 232, 255, 0.32)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 97 + timeSec * 140) % (width + 80)) - 40;
      const ry = ((i * 61 + timeSec * 420) % (height + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawCropSprite(ctx, plot, x, y, w, h, timeSec) {
  if (!plot.cropId) return;
  const crop = CROPS[plot.cropId];
  const stage = getCropStage(plot);
  const cx = x + w * 0.5;
  const cy = y + h * 0.57;
  const sway = Math.sin(timeSec * 2.4 + plot.row * 1.1 + plot.col * 0.7) * (stage >= 2 ? 2.2 : 0.8);

  ctx.save();
  ctx.translate(cx, cy);

  // Stage 0: Seeded furrows
  if (stage === 0) {
    ctx.fillStyle = '#e5cf9c';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.ellipse(dx, 6, 4.2, 2.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8b6d43';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Stage 1: Tender twin cotyledon sprout
  if (stage === 1) {
    ctx.strokeStyle = '#6ec25a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(sway * 0.5, 2, sway, -7);
    ctx.stroke();

    ctx.fillStyle = '#88db67';
    ctx.beginPath();
    ctx.ellipse(sway - 8, -8, 8, 4.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(sway + 8, -8, 8, 4.5, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Stage 2+: Distinct species foliage
  ctx.fillStyle = crop.leafColor;
  const leafScale = stage === 2 ? 0.78 : stage === 3 ? 0.96 : 1.08;
  ctx.save();
  ctx.scale(leafScale, leafScale);

  // Base leaves fan
  const leafAngles = [-0.85, -0.4, 0, 0.4, 0.85];
  for (let i = 0; i < leafAngles.length; i++) {
    const a = leafAngles[i];
    ctx.save();
    ctx.translate(sway * 0.6, 8);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, -16, 7.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stage 3 (Budding) or Stage 4 (Ripe harvestable fruit/blossom)
  if (stage >= 3) {
    const ripe = stage === 4;
    if (ripe) {
      // Soft golden harvest halo
      const glow = ctx.createRadialGradient(sway, -4, 4, sway, -4, 28);
      glow.addColorStop(0, 'rgba(255, 240, 165, 0.55)');
      glow.addColorStop(1, 'rgba(255, 240, 165, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sway, -4, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    if (crop.id === 'sunradish') {
      // Crimson-and-ivory plump radish crown peeking out of soil
      ctx.fillStyle = ripe ? '#e64942' : '#d6786e';
      ctx.beginPath();
      ctx.arc(sway, 8, ripe ? 13 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath();
      ctx.arc(sway, 14, ripe ? 7 : 4, 0, Math.PI);
      ctx.fill();
    } else if (crop.id === 'dewmint') {
      // Dew-kissed bright aqua-emerald herb rosettes + pale blossoms
      const nodes = [[-11, -6], [11, -5], [0, -14]];
      for (const [nx, ny] of nodes) {
        ctx.fillStyle = ripe ? '#63dfc0' : '#4fb89b';
        ctx.beginPath();
        ctx.arc(sway + nx, ny, ripe ? 8.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        if (ripe) {
          ctx.fillStyle = '#ecfff9';
          ctx.beginPath();
          ctx.arc(sway + nx - 2, ny - 2, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (crop.id === 'honeyberry') {
      // Clusters of gleaming amber-gold berries
      const berries = ripe
        ? [[-12, -4], [0, -12], [12, -3], [-6, 4], [7, 5]]
        : [[-9, -6], [9, -5], [0, -11]];
      for (const [bx, by] of berries) {
        ctx.fillStyle = ripe ? '#f5b324' : '#8fbf63';
        ctx.beginPath();
        ctx.arc(sway + bx, by, ripe ? 6.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (ripe) {
          ctx.fillStyle = '#fff7d1';
          ctx.beginPath();
          ctx.arc(sway + bx - 2, by - 2, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (crop.id === 'moonbell') {
      // Arching stem + luminous violet-indigo bell blossoms
      ctx.strokeStyle = '#53a68d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(sway - 6, -12, sway + 6, -20);
      ctx.stroke();

      const bells = ripe ? [[-8, -11], [7, -18]] : [[5, -16]];
      for (const [bx, by] of bells) {
        ctx.fillStyle = ripe ? '#9280ff' : '#6c63a8';
        ctx.beginPath();
        ctx.moveTo(sway + bx, by - 8);
        ctx.lineTo(sway + bx - 8, by + 6);
        ctx.lineTo(sway + bx + 8, by + 6);
        ctx.closePath();
        ctx.fill();
        if (ripe) {
          ctx.fillStyle = '#ffe999';
          ctx.beginPath();
          ctx.arc(sway + bx, by + 6, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (crop.id === 'ember_pumpkin') {
      // Ribbed copper-orange heirloom pumpkin with curling tendril
      ctx.fillStyle = ripe ? '#eb7523' : '#96a844';
      ctx.beginPath();
      ctx.ellipse(sway - 7, 5, ripe ? 11 : 7, ripe ? 12 : 8, 0, 0, Math.PI * 2);
      ctx.ellipse(sway + 7, 5, ripe ? 11 : 7, ripe ? 12 : 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ripe ? '#f78e34' : '#abc04e';
      ctx.beginPath();
      ctx.ellipse(sway, 5, ripe ? 10 : 6.5, ripe ? 13 : 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e6f2d';
      ctx.fillRect(sway - 2.5, -11, 5, 7);
    }
  }

  ctx.restore();
  ctx.restore();
}

function drawPlot(ctx, state, plot, x, y, w, h, isSelected, isHovered, timeSec) {
  ctx.save();

  // Cedar raised-bed shadow & frame
  ctx.fillStyle = 'rgba(24, 30, 18, 0.34)';
  drawRoundedRect(ctx, x + 3, y + 6, w, h, 14);
  ctx.fill();

  const cedarGrad = ctx.createLinearGradient(x, y, x, y + h);
  cedarGrad.addColorStop(0, '#a3683e');
  cedarGrad.addColorStop(1, '#7c4c2a');
  ctx.fillStyle = cedarGrad;
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fill();

  // Active or hover border highlight
  if (isSelected) {
    ctx.strokeStyle = '#ffe680';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (isHovered) {
    ctx.strokeStyle = 'rgba(255, 248, 214, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#5c361c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Soil bed interior: dry warm ochre -> rich dark watered loam
  const pad = 8;
  const sx = x + pad;
  const sy = y + pad;
  const sw = w - pad * 2;
  const sh = h - pad * 2;
  const wet = Math.min(1, plot.moisture / 85);
  const rCol = Math.round(138 - wet * 68);
  const gCol = Math.round(98 - wet * 50);
  const bCol = Math.round(64 - wet * 34);
  ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
  drawRoundedRect(ctx, sx, sy, sw, sh, 9);
  ctx.fill();

  // Tilled furrow lines
  ctx.strokeStyle = `rgba(0, 0, 0, ${0.12 + wet * 0.14})`;
  ctx.lineWidth = 1.5;
  for (let rowLine = 1; rowLine <= 3; rowLine++) {
    const ly = sy + (sh * rowLine) / 4;
    ctx.beginPath();
    ctx.moveTo(sx + 8, ly);
    ctx.lineTo(sx + sw - 8, ly);
    ctx.stroke();
  }

  // Rich fertility flecks
  if (plot.fertility >= 70) {
    ctx.fillStyle = 'rgba(138, 214, 122, 0.42)';
    for (const [fx, fy] of [[0.2, 0.25], [0.78, 0.3], [0.28, 0.75], [0.74, 0.72]]) {
      ctx.beginPath();
      ctx.arc(sx + sw * fx, sy + sh * fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw the crop at its stage
  drawCropSprite(ctx, plot, sx, sy, sw, sh, timeSec);

  // Ready-to-harvest floating pill badge
  if (plot.harvestReady) {
    const bob = Math.sin(timeSec * 4 + plot.col) * 2;
    ctx.fillStyle = '#ffe57f';
    drawRoundedRect(ctx, x + w * 0.5 - 24, y - 8 + bob, 48, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#4e320b';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RIPE!', x + w * 0.5, y + 0.5 + bob);
  }

  // Subtle bottom moisture micro-bar inside the wooden rim
  const barW = sw - 12;
  const barX = sx + 6;
  const barY = y + h - 6.5;
  ctx.fillStyle = 'rgba(20, 14, 10, 0.45)';
  drawRoundedRect(ctx, barX, barY, barW, 3.5, 2);
  ctx.fill();
  ctx.fillStyle = plot.moisture >= 25 ? '#5bc7f7' : '#e08b55';
  drawRoundedRect(ctx, barX, barY, Math.max(2, (barW * plot.moisture) / 100), 3.5, 2);
  ctx.fill();

  ctx.restore();
}

function drawGardener(ctx, state, layout, timeSec) {
  const { gardener, selectedTool } = state;
  const gx = layout.originX + gardener.visualX * (layout.boxW + layout.gap) + layout.boxW * 0.82;
  const gy = layout.originY + gardener.visualY * (layout.boxH + layout.gap) + layout.boxH * 0.46;
  const bob = Math.sin(timeSec * 3.5) * 1.5;

  ctx.save();
  ctx.translate(gx, gy + bob);
  ctx.scale(1.22, 1.22);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 23 - bob, 14, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body & sage gardening apron
  ctx.fillStyle = '#4f7a58';
  drawRoundedRect(ctx, -10, -2, 20, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#e7dcc2';
  drawRoundedRect(ctx, -6, 2, 12, 16, 4);
  ctx.fill();

  // Head
  ctx.fillStyle = '#f2c79d';
  ctx.beginPath();
  ctx.arc(0, -10, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Friendly eyes
  ctx.fillStyle = '#332419';
  ctx.beginPath();
  ctx.arc(-3, -10, 1.3, 0, Math.PI * 2);
  ctx.arc(3, -10, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Woven straw sunhat with terracotta ribbon
  ctx.fillStyle = '#e5be6d';
  ctx.beginPath();
  ctx.ellipse(0, -16, 16, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 9, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#c45b3b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-8.5, -17.5);
  ctx.lineTo(8.5, -17.5);
  ctx.stroke();

  // Active tool held clearly in hand!
  const swing = gardener.swingTimer > 0 ? Math.sin(gardener.swingTimer * 18) * 0.35 : 0;
  ctx.save();
  ctx.translate(-12, 6);
  ctx.rotate(swing);

  if (selectedTool === 'water') {
    // Copper watering can in hand (tilted toward the bed)
    ctx.fillStyle = '#d97b43';
    drawRoundedRect(ctx, -14, -6, 15, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#8b431c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Handle
    ctx.strokeStyle = '#c46530';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-6, -6, 5, Math.PI, 0);
    ctx.stroke();
    // Spout + rose
    ctx.strokeStyle = '#d97b43';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.lineTo(-24, -5);
    ctx.stroke();
    ctx.fillStyle = '#f2c166';
    ctx.beginPath();
    ctx.arc(-25, -6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (selectedTool === 'harvest') {
    // Wicker harvest basket
    ctx.fillStyle = '#c9934c';
    drawRoundedRect(ctx, -15, -4, 15, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#7c5220';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (selectedTool === 'compost') {
    // Rich green compost trowel
    ctx.fillStyle = '#6db86a';
    drawRoundedRect(ctx, -13, -4, 12, 10, 3);
    ctx.fill();
  } else if (selectedTool.startsWith('seed:')) {
    const crop = CROPS[selectedTool.slice(5)];
    // Seed packet in hand colored by crop
    ctx.fillStyle = '#f7eed7';
    drawRoundedRect(ctx, -13, -6, 12, 14, 2);
    ctx.fill();
    ctx.fillStyle = crop ? crop.accent : '#6eb257';
    ctx.beginPath();
    ctx.arc(-7, 1, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Animated water stream arc onto the bed when watering
  if (gardener.waterArc) {
    ctx.strokeStyle = 'rgba(126, 214, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.quadraticCurveTo(-50, 8, -46, 26);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawParticlesAndText(ctx, state, layout) {
  for (const p of state.particles) {
    const px = layout.originX + p.x * (layout.boxW + layout.gap);
    const py = layout.originY + p.y * (layout.boxH + layout.gap);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const f of state.floatingTexts) {
    const fx = layout.originX + f.x * (layout.boxW + layout.gap);
    const fy = layout.originY + f.y * (layout.boxH + layout.gap);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20, 14, 8, 0.75)';
    ctx.fillText(f.text, fx + 1, fy + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
    ctx.restore();
  }
}

function drawPlotInspectorPill(ctx, state, layout, width) {
  const focus = state.hoveredPlot || { row: state.gardener.row, col: state.gardener.col };
  const plot = getPlot(state, focus.row, focus.col);
  if (!plot || state.daySummary || state.marketOpen) return;

  const crop = plot.cropId ? CROPS[plot.cropId] : null;
  const stageName = crop ? STAGE_NAMES[getCropStage(plot)] : 'Empty Bed';
  const text = crop
    ? `${crop.name} · ${stageName} · Moisture ${Math.round(plot.moisture)}% · Soil ${Math.round(plot.fertility)}%`
    : `Empty Raised Bed (${plot.row + 1},${plot.col + 1}) · Moisture ${Math.round(plot.moisture)}% · Soil ${Math.round(plot.fertility)}%`;

  ctx.save();
  ctx.font = '600 12px system-ui, sans-serif';
  const tw = Math.min(width - 40, ctx.measureText(text).width + 28);
  const px = Math.round((width - tw) / 2);
  const py = layout.originY + layout.boardH + 10;
  if (py + 26 <= ctx.canvas.clientHeight) {
    ctx.fillStyle = 'rgba(31, 24, 17, 0.78)';
    drawRoundedRect(ctx, px, py, tw, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#f8f0dc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, py + 12.5);
  }
  ctx.restore();
}

export function renderGardenScene(ctx, state, width, height, timeSec) {
  const forecast = getDayForecast(state.day);
  const isDusk = Boolean(state.daySummary);
  drawGardenBackdrop(ctx, width, height, forecast, timeSec, isDusk);

  const layout = computeBoardLayout(width, height);
  for (const plot of state.plots) {
    const x = layout.originX + plot.col * (layout.boxW + layout.gap);
    const y = layout.originY + plot.row * (layout.boxH + layout.gap);
    const isSelected = plot.row === state.gardener.row && plot.col === state.gardener.col;
    const isHovered =
      state.hoveredPlot && state.hoveredPlot.row === plot.row && state.hoveredPlot.col === plot.col;
    drawPlot(ctx, state, plot, x, y, layout.boxW, layout.boxH, isSelected, isHovered, timeSec);
  }

  drawGardener(ctx, state, layout, timeSec);
  drawParticlesAndText(ctx, state, layout);
  drawPlotInspectorPill(ctx, state, layout, width);
  return layout;
}
