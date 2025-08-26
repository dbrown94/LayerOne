// ===== Config =====
const USE_MOCK = true; // flip to false when your API is live
const API_ORIGIN = location.origin.includes('localhost')
  ? 'http://localhost:8081'
  : location.origin;
const API = `${API_ORIGIN}/api`;

// ===== Helpers =====
const $ = (id) => document.getElementById(id);
const fmt = (cents) => `$${(cents/100).toFixed(2)}`;
const jget = async (path) => {
  const r = await fetch(`${API}${path}`, { credentials: 'omit' });
  if (!r.ok) throw new Error(`${path} -> ${r.status}`);
  return r.json();
};

// --- Pickup time helpers ---
function toInputLocal(dt){
  // Returns "YYYY-MM-DDTHH:MM" in local time for <input type="datetime-local">
  const pad = (n)=>`${n}`.padStart(2,'0');
  const y = dt.getFullYear();
  const m = pad(dt.getMonth()+1);
  const d = pad(dt.getDate());
  const hh = pad(dt.getHours());
  const mm = pad(dt.getMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
}
function roundTo5Minutes(dt){
  const ms = 5 * 60 * 1000;
  return new Date(Math.ceil(dt.getTime() / ms) * ms);
}
function defaultPickupInputValue(minFromNow=20){
  const d = new Date(Date.now() + minFromNow*60000);
  return toInputLocal(roundTo5Minutes(d));
}
function addMinutesToInput(value, addMin){
  const d = value ? new Date(value) : new Date();
  d.setMinutes(d.getMinutes() + addMin);
  return toInputLocal(roundTo5Minutes(d));
}

// ===== Mock Data =====
const MOCK = {
  trial: true,
  venue: {
    name: "",
    kind: "restaurant",
    phone: "6155551234",
    instagram: "",
    logo_url: "",
  },
  menu: {
    sections: [
      {
        title: "Entrees",
        items: [
          {
            id: "fish-basket",
            name: "Fish Basket",
            description: "Two (2) fillets, French fries, one (1) hushpuppy.",
            price_cents: 1425,
            image_url: "../images/fish basket.PNG"
          },
          {
            id: "fish-dinner",
            name: "Fish Dinner",
            description: "Two (2) fillets, French fries, Reunion salad, pinto beans, two (2) hushpuppies.",
            price_cents: 1695,
            image_url: "../IMAGES/Fish dinner.PNG"
          },
          {
            id: "loaded-fish-tacos",
            name: "Loaded Fish Tacos",
            description: "Two (2) flour tortillas filled with fried fish, house tartar sauce, Reunion salad, shredded lettuce.",
            price_cents: 1350,
            image_url: "../IMAGES/loaded fish tacos.PNG"
          },
          {
            id: "fish-sandwich",
            name: "Fish Sandwich",
            description: "Steamed hoagie roll with fried fish fillet, house tartar sauce, shredded lettuce.",
            price_cents: 1325,
            image_url: "../images/fish tacos.PNG"
          },
          {
            id: "two-fish-fillet",
            name: "Two Fish Fillet",
            description: "A single fish fillet (gluten free).",
            price_cents: 1100,
            image_url: "../images/two fish fillet.PNG"
          },
          {
            id: "chicken-strip-basket",
            name: "Chicken Strip Basket",
            description: "3 fried chicken strips, French fries.",
            price_cents: 1325,
            image_url: "../images/chicken strip basket.PNG"
          },
          {
            id: "combo-basket",
            name: "Combo Basket",
            description: "Single fish fillet, two fried chicken strips, French fries, one hushpuppy.",
            price_cents: 1425,
            image_url: "../images/bob's fish.PNG"
          }
        ]
      },
      {
        title: "Sides/Apps",
        items: [
          {
            id: "hushpuppies-3",
            name: "Hush Puppies (3pcs)",
            description: "Three hush puppies to an order.",
            price_cents: 175,
            image_url: "../images/hush puppies.PNG"
          },
          {
            id: "fries",
            name: "French Fries",
            description: "1/4 seasoned fries.",
            price_cents: 475,
            image_url: "/images/french fries.PNG"
          },
          {
            id: "pinto-beans",
            name: "Pinto Beans",
            description: "8oz of our spicy pinto beans.",
            price_cents: 450,
            image_url: "../images/pinto beans.PNG"
          },
          {
            id: "reunion-salad",
            name: "Reunion Salad",
            description: "8oz diced tomatoes, bell peppers, onions — marinated overnight in our vinegar-based blend.",
            price_cents: 450,
            image_url: "../images/reunion salad.PNG"
          }
        ]
      },
      {
        title: "Dessert",
        items: [
          {
            id: "banana-pudding",
            name: "Banana Pudding",
            description: "Our homemade family recipe.",
            price_cents: 500,
            image_url: "../images/banana pudding.PNG"
          }
        ]
      },
      {
        title: "Drinks",
        items: [
          {
            id: "coke",
            name: "Coke",
            description: "12oz",
            price_cents: 250,
            image_url: "../images/coke.PNG"
          },
          {
            id: "diet-coke",
            name: "Diet Coke",
            description: "12oz",
            price_cents: 250,
            image_url: "../images/diet coke.PNG"
          },
          {
            id: "dr-pepper",
            name: "Dr Pepper",
            description: "12oz",
            price_cents: 250,
            image_url: "../images/dr pepper.PNG"
          },
          {
            id: "sprite",
            name: "Sprite",
            description: "12oz",
            price_cents: 250,
            image_url: "../images/sprite.PNG"
          },
          {
            id: "water",
            name: "Water",
            description: "16oz",
            price_cents: 250,
            image_url: "../images/water.PNG"
          }
        ]
      }
    ]
  }
};

// ===== State =====
let MENU = null;
let CART = {}; // {itemId: qty}

// ===== Init =====
(async function init(){
  const v = USE_MOCK ? MOCK.venue : await jget('/public/venue');
  document.title = `${v.name} • Menu`;

  $('venueName').textContent = v.name || '';

  if (v.phone) {
    $('callBtn').classList.remove('hidden');
    $('callBtn').href = `tel:${v.phone}`;
  }

  MENU = USE_MOCK ? MOCK.menu : await jget('/menu');
  renderHomeMenu(MENU);

  $('orderBtn').onclick = openOrderOverlay;

  $('shareBtn').onclick = async ()=>{
    const url = location.href;
    if (navigator.share) await navigator.share({ title: v.name, url });
    else { await navigator.clipboard.writeText(url); alert('Link copied!'); }
  };
})();

// ===== Render "Menu" card on the home panel (optional preview) =====
function renderHomeMenu(menu){
  const host = $('menu');
  if (!host) return;
  host.innerHTML = '';
  (menu.sections||[]).forEach(sec=>{
    const h = document.createElement('h3');
    h.className = 'menu-title';
    h.textContent = sec.title;
    host.appendChild(h);

    (sec.items||[]).forEach(it=>{
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = `
        <div>
          <div class="name">${it.name}</div>
          ${it.description ? `<div class="desc">${it.description}</div>`:''}
        </div>
        <div class="price">${fmt(it.price_cents)}</div>
      `;
      host.appendChild(row);
    });
  });
}

// ===== Overlay controls =====
function openOrderOverlay(){
  buildOrderSheet(); // render items + cart
  $('orderOverlay').classList.remove('hidden');
  $('orderOverlay').ariaHidden = 'false';
  $('orderClose').onclick = closeOrderOverlay;
  $('orderOverlay').addEventListener('click', (e)=>{
    if (e.target.id === 'orderOverlay') closeOrderOverlay();
  }, { once: true });
}
function closeOrderOverlay(){
  $('orderOverlay').classList.add('hidden');
  $('orderOverlay').ariaHidden = 'true';
}

// ===== Build the order sheet =====
function buildOrderSheet(){
  renderOrderItems(MENU);
  renderCart(MENU);
  initPickupControls();   // <— NEW
  $('checkoutBtn').onclick = onCheckout;
}

function renderOrderItems(menu){
  const host = $('orderItems');
  host.innerHTML = '';
  (menu.sections||[]).forEach(sec=>{
    const swrap = document.createElement('div');
    const st = document.createElement('h4');
    st.textContent = sec.title;
    st.style.margin = '8px 4px';
    swrap.appendChild(st);

    (sec.items||[]).forEach(it=>{
      const card = document.createElement('div');
      card.className = 'order-card';

      const left = document.createElement('div');
      left.className = 'left';
      left.innerHTML = `
        <div class="name">${it.name}</div>
        ${it.description ? `<div class="desc">${it.description}</div>`:''}
        <div class="price">${fmt(it.price_cents)}</div>
        <div class="actions">
          <button class="btn btn-sm add">Add</button>
        </div>
      `;

      const img = document.createElement('img');
      img.className = 'thumb';
      img.alt = it.name;
      img.src = it.image_url || '';

      card.append(left, img);
      swrap.appendChild(card);

      // interactions
      left.querySelector('.add').onclick = ()=>{
        CART[it.id] = (CART[it.id] || 0) + 1;
        renderCart(menu);
      };
    });

    host.appendChild(swrap);
  });
}

function renderCart(menu){
  const list = $('cartList');
  list.innerHTML = '';
  let subtotal = 0;

  const find = (id)=>{
    for (const s of menu.sections) {
      const it = s.items.find(i=>i.id===id);
      if (it) return it;
    }
    return null;
  };

  Object.entries(CART).forEach(([id, qty])=>{
    const it = find(id);
    if (!it) return;
    subtotal += it.price_cents * qty;

    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div>
        <div class="row-title">${it.name}</div>
        <div class="muted">${fmt(it.price_cents)} ea</div>
      </div>
      <div class="qty">
        <button class="dec" aria-label="decrease"><i class="fa-solid fa-minus"></i></button>
        <strong>${qty}</strong>
        <button class="inc" aria-label="increase"><i class="fa-solid fa-plus"></i></button>
      </div>
    `;
    row.querySelector('.dec').onclick = ()=>{
      CART[id] = Math.max(0, (CART[id]||0) - 1);
      if (CART[id] === 0) delete CART[id];
      renderCart(menu);
    };
    row.querySelector('.inc').onclick = ()=>{
      CART[id] = (CART[id]||0) + 1;
      renderCart(menu);
    };
    list.appendChild(row);
  });

  $('cartSubtotal').textContent = fmt(subtotal);
}

// --- NEW: Pickup time init/wiring ---
function initPickupControls(){
  const input = $('pickupInput');
  if (!input) return;

  // default value ~20m from now, rounded to next 5m
  input.value = defaultPickupInputValue(20);

  // quick chips
  const chips = $('pickupChips');
  if (chips) {
    chips.querySelectorAll('button[data-min]').forEach(btn=>{
      btn.onclick = ()=>{
        const add = parseInt(btn.getAttribute('data-min'),10);
        input.value = addMinutesToInput(input.value, add);
      };
    });
  }
}

async function onCheckout(){
  const line_items = [];
  const find = (id)=>{
    for (const s of MENU.sections) {
      const it = s.items.find(i=>i.id===id);
      if (it) return it;
    }
    return null;
  };
  for (const [id, qty] of Object.entries(CART)) {
    const it = find(id); if (!it) continue;
    line_items.push({
      id,
      name: it.name,
      amount_cents: it.price_cents,
      quantity: qty
    });
  }
  if (line_items.length === 0) {
    alert('Your cart is empty.');
    return;
  }

  // NEW: pickup time value
  const pickupInput = $('pickupInput');
  const pickup_time_iso = pickupInput && pickupInput.value
    ? new Date(pickupInput.value).toISOString()
    : null;

  if (USE_MOCK) {
    alert(
      `Checkout (mock)\nItems: ${line_items.length}\nPickup: ` +
      (pickup_time_iso ? new Date(pickup_time_iso).toLocaleString() : 'not set')
    );
    return;
  }

  const res = await fetch(`${API}/checkout`, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ line_items, pickup_time_iso })
  });
  if (!res.ok) {
    alert('Checkout failed. Please try again.');
    return;
  }
  const { url } = await res.json();
  window.location = url;
}
