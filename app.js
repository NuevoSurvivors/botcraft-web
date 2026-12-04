const SUPABASE_URL = 'https://ayyvtttenzaoqgnvvrna.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF5eXZ0dHRlbnphb3FnbnZ2cm5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDQ5MjcsImV4cCI6MjExMTk4MDkyN30.6DkltFm80KsUO5nnLDiq9ZDmKW9awt2cCi9tfvf3nI4';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Elementos UI
const authScreen = document.getElementById('auth-screen');
const gameScreen = document.getElementById('game-screen');
const authMsg = document.getElementById('auth-msg');
const profileMsg = document.getElementById('profile-msg');

// Registro
document.getElementById('btn-register').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  authMsg.textContent = 'Creando cuenta...';

  const { error } = await supabaseClient.auth.signUp({ email, password });
  if (error) {
    authMsg.textContent = 'Error: ' + error.message;
  } else {
    authMsg.textContent = '¡Cuenta creada! Iniciando sesión...';
    checkUser();
  }
});

// Login
document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  authMsg.textContent = 'Entrando...';

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    authMsg.textContent = 'Error: ' + error.message;
  } else {
    checkUser();
  }
});

// Cerrar sesión
document.getElementById('btn-logout').addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  location.reload();
});

// Cambio de pestañas
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.remove('hidden');
  });
});

// Guardar billetera Polygon en el perfil
document.getElementById('btn-save-wallet').addEventListener('click', async () => {
  const wallet = document.getElementById('profile-wallet').value.trim();
  if (!wallet.startsWith('0x') || wallet.length !== 42) {
    profileMsg.textContent = '❌ Dirección inválida. Debe empezar por 0x y tener 42 caracteres.';
    return;
  }

  const { data: { user } } = await supabaseClient.auth.getUser();
  const { error } = await supabaseClient
    .from('profiles')
    .update({ polygon_wallet: wallet })
    .eq('id', user.id);

  if (error) {
    profileMsg.textContent = 'Error al guardar: ' + error.message;
  } else {
    profileMsg.textContent = '✅ ¡Billetera Polygon guardada correctamente!';
    document.getElementById('ui-saved-wallet').textContent = wallet;
  }
});

// Cargar datos del jugador
async function checkUser() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) {
    authScreen.classList.remove('hidden');
    gameScreen.classList.add('hidden');
    return;
  }

  authScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');

  // Obtener perfil
  const { data: profile } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile) {
    document.getElementById('ui-username').textContent = profile.username;
    document.getElementById('ui-scrap').textContent = profile.scrap;
    document.getElementById('ui-volts').textContent = Number(profile.volts).toFixed(2);
    document.getElementById('profile-email').value = profile.email;
    document.getElementById('profile-wallet').value = profile.polygon_wallet || '';
    document.getElementById('ui-saved-wallet').textContent = profile.polygon_wallet || 'No configurada (ve a Mi Perfil)';
  }

  // Obtener inventario
  const { data: inv } = await supabaseClient
    .from('inventory')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (inv) {
    document.getElementById('inv-scrap').textContent = inv.raw_scrap;
    document.getElementById('inv-solar').textContent = inv.solar_energy;
    document.getElementById('inv-screws').textContent = inv.screws;
    document.getElementById('inv-batteries').textContent = inv.batteries;
    document.getElementById('inv-microchips').textContent = inv.microchips;
  }
}

checkUser();
