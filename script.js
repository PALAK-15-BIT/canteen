
const foods = [
  {id:1, name:"Veg Burger",     price:60,  cat:"Snacks",   veg:true,  rating:4.3, emoji:"🍔", color:"#f59f00"},
  {id:2, name:"Samosa (2 pcs)", price:20,  cat:"Snacks",   veg:true,  rating:4.6, emoji:"🥟", color:"#c2410c"},
  {id:3, name:"Egg Roll",       price:45,  cat:"Snacks",   veg:false, rating:4.2, emoji:"🌯", color:"#d9480f"},
  {id:4, name:"Veg Pizza",      price:120, cat:"Snacks",   veg:true,  rating:4.4, emoji:"🍕", color:"#d63031"},
  {id:5, name:"Masala Dosa",    price:50,  cat:"Meals",    veg:true,  rating:4.7, emoji:"🥞", color:"#e8590c"},
  {id:6, name:"Chole Bhature",  price:70,  cat:"Meals",    veg:true,  rating:4.5, emoji:"🍛", color:"#2f9e44"},
  {id:7, name:"Veg Thali",      price:90,  cat:"Meals",    veg:true,  rating:4.4, emoji:"🍱", color:"#74b816"},
  {id:8, name:"Chicken Biryani",price:110, cat:"Meals",    veg:false, rating:4.8, emoji:"🍚", color:"#e67700"},
  {id:9, name:"Masala Chai",    price:15,  cat:"Drinks",   veg:true,  rating:4.5, emoji:"☕", color:"#8d5524"},
  {id:10,name:"Cold Coffee",    price:40,  cat:"Drinks",   veg:true,  rating:4.3, emoji:"🥤", color:"#7c4a2d"},
  {id:11,name:"Mango Shake",    price:50,  cat:"Drinks",   veg:true,  rating:4.6, emoji:"🥭", color:"#f08c00"},
  {id:12,name:"Gulab Jamun",    price:30,  cat:"Desserts", veg:true,  rating:4.7, emoji:"🍡", color:"#a61e4d"},
  {id:13,name:"Ice Cream Cup",  price:35,  cat:"Desserts", veg:true,  rating:4.2, emoji:"🍨", color:"#1c7ed6"}
];
const cats = ["All","Snacks","Meals","Drinks","Desserts"];
const GST = 0.05;
const COUPONS = {
  STUDENT10:{label:"10% off", calc:s=>Math.round(s*0.10)},
  SAVE20:{label:"₹20 off", min:150, calc:()=>20}
};

let cart = [], coupon = null, activeCat = "All", query = "";

// ---- Persistence (safe: wrapped in try/catch) ----
function save(){ try{ localStorage.setItem("cb_cart", JSON.stringify({cart,coupon})); }catch(e){} }
function load(){
  try{
    const d = JSON.parse(localStorage.getItem("cb_cart")||"null");
    if(d){ cart = d.cart||[]; coupon = d.coupon||null; }
  }catch(e){}
}

const $ = id => document.getElementById(id);
const rupee = n => "₹" + n;
const food = id => foods.find(f => f.id === id);

function makeImage(f){
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${f.color}'/><stop offset='1' stop-color='#ffe8cc'/></linearGradient></defs><rect width='400' height='300' fill='url(#g)'/><text x='200' y='185' font-size='120' text-anchor='middle'>${f.emoji}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

function toast(msg){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(()=>t.classList.remove("show"), 1400);
}

// ---- Menu ----
function renderChips(){
  $("chips").innerHTML = cats.map(c => `<button class="chip ${c===activeCat?"active":""}" data-cat="${c}">${c}</button>`).join("");
}
function renderMenu(){
  const list = foods.filter(f => (activeCat==="All"||f.cat===activeCat) && f.name.toLowerCase().includes(query));
  $("menu").innerHTML = list.length ? list.map(f => `
    <article class="item">
      <div class="imgwrap">
        <img src="${makeImage(f)}" alt="${f.name}" loading="lazy">
        <span class="diet ${f.veg?"":"nv"}" title="${f.veg?"Veg":"Non-veg"}"></span>
        <span class="rate">⭐ ${f.rating}</span>
      </div>
      <div class="info">
        <h3>${f.name}</h3><span class="cat">${f.cat}</span>
        <span class="price">${rupee(f.price)}</span>
        <button class="add-btn" data-add="${f.id}">Add to Cart</button>
      </div>
    </article>`).join("") : '<p class="noresult">😕 No items found. Try another search.</p>';
}

// ---- Cart logic ----
function addToCart(id){
  const l = cart.find(c=>c.id===id);
  l ? l.qty++ : cart.push({id,qty:1});
  toast("Added " + food(id).name + " ✓");
  renderCart();
}
function changeQty(id,d){
  const l = cart.find(c=>c.id===id); if(!l) return;
  l.qty += d; if(l.qty<=0) removeFromCart(id); else renderCart();
}
function removeFromCart(id){ cart = cart.filter(c=>c.id!==id); renderCart(); }
function clearCart(){ cart = []; coupon = null; $("coupon").value=""; setMsg(""); renderCart(); }

function bill(){
  const subtotal = cart.reduce((s,c)=>s+food(c.id).price*c.qty,0);
  let discount = 0;
  if(coupon && COUPONS[coupon]){
    const cp = COUPONS[coupon];
    if(!cp.min || subtotal>=cp.min) discount = Math.min(cp.calc(subtotal), subtotal);
  }
  const gst = Math.round((subtotal-discount)*GST);
  return {subtotal, discount, gst, total: subtotal-discount+gst};
}

function renderCart(){
  $("cart-items").innerHTML = cart.length ? cart.map(c=>{
    const f = food(c.id);
    return `<li>
      <div class="c-name">${f.name}<small>${rupee(f.price)} each</small></div>
      <div class="qty"><button data-q="-1" data-id="${f.id}" aria-label="Decrease">−</button><span>${c.qty}</span><button data-q="1" data-id="${f.id}" aria-label="Increase">+</button></div>
      <span class="c-sub">${rupee(f.price*c.qty)}</span>
      <button class="remove-btn" data-rm="${f.id}" aria-label="Remove ${f.name}">✕</button>
    </li>`;}).join("") : '<li class="empty">Your cart is empty.<br>Add something tasty! 😋</li>';

  // re-validate coupon whenever the cart changes
  const b = bill();
  if(coupon && COUPONS[coupon]?.min && b.subtotal < COUPONS[coupon].min){
    setMsg("Coupon needs a subtotal of ₹" + COUPONS[coupon].min + " – not applied.", false);
  }
  $("subtotal").textContent = rupee(b.subtotal);
  $("discount").textContent = "−" + rupee(b.discount);
  $("gst").textContent = rupee(b.gst);
  $("total").textContent = rupee(b.total);
  $("badge").textContent = cart.reduce((s,c)=>s+c.qty,0);
  $("order-btn").disabled = $("clear-btn").disabled = cart.length===0;
  save();
}

// ---- Coupons ----
function setMsg(m,ok){ const e=$("coupon-msg"); e.textContent=m; e.className = m ? (ok?"ok":"err") : ""; }
function applyCoupon(){
  const code = $("coupon").value.trim().toUpperCase();
  const cp = COUPONS[code];
  if(!code) return setMsg("Enter a coupon code.", false);
  if(!cp){ coupon=null; setMsg("Invalid coupon code.", false); return renderCart(); }
  if(cp.min && bill().subtotal < cp.min){ coupon=null; setMsg("Add items worth ₹"+cp.min+" to use "+code+".", false); return renderCart(); }
  coupon = code; setMsg(code + " applied – " + cp.label + " 🎉", true); renderCart();
}

// ---- Token / receipt (simulated, nothing is sent anywhere) ----
function getToken(){
  const b = bill();
  const token = "#" + (100 + Math.floor(Math.random()*900));
  const lines = cart.map(c=>`<div class="line"><span>${c.qty} × ${food(c.id).name}</span><span>${rupee(food(c.id).price*c.qty)}</span></div>`).join("");
  $("receipt").innerHTML = `
    <h2>Order Token</h2><div class="token">${token}</div>
    <p>${new Date().toLocaleString()}</p>${lines}
    <div class="line"><span>Subtotal</span><span>${rupee(b.subtotal)}</span></div>
    ${b.discount?`<div class="line"><span>Discount</span><span>−${rupee(b.discount)}</span></div>`:""}
    <div class="line"><span>GST (5%)</span><span>${rupee(b.gst)}</span></div>
    <div class="line tot"><span>Total</span><span>${rupee(b.total)}</span></div>
    <button id="done-btn">Done</button>`;
  $("modal").classList.add("open");
}

// ---- Events ----
document.addEventListener("click", e=>{
  const t = e.target.closest("button"); if(!t) return;
  if(t.dataset.add) addToCart(+t.dataset.add);
  else if(t.dataset.q) changeQty(+t.dataset.id, +t.dataset.q);
  else if(t.dataset.rm) removeFromCart(+t.dataset.rm);
  else if(t.dataset.cat){ activeCat=t.dataset.cat; renderChips(); renderMenu(); }
  else if(t.id==="done-btn"){ $("modal").classList.remove("open"); clearCart(); }
});
$("search").addEventListener("input", e=>{ query=e.target.value.trim().toLowerCase(); renderMenu(); });
$("apply-btn").addEventListener("click", applyCoupon);
$("coupon").addEventListener("keydown", e=>{ if(e.key==="Enter") applyCoupon(); });
$("clear-btn").addEventListener("click", clearCart);
$("order-btn").addEventListener("click", getToken);
$("jump-btn").addEventListener("click", ()=>$("cart").scrollIntoView({behavior:"smooth"}));
$("modal").addEventListener("click", e=>{ if(e.target.id==="modal") $("modal").classList.remove("open"); });

load();
if(coupon) $("coupon").value = coupon;
renderChips(); renderMenu(); renderCart();