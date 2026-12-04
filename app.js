 // Estado inicial del juego (Guardado en localStorage)
const DEFAULT_STATE = {
  username: '',
  polygon_wallet: '',
  scrap: 100,
  volts: 10.00, // Saldo inicial de prueba
  inv: {
    raw_scrap: 10,
    solar_energy: 10,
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
    { id: 1, seller: 'RoboTrader99', item: 'screws', qty: 5, price: 2.5 },
    { id: 2, seller: 'CyberMiner', item: 'batteries', qty: 2, price: 4.0 },
    { id: 3, seller: 'MechKing', item: 'microchips', qty: 1, price: 8.5 }
  ]
};

let state = JSON.parse(localStorage.getItem('botcraft_save')) || null;

function saveState() {
  localStorage.setItem('botcraft_save', JSON.stringify(state));
  renderUI();
}

// Inicio rápido
document.getElementById('btn-start').addEventListener('click', () => {
  const name = document.getElementById('username-input').value.trim();
  if (!name) {
    document.getElementById('auth-msg').textContent = 'Escribe un nombre para entrar.';
    return;
  }
  state = { ...DEFAULT_STATE, username: name };
  saveState();
  initGame();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  if (confirm('¿Seguro que quieres reiniciar tu partida local?')) {
    localStorage.removeItem('botcraft_save');
    location.reload();
  }
});

// Pestañas
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.remove('hidden');
  });
});

// Recolección manual y mejora de robots
function collectManual(type) {
  state.inv[type] += 1;
  state.scrap += 1;
  saveState();
}

function upgradeBot(type) {
  const lvlKey = type === 'scrap' ? 'scrapLvl' : 'solarLvl';
  const cost = state.bots[lvlKey] * 50;
  if (state.scrap >= cost) {
    state.scrap -= cost;
    state.bots[lvlKey] += 1;
    saveState();
  } else {
    alert('No tienes suficiente Chatarra (⚙️).');
  }
}

// Crafteo
function craftItem(item) {
  const msg = document.getElementById('craft-msg');
  if (item === 'screws') {
    if (state.inv.raw_scrap >= 5 && state.inv.solar_energy >= 2) {
      state.inv.raw_scrap -= 5;
      state.inv.solar_energy -= 2;
      state.inv.screws += 1;
      msg.textContent = '✅ ¡Tornillo fabricado!';
    } else msg.textContent = '❌ Faltan materiales (5 Chatarra Bruta + 2 Energía).';
  } else if (item === 'batteries') {
    if (state.inv.solar_energy >= 10 && state.inv.screws >= 3) {
      state.inv.solar_energy -= 10;
      state.inv.screws -= 3;
      state.inv.batteries += 1;
      msg.textContent = '✅ ¡Batería fabricada!';
    } else msg.textContent = '❌ Faltan materiales (10 Energía + 3 Tornillos).';
  } else if (item === 'microchips') {
    if (state.inv.screws >= 5 && state.inv.batteries >= 2) {
      state.inv.screws -= 5;
      state.inv.batteries -= 2;
      state.inv.microchips += 1;
      msg.textContent = '✅ ¡Microchip fabricado!';
    } else msg.textContent = '❌ Faltan materiales (5 Tornillos + 2 Baterías).';
  }
  saveState();
}

// Mercado P2P
const ITEM_NAMES = { screws: '🪛 Tornillos', batteries: '🔋 Baterías', microchips: '💾 Microchips' };

function createP2POrder() {
  const item = document.getElementById('sell-item').value;
  const qty = parseInt(document.getElementById('sell-qty').value);
  const price = parseFloat(document.getElementById('sell-price').value);
  const msg = document.getElementById('market-msg');

  if (qty <= 0 || price <= 0 || state.inv[item] < qty) {
    msg.textContent = '❌ Cantidad inválida o no tienes suficientes piezas.';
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
  msg.textContent = '✅ Oferta publicada en el Mercado P2P.';
  saveState();
}

function buyP2POrder(id) {
  const idx = state.marketOrders.findIndex(o => o.id === id);
  if (idx === -1) return;
  const order = state.marketOrders[idx];
  const msg = document.getElementById('market-msg');

  if (order.seller === state.username) {
    // Cancelar propia orden
    state.inv[order.item] += order.qty;
    state.marketOrders.splice(idx, 1);
    msg.textContent = '↩️ Orden cancelada y piezas devueltas.';
  } else {
    if (state.volts < order.price) {
      msg.textContent = '❌ No tienes suficientes Voltios.';
      return;
    }
    state.volts -= order.price;
    state.inv[order.item] += order.qty;
    state.marketOrders.splice(idx, 1);
    msg.textContent = `✅ Compraste ${order.qty}x ${ITEM_NAMES[order.item]} por ${order.price} Voltios.`;
  }
  saveState();
}

// Perfil y Billetera Polygon
document.getElementById('btn-save-wallet').addEventListener('click', () => {
  const wallet = document.getElementById('profile-wallet').value.trim();
  const msg = document.getElementById('profile-msg');
  if (!wallet.startsWith('0x') || wallet.length !== 42) {
    msg.textContent = '❌ Dirección inválida. Debe empezar por 0x y tener 42 caracteres.';
    return;
  }
  state.polygon_wallet = wallet;
  msg.textContent = '✅ ¡Billetera Polygon guardada en tu perfil!';
  saveState();
});

// Verificación de TX (Simulación lista para conectar a API Polygon / D1)
function verifyDepositTX() {
  const tx = document.getElementById('deposit-tx').value.trim();
  const amount = parseFloat(document.getElementById('deposit-amount').value);
  const msg = document.getElementById('wallet-msg');

  if (!tx.startsWith('0x') || tx.length < 20 || isNaN(amount) || amount <= 0) {
    msg.textContent = '❌ Ingresa un TX Hash válido (0x...) y un monto mayor a 0.';
    return;
  }
  if (state.usedTX.includes(tx)) {
    msg.textContent = '❌ Este TX Hash ya fue reclamado anteriormente.';
    return;
  }

  state.usedTX.push(tx);
  const voltsAdded = amount * 100;
  state.volts += voltsAdded;
  msg.textContent = `✅ TX verificado. Se acreditaron +${voltsAdded.toFixed(2)} Voltios.`;
  document.getElementById('deposit-tx').value = '';
  saveState();
}

function requestWithdraw() {
  const volts = parseFloat(document.getElementById('withdraw-volts').value);
  const msg = document.getElementById('wallet-msg');

  if (!state.polygon_wallet) {
    msg.textContent = '❌ Primero guarda tu billetera Polygon en la pestaña Mi Perfil.';
    return;
  }
  if (isNaN(volts) || volts < 500 || volts > state.volts) {
    msg.textContent = '❌ Mínimo 500 Voltios (5 USDT) o saldo insuficiente.';
    return;
  }

  state.volts -= volts;
  const usdt = (volts / 100).toFixed(2);
  msg.textContent = `✅ Solicitud de retiro por ${usdt} USDT enviada a ${state.polygon_wallet}.`;
  saveState();
}

// Renderizar interfaz
function renderUI() {
  if (!state) return;
  document.getElementById('ui-username').textContent = `(${state.username})`;
  document.getElementById('ui-scrap').textContent = Math.floor(state.scrap);
  document.getElementById('ui-volts').textContent = state.volts.toFixed(2);

  document.getElementById('inv-raw_scrap').textContent = state.inv.raw_scrap;
  document.getElementById('inv-solar_energy').textContent = state.inv.solar_energy;
  document.getElementById('inv-screws').textContent = state.inv.screws;
  document.getElementById('inv-batteries').textContent = state.inv.batteries;
  document.getElementById('inv-microchips').textContent = state.inv.microchips;

  document.getElementById('bot-scrap-lvl').textContent = state.bots.scrapLvl;
  document.getElementById('bot-scrap-rate').textContent = state.bots.scrapLvl;
  document.getElementById('bot-scrap-cost').textContent = state.bots.scrapLvl * 50;

  document.getElementById('bot-solar-lvl').textContent = state.bots.solarLvl;
  document.getElementById('bot-solar-rate').textContent = state.bots.solarLvl;
  document.getElementById('bot-solar-cost').textContent = state.bots.solarLvl * 50;

  document.getElementById('profile-username').value = state.username;
  document.getElementById('profile-wallet').value = state.polygon_wallet;
  document.getElementById('ui-saved-wallet').textContent = state.polygon_wallet || 'No configurada (ve a Mi Perfil)';

  const ordersContainer = document.getElementById('p2p-orders-list');
  ordersContainer.innerHTML = state.marketOrders.map(o => `
    <div class="order-row">
      <div>
        <strong>${o.qty}x ${ITEM_NAMES[o.item]}</strong> — <span class="hint">Vendedor: ${o.seller}</span>
      </div>
      <button class="btn small ${o.seller === state.username ? 'danger' : 'primary'}" onclick="buyP2POrder(${o.id})">
        ${o.seller === state.username ? 'Cancelar' : `Comprar (${o.price} ⚡)`}
      </button>
    </div>
  `).join('');
}

function initGame() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  renderUI();

  // Producción automática cada segundo
  setInterval(() => {
    state.inv.raw_scrap += state.bots.scrapLvl;
    state.inv.solar_energy += state.bots.solarLvl;
    saveState();
  }, 1000);
}

if (state && state.username) {
  initGame();
}
