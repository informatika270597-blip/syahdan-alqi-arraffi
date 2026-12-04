/* Shared site shell, storage helpers, global interactions */
(() => {
  const KEYS = { cart:'hb_store_cart', wishlist:'hb_store_wishlist', voucher:'hb_store_voucher', order:'hb_store_last_order' };
  const $ = (selector, scope=document) => scope.querySelector(selector);
  const $$ = (selector, scope=document) => [...scope.querySelectorAll(selector)];
  const money = value => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value)||0);
  const products = () => window.HB_PRODUCTS || [];
  const productById = id => products().find(p=>p.id===id);
  const effectivePrice = p => p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
  const read = (key, fallback) => { try { const value=JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key,JSON.stringify(value));
  const getCart = () => read(KEYS.cart,[]);
  const getWishlist = () => read(KEYS.wishlist,[]);
  const getVoucher = () => read(KEYS.voucher,null);
  const cartCount = () => getCart().reduce((sum,item)=>sum+item.qty,0);
  const cartSubtotal = () => getCart().reduce((sum,item)=>{const p=productById(item.id);return sum+(p?effectivePrice(p)*item.qty:0)},0);
  const setCart = cart => { write(KEYS.cart,cart); updateCartBadges(); document.dispatchEvent(new CustomEvent('hb:cart-updated')); };
  const setWishlist = list => { write(KEYS.wishlist,[...new Set(list)]); updateWishlistBadges(); document.dispatchEvent(new CustomEvent('hb:wishlist-updated')); };
  function toast(message, type='success') {
    let host=$('#toast-host'); if(!host){host=document.createElement('div');host.id='toast-host';host.className='toast-host';document.body.appendChild(host)}
    const item=document.createElement('div');item.className=`toast toast-${type}`;item.textContent=message;host.appendChild(item);
    requestAnimationFrame(()=>item.classList.add('show'));setTimeout(()=>{item.classList.remove('show');setTimeout(()=>item.remove(),250)},2800);
  }
  function updateCartBadges(){ $$('[data-cart-count]').forEach(el=>{el.textContent=cartCount();el.classList.toggle('has-items',cartCount()>0)}); }
  function updateWishlistBadges(){ $$('[data-wishlist-count]').forEach(el=>{el.textContent=getWishlist().length;el.classList.toggle('has-items',getWishlist().length>0)}); }
  function addToCart(id,qty=1){
    const p=productById(id);if(!p){toast('Produk tidak ditemukan.','error');return false}
    const cart=getCart(),found=cart.find(item=>item.id===id);const nextQty=(found?.qty||0)+Math.max(1,Number(qty)||1);
    if(nextQty>p.stock){toast(`Stok tersedia ${p.stock} unit.`,'error');return false}
    if(found)found.qty=nextQty;else cart.push({id,qty:nextQty});setCart(cart);toast(`${p.name} ditambahkan ke keranjang.`);return true;
  }
  function changeCartQty(id,delta){const cart=getCart(),item=cart.find(x=>x.id===id),p=productById(id);if(!item||!p)return;if(item.qty+delta<1){removeFromCart(id);return}if(item.qty+delta>p.stock){toast(`Stok tersedia ${p.stock} unit.`,'error');return}item.qty+=delta;setCart(cart)}
  function removeFromCart(id){setCart(getCart().filter(x=>x.id!==id));toast('Produk dihapus dari keranjang.','info')}
  function toggleWishlist(id){const list=getWishlist();const exists=list.includes(id);setWishlist(exists?list.filter(x=>x!==id):[...list,id]);const p=productById(id);toast(exists?'Dihapus dari wishlist.':`${p?.name||'Produk'} disimpan ke wishlist.`, 'info');return !exists}
  function imageFallback(img){img.onerror=null;img.src='https://placehold.co/800x800/29150D/FF6B2C?text=HOME+BUDDY';img.classList.add('image-fallback')}
  function productCard(p){
    const wished=getWishlist().includes(p.id),price=effectivePrice(p);
    return `<article class="product-card">
      <div class="product-visual"><a href="detail.html?id=${encodeURIComponent(p.id)}" class="product-image-link"><img src="${p.images[0]}" alt="${p.name}" loading="lazy" onerror="HB.imageFallback(this)"></a>
      ${p.badge?`<span class="product-badge ${p.badge==='Sale'?'badge-sale':''}">${p.badge}</span>`:''}
      <button class="wishlist-btn ${wished?'is-active':''}" data-wishlist="${p.id}" aria-label="${wished?'Hapus dari':'Tambah ke'} wishlist" aria-pressed="${wished}">♡</button></div>
      <div class="product-info"><p class="eyebrow">${p.categoryLabel}</p><a class="product-title" href="detail.html?id=${encodeURIComponent(p.id)}">${p.name}</a>
      <div class="rating-line"><span class="stars">★★★★★</span><span>${p.rating.toFixed(1)} <small>(${p.reviews})</small></span></div>
      <div class="price-line"><strong>${money(price)}</strong>${p.salePrice?`<del>${money(p.price)}</del>`:''}</div>
      <div class="product-actions"><button class="btn btn-primary btn-small" data-add-cart="${p.id}">Add to Cart</button><button class="btn-icon" data-quick-view="${p.id}" aria-label="Lihat cepat">↗</button></div></div></article>`;
  }
  function shell(){
    const page=location.pathname.split('/').pop()||'index.html';
    const nav=[['index.html','Home'],['produk.html','Shop'],['index.html#categories','Categories'],['panduan.html','Training Guide'],['tentang.html','About Us'],['kontak.html','Contact']];
    const active=href=>page===href?'active':'';
    const header=$('#site-header');if(header)header.innerHTML=`<div class="announcement-bar">FREE SHIPPING PROMO untuk pesanan tertentu · <span>WORK OUT AT HOME. NO EXCUSES.</span></div>
    <header class="site-nav"><div class="container nav-inner"><a class="brand" href="index.html" aria-label="HomeBuddy Store home"><span class="brand-mark">HB</span><span class="brand-copy"><strong>HOME BUDDY</strong><small>STORE / FITNESS GEAR</small></span></a>
    <button class="mobile-menu-toggle" id="mobile-menu-toggle" aria-label="Buka navigasi" aria-expanded="false"><span></span><span></span><span></span></button>
    <nav class="main-nav" id="main-nav">${nav.map(([href,label])=>`<a class="${active(href)}" href="${href}">${label}</a>`).join('')}</nav>
    <div class="nav-tools"><button class="nav-icon" id="search-toggle" aria-label="Cari produk">⌕</button><button class="nav-icon wishlist-nav" data-action="open-wishlist" aria-label="Buka wishlist">♡<span class="nav-count" data-wishlist-count>0</span></button><a class="nav-icon cart-nav" href="cart.html" aria-label="Keranjang">▱<span class="nav-count" data-cart-count>0</span></a><button class="btn btn-outline btn-account" data-action="account">Account</button></div></div>
    <div class="container nav-search" id="nav-search"><form id="global-search-form"><input id="global-search-input" type="search" placeholder="Cari resistance band, dumbbell, mat..." aria-label="Cari produk"><button class="btn btn-primary btn-small">Search</button></form></div></header>`;
    const footer=$('#site-footer');if(footer)footer.innerHTML=`<footer class="site-footer"><div class="container footer-grid"><div class="footer-brand"><a class="brand" href="index.html"><span class="brand-mark">HB</span><span class="brand-copy"><strong>HOME BUDDY</strong><small>STORE / FITNESS GEAR</small></span></a><p>Gear that makes your home workout feel possible. Temukan perlengkapan latihan yang praktis untuk rutinitasmu.</p><span class="footer-tagline">WORK OUT AT HOME. NO EXCUSES.</span></div><div><h4>Explore</h4><a href="produk.html">Shop All Products</a><a href="panduan.html">Training Guide</a><a href="tentang.html">About HomeBuddy</a></div><div><h4>Categories</h4><a href="produk.html?category=Home%20Workout">Home Workout</a><a href="produk.html?category=Calisthenics">Calisthenics</a><a href="produk.html?category=Strength%20Training">Strength Training</a><a href="produk.html?category=Recovery">Recovery</a></div><div><h4>Customer Care</h4><a href="kontak.html">Contact Us</a><a href="panduan.html">Equipment Guide</a><a href="cart.html">Shopping Cart</a><p class="footer-contact">hello@homebuddystore.id<br>Senin–Sabtu · 09.00–17.00 WIB</p><h4 class="footer-social-title">Follow Us</h4><div class="footer-social"><a href="https://www.instagram.com/" target="_blank" rel="noopener">Instagram ↗</a><a href="https://www.tiktok.com/" target="_blank" rel="noopener">TikTok ↗</a></div></div></div><div class="container footer-bottom"><span>© <span id="current-year"></span> HOME BUDDY STORE. All rights reserved.</span><span>Built for your everyday strength.</span></div></footer>`;
    updateCartBadges();updateWishlistBadges();
  }
  function modalRoot(){let root=$('#global-modal');if(!root){root=document.createElement('div');root.id='global-modal';root.className='modal-backdrop';root.setAttribute('aria-hidden','true');document.body.appendChild(root)}return root}
  function openModal(content){const root=modalRoot();root.innerHTML=`<div class="modal-panel" role="dialog" aria-modal="true"><button class="modal-close" data-close-modal aria-label="Tutup">×</button>${content}</div>`;root.classList.add('is-open');root.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');}
  function closeModal(){const root=$('#global-modal');if(root){root.classList.remove('is-open');root.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open')}}
  function quickView(id){const p=productById(id);if(!p)return;openModal(`<div class="quick-view"><div class="quick-view-image"><img src="${p.images[0]}" alt="${p.name}" onerror="HB.imageFallback(this)"></div><div class="quick-view-copy"><p class="eyebrow">${p.categoryLabel}</p><h2>${p.name}</h2><div class="rating-line"><span class="stars">★★★★★</span><span>${p.rating} (${p.reviews} reviews)</span></div><div class="price-line"><strong>${money(effectivePrice(p))}</strong>${p.salePrice?`<del>${money(p.price)}</del>`:''}</div><p>${p.description}</p><p class="stock-note">${p.stock>0?`In stock · ${p.stock} available`:'Out of stock'}</p><div class="quick-actions"><button class="btn btn-primary" data-add-cart="${p.id}" ${p.stock<1?'disabled':''}>Add to Cart</button><a class="btn btn-outline" href="detail.html?id=${p.id}">View Details</a></div></div></div>`)}
  function wishlistModal(){const items=getWishlist().map(productById).filter(Boolean);openModal(`<div class="wishlist-modal"><p class="eyebrow">YOUR SAVED GEAR</p><h2>Wishlist <span class="muted">(${items.length})</span></h2>${items.length?`<div class="wishlist-list">${items.map(p=>`<div class="wishlist-row"><img src="${p.images[0]}" alt="${p.name}" onerror="HB.imageFallback(this)"><div><strong>${p.name}</strong><small>${money(effectivePrice(p))}</small></div><button class="btn btn-small btn-primary" data-add-cart="${p.id}">Add</button><button class="text-button" data-wishlist="${p.id}">Remove</button></div>`).join('')}</div>`:'<div class="empty-state compact"><span class="empty-icon">♡</span><h3>Your wishlist is empty</h3><p>Save products you want to check out later.</p><a href="produk.html" class="btn btn-primary">Explore Products</a></div>'}</div>`)}
  function accountModal(){openModal(`<div class="account-modal"><p class="eyebrow">WELCOME TO HOME BUDDY</p><h2>Your fitness corner.</h2><p>This demo store does not use customer accounts or collect login credentials. You can browse products and try the shopping flow without signing in.</p><a href="produk.html" class="btn btn-primary">Explore Store</a></div>`)}
  function bindGlobal(){
    document.addEventListener('click',e=>{
      const add=e.target.closest('[data-add-cart]');if(add){e.preventDefault();addToCart(add.dataset.addCart,Number(add.dataset.qty)||1);return}
      const wish=e.target.closest('[data-wishlist]');if(wish){e.preventDefault();toggleWishlist(wish.dataset.wishlist);if($('#global-modal')?.classList.contains('is-open')&&$('#global-modal').innerHTML.includes('wishlist-modal'))wishlistModal();$$(`[data-wishlist="${wish.dataset.wishlist}"]`).forEach(btn=>{const on=getWishlist().includes(wish.dataset.wishlist);btn.classList.toggle('is-active',on);btn.setAttribute('aria-pressed',String(on))});return}
      const quick=e.target.closest('[data-quick-view]');if(quick){quickView(quick.dataset.quickView);return}
      const action=e.target.closest('[data-action]')?.dataset.action;if(action==='open-wishlist'){wishlistModal();return}if(action==='account'){accountModal();return}
      if(e.target.closest('[data-close-modal]')||e.target.id==='global-modal')closeModal();
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
    const toggle=$('#mobile-menu-toggle'),nav=$('#main-nav');toggle?.addEventListener('click',()=>{const expanded=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!expanded));nav?.classList.toggle('is-open',!expanded)});
    $('#search-toggle')?.addEventListener('click',()=>{$('#nav-search')?.classList.toggle('is-open');$('#global-search-input')?.focus()});
    $('#global-search-form')?.addEventListener('submit',e=>{e.preventDefault();const q=$('#global-search-input')?.value.trim()||'';location.href=`produk.html?q=${encodeURIComponent(q)}`});
    $('#newsletter-form')?.addEventListener('submit',e=>{e.preventDefault();const input=$('#newsletter-email');if(input?.checkValidity()){toast('Terima kasih sudah berlangganan!');e.target.reset()}else input?.reportValidity()});
    const year=$('#current-year');if(year)year.textContent=new Date().getFullYear();
    let top=$('#back-to-top');if(!top){top=document.createElement('button');top.id='back-to-top';top.className='back-to-top';top.type='button';top.textContent='↑';top.setAttribute('aria-label','Kembali ke atas');document.body.appendChild(top)}top.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));window.addEventListener('scroll',()=>top.classList.toggle('visible',window.scrollY>500));
  }
  function initHome(){
    const categoryRoot=$('#home-categories'),featuredRoot=$('#featured-products');
    if(categoryRoot)categoryRoot.innerHTML=(window.HB_CATEGORIES||[]).map(c=>`<article class="category-card"><img src="${c.image}" alt="${c.title}" loading="lazy"><div class="category-content"><h3>${c.title}</h3><p>${c.description}</p><a href="produk.html?category=${encodeURIComponent(c.key)}">Explore ↗</a></div></article>`).join('');
    if(featuredRoot)featuredRoot.innerHTML=products().slice(0,8).map(productCard).join('');
  }
  function initGuides(){
    const root=$('#guide-grid');if(!root)return;
    root.innerHTML=(window.HB_GUIDES||[]).map((g,i)=>`<article class="guide-card"><img src="${g.image}" alt="${g.title}" loading="lazy"><div class="guide-card-body"><p class="eyebrow">${g.category}</p><h3>${g.title}</h3><p>${g.description}</p><button type="button" data-guide="${i}">Read More ↗</button><div class="guide-article-content" hidden>${g.read}</div></div></article>`).join('');
    root.addEventListener('click',e=>{const btn=e.target.closest('[data-guide]');if(!btn)return;const content=btn.nextElementSibling;content.hidden=!content.hidden;btn.textContent=content.hidden?'Read More ↗':'Show Less ↑'});
  }
  function initContact(){
    const form=$('#contact-form');if(!form)return;
    form.addEventListener('submit',e=>{e.preventDefault();const feedback=$('#contact-feedback');if(!form.reportValidity())return;feedback.textContent='Thanks! Your message has been recorded in this demo interface.';feedback.className='form-message success';form.reset()});
  }
  function initSuccess(){
    const target=$('#order-detail-target');if(!target)return;const order=read(KEYS.order,null);
    if(!order){target.innerHTML='<p class="muted">No recent order was found in this browser.</p>';return}
    target.innerHTML=`<div class="order-id">ORDER ID · ${order.id}</div><div class="order-details"><h3>Order details</h3><div class="order-meta"><div><small>Customer</small><strong>${order.customer.name}</strong></div><div><small>Payment method</small><strong>${order.payment}</strong></div><div><small>Shipping method</small><strong>${order.shipping}</strong></div><div><small>Order status</small><strong>Simulated order placed</strong></div><div><small>Email</small><strong>${order.customer.email}</strong></div><div><small>Phone</small><strong>${order.customer.phone}</strong></div></div><h3>Items</h3>${order.items.map(item=>`<div class="order-product"><img src="${item.image}" alt="${item.name}" onerror="HB.imageFallback(this)"><div><strong>${item.name}</strong><small>${item.qty} × ${money(item.price)}</small></div><strong>${money(item.qty*item.price)}</strong></div>`).join('')}<div class="summary-line"><span>Subtotal</span><strong>${money(order.subtotal)}</strong></div><div class="summary-line"><span>Discount</span><strong>− ${money(order.discount)}</strong></div><div class="summary-line"><span>Shipping</span><strong>${money(order.shippingCost)}</strong></div><div class="order-total"><span>Total payment</span><strong>${money(order.total)}</strong></div><div class="contact-info-item"><h3>Shipping address</h3><p>${order.address.fullAddress}, ${order.address.district}, ${order.address.city}, ${order.address.province} ${order.address.postalCode}</p></div></div>`;
  }
  document.addEventListener('DOMContentLoaded',()=>{shell();bindGlobal();initHome();initGuides();initContact();initSuccess();$$('img').forEach(img=>img.addEventListener('error',()=>imageFallback(img),{once:true}));});
  window.HB={money,products,productById,effectivePrice,getCart,getWishlist,getVoucher,setCart,setWishlist,cartCount,cartSubtotal,addToCart,changeCartQty,removeFromCart,toggleWishlist,toast,productCard,imageFallback,openModal,closeModal,quickView,read,write,KEYS};
})();
