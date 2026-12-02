import { CROP_ORDER } from './crops.js';
import { GRID_COLS, GRID_ROWS, moveGardener, selectTool } from './garden.js';
import { computeBoardLayout } from './renderer.js';

function hitTestPlot(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const layout = computeBoardLayout(rect.width, rect.height);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const px = layout.originX + c * (layout.boxW + layout.gap);
      const py = layout.originY + r * (layout.boxH + layout.gap);
      if (x >= px && x <= px + layout.boxW && y >= py && y <= py + layout.boxH) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function bindGardenControls(canvas, state, els, handlers) {
  canvas.addEventListener('mousemove', (e) => {
    state.hoveredPlot = hitTestPlot(canvas, e.clientX, e.clientY);
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoveredPlot = null;
  });

  canvas.addEventListener('click', (e) => {
    const hit = hitTestPlot(canvas, e.clientX, e.clientY);
    if (hit) {
      handlers.onPlotAction(hit.row, hit.col);
    }
  });

  document.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;
    if (target.dataset.tool) {
      selectTool(state, target.dataset.tool);
      handlers.onRefresh();
    } else if (target.dataset.action === 'sell-all') {
      handlers.onSellHarvest(null);
    } else if (target.dataset.buy) {
      handlers.onBuySeed(target.dataset.buy);
    } else if (target.dataset.buyCompost) {
      handlers.onBuyCompost();
    } else if (target.dataset.sell) {
      handlers.onSellHarvest(target.dataset.sell);
    }
  });

  els.endDayBtn.addEventListener('click', handlers.onEndDay);
  els.marketBtn.addEventListener('click', handlers.onToggleMarket);
  els.closeMarketBtn.addEventListener('click', handlers.onToggleMarket);

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (state.daySummary) {
      if (key === 'enter' || key === ' ') {
        e.preventDefault();
        handlers.onStartNextDay();
      }
      return;
    }

    if (key === 'arrowup' || key === 'w') {
      e.preventDefault();
      moveGardener(state, -1, 0);
      handlers.onRefresh();
    } else if (key === 'arrowdown' || key === 's') {
      e.preventDefault();
      moveGardener(state, 1, 0);
      handlers.onRefresh();
    } else if (key === 'arrowleft' || key === 'a') {
      e.preventDefault();
      moveGardener(state, 0, -1);
      handlers.onRefresh();
    } else if (key === 'arrowright' || key === 'd') {
      e.preventDefault();
      moveGardener(state, 0, 1);
      handlers.onRefresh();
    } else if (key === ' ' || key === 'enter') {
      e.preventDefault();
      handlers.onPlotAction(state.gardener.row, state.gardener.col);
    } else if (key === '1') {
      selectTool(state, 'water');
      handlers.onRefresh();
    } else if (key === '2') {
      selectTool(state, 'harvest');
      handlers.onRefresh();
    } else if (key === '3') {
      selectTool(state, 'compost');
      handlers.onRefresh();
    } else if (key >= '4' && key <= '8') {
      const cropId = CROP_ORDER[Number(key) - 4];
      if (cropId) {
        selectTool(state, `seed:${cropId}`);
        handlers.onRefresh();
      }
    } else if (key === 'e') {
      handlers.onEndDay();
    } else if (key === 'm') {
      handlers.onToggleMarket();
    }
  });
}
