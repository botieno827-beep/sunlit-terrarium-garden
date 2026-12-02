import { CROPS, CROP_ORDER } from './crops.js';
import { SEASON_NAME, SEASON_SCHEDULE, getDayForecast, getMarketMultiplier } from './calendar.js';

function weatherBadgeText(weather) {
  if (weather === 'sunny') return 'Sun';
  if (weather === 'breezy') return 'Air';
  if (weather === 'rainy') return 'Rain';
  return 'Gold';
}

export function renderHud(state, els, handlers) {
  const forecast = getDayForecast(state.day);

  // Top metrics
  els.dayLabel.textContent = `${SEASON_NAME} Day ${state.day}/12`;
  els.weatherLabel.textContent = forecast.event
    ? `${forecast.weatherInfo.label} · ${forecast.event}`
    : forecast.weatherInfo.label;
  els.coinsValue.textContent = `${state.coins}g`;
  els.energyValue.textContent = `${state.energy}/${state.maxEnergy}`;
  els.statusBar.textContent = state.statusMessage;

  // Season calendar strip (all 12 days visible at a glance!)
  els.calendarStrip.innerHTML = SEASON_SCHEDULE.map((item) => {
    const classes = ['cal-day'];
    if (item.day === state.day) classes.push('active');
    else if (item.day < state.day) classes.push('past');
    if (item.event && Object.keys(item.multipliers).length > 0) classes.push('festival');
    if (item.weather === 'rainy') classes.push('rainy');
    const tag = Object.keys(item.multipliers).length > 0 ? 'FAIR' : weatherBadgeText(item.weather);
    return `<div class="${classes.join(' ')}" title="Day ${item.day}: ${item.event || item.weather}">
      <span class="cal-num">D${item.day}</span>
      <span class="cal-tag">${tag}</span>
    </div>`;
  }).join('');

  // Tool dock
  const toolButtons = [
    { id: 'water', key: '1', label: 'Water Can', sub: 'Irrigate' },
    { id: 'harvest', key: '2', label: 'Harvest', sub: 'Pick Ripe' },
    { id: 'compost', key: '3', label: 'Compost', sub: `${state.compostCharges} left` },
  ];

  els.toolsDock.innerHTML = toolButtons
    .map((t) => {
      const active = state.selectedTool === t.id ? 'active' : '';
      return `<button class="dock-btn tool-btn ${active}" data-tool="${t.id}">
        <span class="hotkey">${t.key}</span>
        <span class="btn-main">${t.label}</span>
        <span class="btn-sub">${t.sub}</span>
      </button>`;
    })
    .join('');

  // Seed inventory
  els.seedsDock.innerHTML = CROP_ORDER.map((id, idx) => {
    const crop = CROPS[id];
    const count = state.seeds[id] || 0;
    const toolId = `seed:${id}`;
    const active = state.selectedTool === toolId ? 'active' : '';
    const empty = count === 0 ? 'empty' : '';
    return `<button class="dock-btn seed-btn ${active} ${empty}" data-tool="${toolId}">
      <span class="hotkey">${idx + 4}</span>
      <span class="swatch" style="background:${crop.accent}"></span>
      <span class="btn-main">${crop.shortName} <b>×${count}</b></span>
      <span class="btn-sub">${crop.badge}</span>
    </button>`;
  }).join('');

  // Harvest basket inventory
  const totalHarvestItems = CROP_ORDER.reduce((s, id) => s + (state.harvest[id] || 0), 0);
  const basketValue = CROP_ORDER.reduce((s, id) => {
    const c = state.harvest[id] || 0;
    return s + c * Math.round(CROPS[id].sellPrice * getMarketMultiplier(state.day, id));
  }, 0);

  els.harvestDock.innerHTML =
    CROP_ORDER.map((id) => {
      const crop = CROPS[id];
      const count = state.harvest[id] || 0;
      return `<div class="basket-chip ${count > 0 ? 'has-items' : ''}">
        <span class="swatch" style="background:${crop.accent}"></span>
        <span>${crop.shortName}</span>
        <b>×${count}</b>
      </div>`;
    }).join('') +
    `<button class="sell-all-btn" data-action="sell-all" ${totalHarvestItems === 0 ? 'disabled' : ''}>
      Sell Basket (+${basketValue}g)
    </button>`;

  // Market & Almanac drawer
  els.marketDrawer.classList.toggle('open', Boolean(state.marketOpen));
  els.marketBtn.classList.toggle('active', Boolean(state.marketOpen));
  if (state.marketOpen) {
    els.marketBody.innerHTML = `
      <div class="market-section-title">Seeds & Soil Schedule</div>
      ${CROP_ORDER.map((id) => {
        const crop = CROPS[id];
        const mult = getMarketMultiplier(state.day, id);
        const liveSell = Math.round(crop.sellPrice * mult);
        const harvested = state.harvest[id] || 0;
        const fairTag = mult > 1 ? `<span class="fair-pill">${mult}× FAIR</span>` : '';
        return `<div class="market-row">
          <div class="market-info">
            <div class="market-name">
              <span class="swatch" style="background:${crop.accent}"></span>
              <b>${crop.name}</b> ${fairTag}
            </div>
            <div class="market-note">${crop.note}</div>
          </div>
          <div class="market-actions">
            <button class="mkt-btn" data-buy="${id}">Buy Seed (${crop.seedCost}g)</button>
            <button class="mkt-btn sell" data-sell="${id}" ${harvested === 0 ? 'disabled' : ''}>
              Sell ×${harvested} (${liveSell}g ea)
            </button>
          </div>
        </div>`;
      }).join('')}
      <div class="market-row compost-row">
        <div class="market-info">
          <div class="market-name"><b>Rich Garden Compost (+28% Soil)</b></div>
          <div class="market-note">Fertile soil (>=78%) boosts daily crop growth by +25%.</div>
        </div>
        <div class="market-actions">
          <button class="mkt-btn" data-buy-compost="1">Buy ×2 (12g)</button>
        </div>
      </div>
    `;
  }

  // Day-End Summary overlay
  els.dayModal.classList.toggle('open', Boolean(state.daySummary));
  if (state.daySummary) {
    const sum = state.daySummary;
    els.dayModalCard.innerHTML = `
      <div class="modal-kicker">${SEASON_NAME} Nightfall</div>
      <h2>Day ${sum.completedDay} Complete</h2>
      <p class="modal-sub">Weather today was <b>${sum.weatherLabel}</b>.</p>
      <div class="summary-grid">
        <div class="summary-stat"><span>Crops Grown</span><b>${sum.grownCount}</b></div>
        <div class="summary-stat"><span>Newly Ripe</span><b>${sum.ripenedCount}</b></div>
        <div class="summary-stat"><span>Avg Moisture</span><b>${sum.avgMoisture}%</b></div>
        <div class="summary-stat"><span>Avg Fertility</span><b>${sum.avgFertility}%</b></div>
        <div class="summary-stat"><span>Dry Stalled</span><b>${sum.stalledDry}</b></div>
        <div class="summary-stat"><span>Treasury</span><b>${sum.coins}g</b></div>
      </div>
      <div class="forecast-banner">
        ${
          sum.isSeasonEnd
            ? `<b>Spring Season Complete!</b> Final Treasury: <b>${sum.coins}g</b> (${sum.totalEarned}g earned from harvests).`
            : `Tomorrow (Day ${sum.nextDay}): <b>${sum.tomorrowWeather}</b>${
                sum.tomorrowEvent ? ` — <b>${sum.tomorrowEvent}</b>` : ''
              }`
        }
      </div>
      <button class="primary-btn" id="nextDayBtn">
        ${sum.isSeasonEnd ? 'Return to Spring Garden' : `Begin Day ${sum.nextDay} (Enter)`}
      </button>
    `;
    const nextBtn = els.dayModalCard.querySelector('#nextDayBtn');
    if (nextBtn) nextBtn.onclick = handlers.onStartNextDay;
  }
}
