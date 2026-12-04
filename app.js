 const DEFAULT_STATE = {
  username: '',
  polygon_wallet: '',
  level: 1,
  xp: 0,
  scrap: 120,
  volts: 10.00,
  masterpiece: 0,
  unlocked: {
    scrap: true,
    solar: false,
    screws: true,
    batteries: false,
    microchips: false
  },
  inv: {
    raw_scrap: 10,
    solar_energy: 5,
    screws: 0,
    batteries: 0,
    microchips: 0
  },
  bots: {
    scrapLvl: 1,
    solarLvl: 1
  },
  usedTX: [],
  marketOrders: [
    { id: 1, seller: 'BotMaster_01', item: 'solar_energy', qty: 10, price: 1.5 },
    { id: 2, seller: 'RoboTrader', item: 'screws', qty: 5, price: 2.5 },
    { id: 3, seller: 'CyberForge', item: 'batteries', qty: 2, price: 4.5 }
  ]
};

let state = JSON.parse(localStorage.getItem('botcraft_cw_save')) || null;
let cycleTick = 0;

function saveState() {
  localStorage.setItem('botcraft_cw_save', JSON.stringify(state));
  renderUI();
}

function showToast(text) {
  const toast = document.getElementById('toast-msg');
  toast.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function addXP(amount) {
  state.xp += amount;
  const needed = state.level * 100;
  if (state.xp >= needed) {
    state.xp -= needed;
    state.level += 1;
    state.scrap += state.level * 50;
    showToast(`🎉 ¡Subiste a Nivel ${state.level}! +${state.level * 50} ⚙️`);
  }
}

// Inicio
document.getElementById('btn-start').addEventListener('click', () => {
  const name = document.getElementById('username-input').value.trim();
  if (!name) {
    document.getElementById('auth-msg').textContent = 'Escribe un nombre para tu operador.';
    return;
  }
  state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  state.username = name;
  saveState();
  initGame();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  if (confirm('¿Reiniciar tu fábrica local desde cero?')) {
    localStorage.removeItem('botcraft_cw_save');
    location.reload();
  }
});

// Modales
function openModal(id) {
  closeModals();
  document.getElementById(id).classList.remove('hidden');
}
function closeModals() {
  document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
}

// Desbloquear Parcelas
function unlockPlot(plotKey, reqLevel, cost) {
  if (state.level < reqLevel) {
    showToast(`🔒 Necesitas Nivel ${reqLevel} para desbloquear esta zona.`);
    return;
  }
  if (state.scrap < cost) {
    showToast(`❌ Necesitas ${cost} ⚙️ Chatarra.`);
    return;
  }
  state.scrap -= cost;
  state.unlocked[plotKey] = true;
  addXP(40);
  showToast('🔓 ¡Nueva parcela desbloqueada!');
  saveState();
}

// Recolección Manual
function manualAction(type) {
  if (type === 'scrap') {
    state.inv.raw_scrap += 1;
    state.scrap += 2;
    addXP(5);
  } else if (type === 'solar' && state.unlocked.solar) {
    state.inv.solar_energy += 1;
    addXP(8);
  }
  saveState();
}

// Mejorar Extractores
function upgradePlot(type) {
  const key = type === 'scrap' ? 'scrapLvl' : 'solarLvl';
  const baseCost = type === 'scrap' ? 50 : 80;
  const cost = state.bots[key] * baseCost;

  if (state.scrap < cost) {
    showToast(`❌ Faltan ⚙️ (Cuesta ${cost} ⚙️)`);
    return;
  }
  state.scrap -= cost;
  state.bots[key] += 1;
  addXP(25);
  showToast(`⬆️ ¡Extractor mejorado a Nv.${state.bots[key]}!`);
  saveState();
}

// Crafteo en Talleres
function craftItem(item) {
  if (item === 'screws') {
    if (state.inv.raw_scrap >= 5 && state.scrap >= 2) {
      state.inv.raw_scrap -= 5;
      state.scrap -= 2;
      state.inv.screws += 1;
      addXP(15);
      showToast('🪛 ¡Tornillo fabricado! (+15 XP)');
    } else showToast('❌ Requiere 5 🔩 y 2 ⚙️');
  } else if (item === 'batteries') {
    if (state.inv.solar_energy >= 8 && state.inv.screws >= 3) {
      state.inv.solar_energy -= 8;
      state.inv.screws -= 3;
      state.inv.batteries += 1;
      addXP(30);
      showToast('🔋 ¡Batería ensamblada! (+30 XP)');
    } else showToast('❌ Requiere 8 ☀️ y 3 🪛');
  } else if (item === 'microchips') {
    if (state.inv.screws >= 5 && state.inv.batteries >= 2) {
      state.inv.screws -= 5;
      state.inv.batteries -= 2;
      state.inv.microchips += 1;
      addXP(60);
      showToast('💾 ¡Microchip creado! (+60 XP)');
    } else showToast('❌ Requiere 5 🪛 y 2 🔋');
  }
  saveState();
}
// Proyecto Masterpiece (Mega-Autómata)
function contributeMasterpiece() {
  if (state.inv.microchips < 1) {
    showToast('❌ Necesitas 1 💾 Microchip para aportar al proyecto.');
    return;
  }
  state.inv.microchips -= 1;
  state.masterpiece += 1;
  addXP(50);

  if (state.masterpiece >= 20) {
    state.masterpiece = 0;
    state.volts += 15.00;
    showToast('🚀 ¡Mega-Autómata completado! Ganaste +15.00 ⚡ Voltios');
  } else {
    showToast(`🚀 ¡Aporte enviado! (${state.masterpiece}/20)`);
  }
  saveState();
}

// Mercado P2P
const ITEM_LABELS = {
  raw_scrap: '🔩 Chatarra Bruta',
  solar_energy: '☀️ Energía Solar',
  screws: '🪛 Tornillos',
  batteries: '🔋 Baterías',
  microchips: '💾 Microchips'
};

function createP2POrder() {
  const item = document.getElementById('sell-item').value;
  const qty = parseInt(document.getElementById('sell-qty').value);
  const price = parseFloat(document.getElementById('sell-price').value);

  if (isNaN(qty) || qty <= 0 || isNaN(price) || price <= 0 || state.inv[item] < qty) {
    showToast('❌ Cantidad inválida o materiales insuficientes.');
    return;
  }
  state.inv[item] -= qty;
  state.marketOrders.unshift({
    id: Date.now(),
    seller: state.username,
    item,
    qty,
    price
  });
  showToast('✅ Oferta publicada en Mercado P2P');
  saveState();
}

function buyP2POrder(id) {
  const idx = state.marketOrders.findIndex(o => o.id === id);
  if (idx === -1) return;
  const order = state.marketOrders[idx];

  if (order.seller === state.username) {
    state.inv[order.item] += order.qty;
    state.marketOrders.splice(idx, 1);
    showToast('↩️ Orden cancelada.');
  } else {
    if (state.volts < order.price) {
      showToast('❌ No tienes suficientes Voltios.');
      return;
    }
    state.volts -= order.price;
    state.inv[order.item] += order.qty;
    state.marketOrders.splice(idx, 1);
    showToast(`✅ Compraste ${order.qty}x ${ITEM_LABELS[order.item]}`);
  }
  saveState();
}

// Perfil y Billetera Polygon
document.getElementById('btn-save-wallet').addEventListener('click', () => {
  const wallet = document.getElementById('profile-wallet').value.trim();
  if (!wallet.startsWith('0x') || wallet.length !== 42) {
    showToast('❌ Billetera inválida (debe iniciar con 0x y tener 42 caracteres).');
    return;
  }
  state.polygon_wallet = wallet;
  showToast('✅ Billetera Polygon guardada en tu perfil.');
  saveState();
});

function verifyDepositTX() {
  const tx = document.getElementById('deposit-tx').value.trim();
  const amount = parseFloat(document.getElementById('deposit-amount').value);

  if (!tx.startsWith('0x') || tx.length < 20 || isNaN(amount) || amount <= 0) {
    showToast('❌ Ingresa un TX Hash válido y un monto mayor a 0.');
    return;
  }
  if (state.usedTX.includes(tx)) {
    showToast('❌ Este TX Hash ya fue utilizado.');
    return;
  }
  state.usedTX.push(tx);
  const volts = amount * 100;
  state.volts += volts;
  document.getElementById('deposit-tx').value = '';
  showToast(`✅ Depósito acreditado: +${volts.toFixed(2)} ⚡`);
  saveState();
}

function requestWithdraw() {
  const volts = parseFloat(document.getElementById('withdraw-volts').value);
  if (!state.polygon_wallet) {
    showToast('❌ Guarda tu billetera Polygon en Mi Perfil primero.');
    return;
  }
  if (isNaN(volts) || volts < 500 || volts > state.volts) {
    showToast('❌ Mínimo 500 Voltios o saldo insuficiente.');
    return;
  }
  state.volts -= volts;
  showToast(`✅ Retiro de ${(volts / 100).toFixed(2)} USDT enviado a tu billetera.`);
  saveState();
}

// Renderizar Pantalla
function renderUI() {
  if (!state) return;

  document.getElementById('ui-username').textContent = state.username;
  document.getElementById('ui-level').textContent = state.level;
  const xpNeeded = state.level * 100;
  document.getElementById('ui-xp-text').textContent = `${state.xp}/${xpNeeded} XP`;
  document.getElementById('ui-xp-fill').style.width = `${Math.min(100, (state.xp / xpNeeded) * 100)}%`;

  document.getElementById('ui-scrap').textContent = Math.floor(state.scrap);
  document.getElementById('ui-volts').textContent = state.volts.toFixed(2);

  document.getElementById('inv-raw_scrap').textContent = state.inv.raw_scrap;
  document.getElementById('inv-solar_energy').textContent = state.inv.solar_energy;
  document.getElementById('inv-screws').textContent = state.inv.screws;
  document.getElementById('inv-batteries').textContent = state.inv.batteries;
  document.getElementById('inv-microchips').textContent = state.inv.microchips;

  document.getElementById('mp-progress').textContent = state.masterpiece;
  document.getElementById('mp-fill').style.width = `${(state.masterpiece / 20) * 100}%`;

  ['solar', 'batteries', 'microchips'].forEach(key => {
    const plot = document.getElementById(`plot-${key}`);
    const lock = document.getElementById(`lock-${key}`);
    if (state.unlocked[key]) {
      plot.classList.remove('locked');
      plot.classList.add('unlocked');
      lock.classList.add('hidden');
    }
  });

  document.getElementById('lvl-scrap').textContent = state.bots.scrapLvl;
  document.getElementById('rate-scrap').textContent = state.bots.scrapLvl;
  document.getElementById('cost-scrap').textContent = state.bots.scrapLvl * 50;

  document.getElementById('lvl-solar').textContent = state.bots.solarLvl;
  document.getElementById('rate-solar').textContent = state.bots.solarLvl;
  document.getElementById('cost-solar').textContent = state.bots.solarLvl * 80;

  document.getElementById('profile-username').value = state.username;
  document.getElementById('profile-wallet').value = state.polygon_wallet;
  document.getElementById('ui-saved-wallet').textContent = state.polygon_wallet || 'No configurada (ve a Mi Perfil)';

  const list = document.getElementById('p2p-orders-list');
  list.innerHTML = state.marketOrders.map(o => `
    <div class="order-row">
      <div>
        <strong>${o.qty}x ${ITEM_LABELS[o.item]}</strong><br/>
        <span class="hint">Vendedor: ${o.seller}</span>
      </div>
      <button class="btn small ${o.seller === state.username ? 'danger' : 'primary'}" onclick="buyP2POrder(${o.id})">
        ${o.seller === state.username ? 'Cancelar' : `${o.price} ⚡`}
      </button>
    </div>
  `).join('');
}

function initGame() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  renderUI();

  setInterval(() => {
    cycleTick += 25;
    document.getElementById('prog-scrap').style.width = `${cycleTick}%`;
    if (state.unlocked.solar) {
      document.getElementById('prog-solar').style.width = `${cycleTick}%`;
    }

    if (cycleTick >= 100) {
      cycleTick = 0;
      state.inv.raw_scrap += state.bots.scrapLvl;
      if (state.unlocked.solar) {
        state.inv.solar_energy += state.bots.solarLvl;
      }
      saveState();
    }
  }, 1000);
}

if (state && state.username) {
  initGame();
}
