const $ = (s) => document.querySelector(s);
const fmt = (n) => n.toLocaleString('fr-FR') + ' MAD';
let products = [], cat = 'Tout', cart = [];
try { cart = JSON.parse(localStorage.getItem('athar-cart') || '[]'); } catch (e) { cart = []; }

async function init() {
  try {
    const r = await fetch('/api/products');
    if (!r.ok) throw new Error('le serveur répond ' + r.status);
    products = await r.json();
    cart = cart.filter((i) => products.some((p) => p.id === i.id));
    save();
    const cats = ['Tout', ...new Set(products.map((p) => p.category))];
    $('#filters').innerHTML = cats.map((c) => `<button data-c="${c}">${c}</button>`).join('');
    render();
  } catch (e) {
    $('#grid').innerHTML = '<p>Impossible de charger la collection : ' + e.message + '. Vérifiez que le serveur tourne (npm run dev).</p>';
  }
}

function render() {
  document.querySelectorAll('#filters button').forEach((b) => b.classList.toggle('on', b.dataset.c === cat));
  $('#grid').innerHTML = products.filter((p) => cat === 'Tout' || p.category === cat).map((p) => `
    <article class="card">${p.image ? `<img src="img/${encodeURI(p.image)}" alt="${p.name}" loading="lazy">` : `<div class="ph">${p.name[0]}</div>`}
    <div class="b"><small>${p.category}</small><h3>${p.name}</h3><small>${p.story}</small><span class="price">${fmt(p.price)}</span>
    <button class="cta" data-add="${p.id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Épuisé' : 'Ajouter au panier'}</button></div></article>`).join('');
}

function save() {
  try { localStorage.setItem('athar-cart', JSON.stringify(cart)); } catch (e) {}
  renderCart();
}

function renderCart() {
  $('#cartCount').textContent = cart.reduce((a, i) => a + i.qty, 0);
  let total = 0;
  $('#cartItems').innerHTML = cart.map((i) => {
    const p = products.find((x) => x.id === i.id); if (!p) return ''; total += p.price * i.qty;
    return `<div class="line"><span>${p.name}</span><span><button data-q="${i.id}:-1">−</button> ${i.qty} <button data-q="${i.id}:1">+</button></span><b>${fmt(p.price * i.qty)}</b></div>`;
  }).join('') || '<p>Votre panier est vide.</p>';
  $('#cartTotal').textContent = total ? 'Sous-total : ' + fmt(total) + ' (livraison ajoutée à la commande)' : '';
}

document.addEventListener('click', (e) => {
  const t = e.target;
  if (t.dataset.c) { cat = t.dataset.c; render(); }
  if (t.dataset.add) { const i = cart.find((x) => x.id === t.dataset.add); i ? i.qty++ : cart.push({ id: t.dataset.add, qty: 1 }); save(); $('#drawer').classList.add('open'); }
  if (t.dataset.q) { const [id, d] = t.dataset.q.split(':'); const i = cart.find((x) => x.id === id); i.qty += +d; cart = cart.filter((x) => x.qty > 0); save(); }
});

$('#cartBtn').onclick = () => $('#drawer').classList.add('open');
$('#closeCart').onclick = () => { $('#drawer').classList.remove('open'); renderCart(); };
$('#toCheckout').onclick = () => { if (cart.length) { $('#checkout').hidden = false; $('#toCheckout').hidden = true; } };

$('#checkout').onsubmit = async (e) => {
  e.preventDefault();
  const msg = $('#orderMsg');
  const btn = e.target.querySelector('button');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const r = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer: Object.fromEntries(new FormData(e.target)), items: cart }),
    });
    const data = await r.json();
    if (r.ok) {
      cart = []; save(); e.target.reset();
      await init();
      msg.textContent = '';
      $('#checkout').hidden = true;
      $('#toCheckout').hidden = false;
      $('#cartItems').innerHTML = `<p class="msg">Merci ! Commande ${data.id} enregistrée. Total : ${fmt(data.total)}. Nous vous contactons pour le paiement.</p>`;
      $('#cartTotal').textContent = '';
      setTimeout(() => { $('#drawer').classList.remove('open'); renderCart(); }, 8000);
    } else {
      msg.textContent = data.error || 'Une erreur est survenue.';
    }
  } catch (err) {
    msg.textContent = 'Impossible de joindre le serveur. Vérifiez que « npm run dev » tourne.';
  }
  btn.disabled = false;
};

$('#contactForm').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
    const data = await r.json();
    $('#contactMsg').textContent = r.ok ? 'Message envoyé, merci !' : data.error;
    if (r.ok) e.target.reset();
  } catch (err) {
    $('#contactMsg').textContent = 'Impossible de joindre le serveur.';
  }
};

init();
