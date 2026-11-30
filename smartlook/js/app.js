const root = document.getElementById('app')
let ui = {
  orderFilters: {},
  customerFilters: {},
  counterLines: [{ id: 'ln0', garmentId: '', serviceId: '', qty: 1 }],
  counterForm: {},
  pickupCollectLines: null,
  pickupCollectOrderId: null,
  collectQty: {},
  collectForm: { pay: '', method: 'Cash' },
  collectSearch: {},
  collectId: null,
  procFilter: '',
  asgTab: 'pickup',
  asgSelected: [],
  asgFilters: {},
  catalogTab: 'garments',
  catalogViewMode: 'table',
  catalogFilters: { name: '', status: '' },
  ratesViewMode: 'table',
  ratesFilters: { garment: '', service: '', status: '' },
  discountsViewMode: 'table',
  discountsFilters: { name: '', type: '', status: '' },
  staffFilters: { name: '', login: '', mobile: '', role: '', status: '' },
  reportUi: {},
  ordersViewMode: 'standard',
  profileMenuOpen: false,
  dashHideStages: false,
  driverDash: { building: '', sort: 'building' },
  stopsFilters: {
    orderNo: '', customer: '', mobile: '', area: '', building: '', door: '',
    notes: '', time: '', landmark: '', status: '',
  },
}

function readCounterForm() {
  ui.counterForm = {
    customerId: document.getElementById('co-customer')?.value || '',
    discountId: document.getElementById('co-discount')?.value || '',
    pay: document.getElementById('co-pay')?.value || '',
    method: document.getElementById('co-method')?.value || '',
  }
}

function syncCounterLinesFromDom() {
  const rows = [...root.querySelectorAll('.line-grid-simple tbody tr')]
  if (!rows.length) return
  ui.counterLines = rows.map((tr, idx) => ({
    id: ui.counterLines[idx]?.id || `ln${Date.now()}_${idx}`,
    garmentId: tr.querySelector('.co-garment')?.value || '',
    serviceId: tr.querySelector('.co-service')?.value || '',
    qty: Math.max(0, Number(tr.querySelector('.co-qty')?.value) || 0),
  }))
}

function syncPickupCollectLinesFromDom() {
  const rows = [...root.querySelectorAll('#pc-line-grid tbody tr')]
  if (!rows.length) return
  ui.pickupCollectLines = rows.map((tr, idx) => ({
    id: ui.pickupCollectLines?.[idx]?.id || `pc${Date.now()}_${idx}`,
    garmentId: tr.querySelector('.pc-garment')?.value || '',
    serviceId: tr.querySelector('.pc-service')?.value || '',
    qty: Math.max(0, Number(tr.querySelector('.pc-qty')?.value) || 0),
  }))
}

function updatePickupCollectTotalsDom() {
  const state = store.getState()
  let sum = 0
  let pieces = 0
  root.querySelectorAll('#pc-line-grid tbody tr').forEach((tr) => {
    const garmentId = tr.querySelector('.pc-garment')?.value || ''
    const serviceId = tr.querySelector('.pc-service')?.value || ''
    const qty = Math.max(0, Number(tr.querySelector('.pc-qty')?.value) || 0)
    const rate = lineRate(state, garmentId, serviceId)
    const rateEl = tr.querySelector('[data-pc-rate]')
    const amtEl = tr.querySelector('[data-pc-amount]')
    if (rateEl) rateEl.value = rate.toFixed(2)
    if (amtEl) amtEl.value = (qty * rate).toFixed(2)
    sum += qty * rate
    pieces += qty
  })
  const sumEl = document.getElementById('pc-sum-amount')
  const piecesEl = document.getElementById('pc-sum-pieces')
  if (sumEl) sumEl.value = sum.toFixed(2)
  if (piecesEl) piecesEl.value = String(pieces)
}

function defaultServiceId(state) {
  return state.services.find((s) => s.active)?.id || ''
}

function lineRate(state, garmentId, serviceId) {
  if (!garmentId || !serviceId) return 0
  const asOf = todayYmd(businessTimeZone(state))
  return Number(getEffectiveRate(state.rates, garmentId, serviceId, asOf)?.amount) || 0
}

function updateCounterRowDom(tr, rate, qty) {
  const amount = qty * rate
  const rateEl = tr.querySelector('[data-co-rate]')
  const amtEl = tr.querySelector('[data-co-amount]')
  if (rateEl) rateEl.value = rate.toFixed(2)
  if (amtEl) amtEl.value = amount.toFixed(2)
  return amount
}

function updateCounterTotalsDom() {
  const state = store.getState()
  const cur = state.business.currency
  let sum = 0
  let pieces = 0
  root.querySelectorAll('.line-grid-simple tbody tr').forEach((tr) => {
    const garmentId = tr.querySelector('.co-garment')?.value || ''
    const serviceId = tr.querySelector('.co-service')?.value || ''
    const qty = Math.max(0, Number(tr.querySelector('.co-qty')?.value) || 0)
    const rate = lineRate(state, garmentId, serviceId)
    sum += updateCounterRowDom(tr, rate, qty)
    pieces += qty
  })
  const sumEl = document.getElementById('co-sum-amount')
  const piecesEl = document.getElementById('co-sum-pieces')
  if (sumEl) sumEl.value = sum.toFixed(2)
  if (piecesEl) piecesEl.value = String(pieces)
}

const store = createStore(() => render())

window.addEventListener('ld-toast', (e) => showToast(e.detail.message, e.detail.kind))

function route() {
  const hash = location.hash.replace(/^#/, '') || '/'
  const [path, query = ''] = hash.split('?')
  const params = Object.fromEntries(new URLSearchParams(query))
  const parts = path.split('/').filter(Boolean)
  return { path: '/' + parts.join('/'), parts, params }
}

function go(hash) {
  location.hash = hash.startsWith('#') ? hash : `#${hash}`
}

function preferredDateTimeDefault(hour = 17, minute = 0) {
  const d = new Date()
  d.setHours(hour, minute, 0, 0)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`
}

function preferredDateTimeValue(el) {
  const raw = (typeof el === 'string' ? el : el?.value || '').trim()
  if (!raw) return ''
  // datetime-local → "YYYY-MM-DD HH:MM"
  return raw.includes('T') ? raw.replace('T', ' ') : raw
}

function unreadCount(state) {
  const s = state.session
  if (!s) return 0
  return state.notifications.filter((n) => !n.read && (
    (s.type === 'staff' && (n.recipientId === s.id || s.role === ROLES.ADMIN || s.role === ROLES.MANAGER))
    || (s.type === 'customer' && n.recipientId === s.id)
  )).length
}

function navIcon(name) {
  const icons = {
    dashboard: `<path d="M4 4h7v9H4V4zm9 0h7v5h-7V4zM4 15h7v5H4v-5zm9-4h7v9h-7v-9z"/>`,
    home: `<path d="M4 11.5 12 4l8 7.5"/><path d="M7 10.5V20h10v-9.5"/>`,
    orders: `<path d="M8 4h8l1 3H7l1-3z"/><path d="M6 7h12v13H6V7z"/><path d="M10 11h4M10 15h4"/>`,
    customers: `<path d="M12 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M5.5 19c1.2-3 3.6-4.5 6.5-4.5s5.3 1.5 6.5 4.5"/>`,
    staff: `<path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M16.5 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/><path d="M3.5 19c1-2.6 2.9-4 5.5-4s4.5 1.4 5.5 4"/><path d="M14 15.2c1.1-.7 2.4-1.1 3.8-1.1 1.7 0 3.2.6 4.2 1.9"/>`,
    pickup: `<path d="M12 3v10"/><path d="M8.5 9.5 12 13l3.5-3.5"/><path d="M5 16.5h14V20H5v-3.5z"/><path d="M7 16.5V14h10v2.5"/>`,
    delivery: `<path d="M3 15h11V8H3v7z"/><path d="M14 11h4l3 3v1h-7v-4z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>`,
    activity: `<path d="M12 4v4"/><path d="M12 8a5 5 0 0 1 5 5"/><path d="M12 8a5 5 0 0 0-5 5"/><path d="M7 13h10"/><path d="M8.5 16.5 7 20"/><path d="M15.5 16.5 17 20"/>`,
    reports: `<path d="M5 19V9"/><path d="M10 19V5"/><path d="M15 19v-7"/><path d="M20 19v-4"/>`,
    notifications: `<path d="M12 4a5 5 0 0 1 5 5v3.2l1.4 2.6H5.6L7 12.2V9a5 5 0 0 1 5-5z"/><path d="M10 18.5a2 2 0 0 0 4 0"/>`,
    setup: `<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M4.9 6.5l1.6 1.6M17.5 15.9l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.9 17.5l1.6-1.6M17.5 8.1l1.6-1.6"/>`,
    business: `<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-5h6v5"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>`,
    catalog: `<path d="M6 5h9a3 3 0 0 1 3 3v11H9a3 3 0 0 0-3 3V5z"/><path d="M6 5a3 3 0 0 0-3 3v11"/><path d="M10 9h5M10 13h5"/>`,
    rates: `<path d="M12 3v18"/><path d="M16.5 7.5c0-1.7-1.8-3-4.5-3s-4.5 1.3-4.5 3 1.8 3 4.5 3 4.5 1.3 4.5 3-1.8 3-4.5 3-4.5-1.3-4.5-3"/>`,
    discounts: `<path d="M9 9h.01M15 15h.01"/><path d="M7 17 17 7"/><path d="M6.5 5.5h5.2A2.8 2.8 0 0 1 14.5 8.3v5.2A2.8 2.8 0 0 1 11.7 16.3H6.5A2.8 2.8 0 0 1 3.7 13.5V8.3A2.8 2.8 0 0 1 6.5 5.5z"/><path d="M12.5 7.7h4.8A2.8 2.8 0 0 1 20.1 10.5v5.2a2.8 2.8 0 0 1-2.8 2.8h-4.8"/>`,
    receipts: `<path d="M7 3h10v18l-2-1.4L13 21l-2-1.4L9 21l-2-1.4V3z"/><path d="M10 8h4M10 12h4M10 16h3"/>`,
    logout: `<path d="M10 12h10"/><path d="M16 8l4 4-4 4"/><path d="M14 4H6v16h8"/>`,
  }
  const path = icons[name] || icons.dashboard
  return `<span class="nav-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`
}

function navHtml(state) {
  const role = state.session.role
  const p = route().path
  const item = (href, label, active, icon) =>
    `<a class="nav-item ${active ? 'active' : ''}" href="#${href}">${navIcon(icon)}<span class="label">${label}</span></a>`
  const sub = (href, label, icon) =>
    `<a class="nav-sub ${p === href ? 'active' : ''}" href="#${href}">${navIcon(icon)}<span class="label">${label}</span></a>`

  if (role === ROLES.ADMIN) {
    return `
      ${item('/dashboard', 'Dashboard', p === '/dashboard', 'dashboard')}
      ${item('/orders', 'Orders', p.startsWith('/orders'), 'orders')}
      ${item('/customers', 'Customers', p.startsWith('/customers'), 'customers')}
      ${item('/staff', 'Staff', p === '/staff', 'staff')}
      ${item('/assignments', 'Pickup Request', p === '/assignments', 'pickup')}
      ${item('/reports', 'Reports', p === '/reports', 'reports')}
      <div class="nav-section">
        <button type="button" class="nav-item open" data-toggle-nav="setup">${navIcon('setup')}<span class="label">Setup</span><span class="chev">›</span></button>
        <div class="nav-subs show" id="nav-setup">
          ${sub('/setup/business', 'Business', 'business')}
          ${sub('/setup/catalog', 'Catalog', 'catalog')}
          ${sub('/setup/rates', 'Rates', 'rates')}
          ${sub('/setup/discounts', 'Discounts', 'discounts')}
        </div>
      </div>
      ${item('/notifications', 'Notifications', p === '/notifications', 'notifications')}`
  }
  if (role === ROLES.MANAGER) {
    return `
      ${item('/dashboard', 'Dashboard', p === '/dashboard', 'dashboard')}
      ${item('/orders', 'Orders', p.startsWith('/orders') && !p.includes('new') && !p.includes('pickup'), 'orders')}
      ${item('/customers', 'Customers', p.startsWith('/customers'), 'customers')}
      ${item('/assignments', 'Pickup Request', p === '/assignments', 'pickup')}
      ${item('/reports', 'Reports', p === '/reports', 'reports')}
      ${item('/notifications', 'Notifications', p === '/notifications', 'notifications')}`
  }
  if (role === ROLES.DELIVERY) {
    return `
      ${item('/dashboard', 'Dashboard', p === '/dashboard', 'dashboard')}
      ${item('/stops/pickup', 'Pickup', p.startsWith('/stops/pickup') || p.includes('/stops/collect'), 'pickup')}
      ${item('/stops/delivery', 'Delivery', p.startsWith('/stops/delivery') || p.includes('/stops/handover'), 'delivery')}
      ${item('/reports', 'Activity', p === '/reports', 'activity')}
      ${item('/notifications', 'Notifications', p === '/notifications', 'notifications')}`
  }
  return `
    ${item('/home', 'Home', p === '/home', 'home')}
    ${item('/orders/pickup-request', 'Request Pickup', p.includes('pickup-request'), 'pickup')}
    ${item('/orders', 'My Orders', p === '/orders' || p.startsWith('/orders/'), 'orders')}
    ${item('/receipts', 'Receipts', p === '/receipts', 'receipts')}`
}

function mobileNav(state) {
  const role = state.session.role
  const links = role === ROLES.CUSTOMER
    ? [['/home', 'Home'], ['/orders/pickup-request', 'Pickup'], ['/orders', 'Orders']]
    : role === ROLES.DELIVERY
      ? [['/dashboard', 'Home'], ['/stops/pickup', 'Pickup'], ['/stops/delivery', 'Deliver']]
      : [['/dashboard', 'Home'], ['/orders', 'Orders'], ['/customers', 'Customers']]
  const p = route().path
  return `<nav class="mobile-nav">${links.map(([href, label]) =>
    `<a href="#${href}" class="${p === href || p.startsWith(href + '/') ? 'active' : ''}">${label}</a>`
  ).join('')}</nav>`
}

function shell(state, content) {
  const session = state.session
  const initials = (session.name || '?').split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()
  const unread = unreadCount(state)
  const staff = state.staff.find((s) => s.id === session.id)
  const customer = session.customerId ? state.customers.find((c) => c.id === session.customerId) : null
  const phone = staff?.mobile || customer?.mobile || '—'
  const menuOpen = !!ui.profileMenuOpen
  const accent = state.accent || '#1f9d57'
  const accents = [
    { label: 'Green', value: '#1f9d57' },
    { label: 'Blue', value: '#2f6fed' },
    { label: 'Violet', value: '#7c5cfc' },
    { label: 'Orange', value: '#e67e22' },
  ]
  const icoUser = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 19c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
  const icoPhone = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 17h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
  const icoBranch = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="6" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="6" cy="18" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="18" cy="12" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 8.2v7.6M8.2 6h5.3a2.5 2.5 0 0 1 2.5 2.5V9.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
  const icoKey = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 12h9M17 12v2.5M20 12v3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
  const icoBulb = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.7c.7.5 1.1 1.2 1.2 2H14.3c.1-.8.5-1.5 1.2-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  return `<div class="app-shell">
    <aside class="sidebar">
      <div class="sidebar-brand"><div class="mark">L</div><span>Laundry Desk</span></div>
      <nav class="sidebar-nav">${navHtml(state)}</nav>
      <div class="sidebar-foot"><button type="button" class="nav-item" data-action="logout">${navIcon('logout')}<span class="label">Logout</span></button></div>
    </aside>
    <div class="main-wrap">
      <header class="topbar">
        <div style="font-weight:600;color:var(--g360-muted);font-size:13px">${esc(state.business.name)}</div>
        <div class="topbar-right">
          <a class="icon-btn" href="#/notifications" aria-label="Notifications">${unread ? `<span class="dot">${unread}</span>` : ''}🔔</a>
          <button type="button" class="icon-btn" data-action="toggle-theme" aria-label="Theme">☾</button>
          <div class="profile-menu ${menuOpen ? 'open' : ''}">
            ${menuOpen ? `<button type="button" class="profile-scrim" data-action="close-profile-menu" aria-label="Close menu"></button>` : ''}
            <button type="button" class="user-chip profile-trigger" data-action="toggle-profile-menu" aria-expanded="${menuOpen ? 'true' : 'false'}">
              <span class="avatar">${esc(initials)}</span>
              <span class="profile-name">${esc(session.name)}</span>
              <span class="profile-caret" aria-hidden="true">${menuOpen ? '▴' : '▾'}</span>
            </button>
            ${menuOpen ? `<div class="profile-dropdown" role="menu">
              <div class="profile-drop-head">
                <span class="avatar profile-drop-avatar">${esc(initials)}</span>
                <strong>${esc(session.name)}</strong>
              </div>
              <div class="profile-drop-details">
                <div class="profile-detail"><span class="profile-detail-ico">${icoUser}</span><span>${esc(roleLabel(session.role))}</span></div>
                <div class="profile-detail"><span class="profile-detail-ico">${icoPhone}</span><span>${esc(phone)}</span></div>
                <div class="profile-detail"><span class="profile-detail-ico">${icoBranch}</span><span>${esc(state.business.name)}</span></div>
              </div>
              <div class="profile-theme">
                <div class="profile-theme-label">Theme color</div>
                <div class="profile-swatches">
                  ${accents.map((a) => `
                    <button type="button" class="profile-swatch ${accent.toLowerCase() === a.value.toLowerCase() ? 'active' : ''}"
                      style="--swatch:${a.value}" data-action="set-accent" data-accent="${a.value}"
                      title="${esc(a.label)}" aria-label="${esc(a.label)}"></button>`).join('')}
                </div>
              </div>
              <div class="profile-actions">
                <button type="button" class="profile-act profile-act-reset" data-action="profile-reset-pin">${icoKey}<span>Reset Password</span></button>
                <button type="button" class="profile-act profile-act-tour" data-action="profile-app-tour">${icoBulb}<span>Start App Tour</span></button>
                <button type="button" class="profile-logout" data-action="logout">Logout</button>
              </div>
            </div>` : ''}
          </div>
        </div>
      </header>
      <main class="page">${content}</main>
    </div>
    ${mobileNav(state)}
  </div>`
}

function pageContent(state) {
  const { path, parts, params } = route()
  const role = state.session?.role

  if (!state.session) {
    if (path !== '/login') { go('/login'); return '' }
    return V.viewLogin(state)
  }

  if (path === '/login') {
    go(role === ROLES.CUSTOMER ? '/home' : '/dashboard')
    return ''
  }

  const requireRoles = (roles) => {
    if (!roles.includes(role)) {
      go(role === ROLES.CUSTOMER ? '/home' : '/dashboard')
      return false
    }
    return true
  }

  if (path === '/' || path === '') {
    go(role === ROLES.CUSTOMER ? '/home' : '/dashboard')
    return ''
  }
  if (path === '/dashboard' && requireRoles([ROLES.ADMIN, ROLES.MANAGER, ROLES.DELIVERY])) return V.viewDashboard(state)
  if (path === '/home' && requireRoles([ROLES.CUSTOMER])) return V.viewCustomerHome(state)
  if (path === '/orders') return V.viewOrders(state, ui.orderFilters, ui.ordersViewMode || 'standard')
  if (path === '/orders/new-counter' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
    return V.viewCounterOrder(state, ui.counterLines, ui.counterForm)
  }
  if (path === '/orders/pickup-request') {
    if (role === ROLES.ADMIN || role === ROLES.MANAGER) {
      go('/assignments')
      return ''
    }
    return V.viewPickupRequest(state)
  }
  if (parts[0] === 'orders' && parts[1] && !['new-counter', 'pickup-request'].includes(parts[1])) {
    const orderId = parts[1]
    if (parts[2] === 'collect' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
      if (ui.pickupCollectOrderId !== orderId) {
        ui.pickupCollectOrderId = orderId
        ui.pickupCollectLines = (order.items || []).length
          ? order.items.map((it, i) => ({ id: `pc${i}`, garmentId: it.garmentId, serviceId: it.serviceId, qty: it.quantity }))
          : [{ id: 'pc0', garmentId: '', serviceId: '', qty: 1 }]
      }
      return V.viewPickupCollectPage(state, orderId, ui.pickupCollectLines || [])
    }
    if (parts[2] === 'receive' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
      return V.viewPickupReceivePage(state, orderId)
    }
    if (parts[2] === 'progress' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
      return V.viewInProgressPage(state, orderId)
    }
    if (parts[2] === 'dispatch' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
      return V.viewOutForDeliveryPage(state, orderId)
    }
    if (parts[2] === 'delivered') {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
      return V.viewDeliveredPage(state, orderId)
    }
    if (ui.pickupCollectOrderId !== orderId) {
      ui.pickupCollectOrderId = orderId
      const order = state.orders.find((o) => o.id === orderId)
      ui.pickupCollectLines = order?.laundryStatus === 'Collected' && (order.items || []).length
        ? order.items.map((it, i) => ({ id: `pc${i}`, garmentId: it.garmentId, serviceId: it.serviceId, qty: it.quantity }))
        : (order?.laundryStatus === 'Collected'
          ? [{ id: 'pc0', garmentId: '', serviceId: '', qty: 1 }]
          : null)
    }
    return V.viewOrderDetail(state, orderId, ui.pickupCollectLines || [])
  }
  if (path === '/customers' || path === '/customers/new') {
    if (!requireRoles([ROLES.ADMIN, ROLES.MANAGER])) return ''
    return V.viewCustomers(state, ui.customerFilters)
  }
  if (path === '/staff' && requireRoles([ROLES.ADMIN])) return V.viewStaff(state, ui)
  if (path === '/processing' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) return V.viewProcessing(state, ui.procFilter)
  if (path === '/assignments' && requireRoles([ROLES.ADMIN, ROLES.MANAGER])) {
    return V.viewAssignments(state, ui.asgTab, ui.asgSelected, ui.asgFilters)
  }
  if (path === '/stops/pickup' && requireRoles([ROLES.DELIVERY])) return V.viewStops(state, 'pickup', ui.stopsFilters)
  if (path === '/stops/delivery' && requireRoles([ROLES.DELIVERY])) return V.viewStops(state, 'delivery', ui.stopsFilters)
  if (parts[0] === 'stops' && parts[1] === 'collect' && parts[2] && requireRoles([ROLES.DELIVERY])) {
    ui.collectId = parts[2]
    return V.viewCollect(state, parts[2], ui.collectQty)
  }
  if (parts[0] === 'stops' && parts[1] === 'handover' && parts[2] && requireRoles([ROLES.DELIVERY])) {
    queueMicrotask(() => openHandoverPopup(parts[2]))
    return V.viewStops(state, 'delivery', ui.stopsFilters)
  }
  if (path === '/reports') {
    if (state.session.role === ROLES.DELIVERY) return V.viewDeliveryActivity(state)
    return V.viewReports(state, ui.reportUi)
  }
  if (path === '/notifications') return V.viewNotifications(state)
  if (path === '/account') return V.viewAccount(state)
  if (path === '/receipts' && requireRoles([ROLES.CUSTOMER])) return V.viewReceipts(state)
  if (parts[0] === 'print' && parts[1]) return V.viewPrint(state, parts[1], params.type || 'receipt')
  if (path === '/setup/business' && requireRoles([ROLES.ADMIN])) return V.viewSetupBusiness(state)
  if (path === '/setup/catalog' && requireRoles([ROLES.ADMIN])) return V.viewSetupCatalog(state, ui.catalogTab, ui)
  if (path === '/setup/rates' && requireRoles([ROLES.ADMIN])) return V.viewSetupRates(state, ui)
  if (path === '/setup/discounts' && requireRoles([ROLES.ADMIN])) return V.viewSetupDiscounts(state, ui)
  if (path === '/setup/workflow' && requireRoles([ROLES.ADMIN])) return V.viewSetupWorkflow(state)
  if (path === '/setup/system' && requireRoles([ROLES.ADMIN])) return V.viewSetupSystem()

  return `<div class="empty"><strong>Not found</strong><a href="#/dashboard">Go home</a></div>`
}

function renderKeepingFilterFocus() {
  const active = document.activeElement
  const focusId = active?.id || ''
  const start = active && typeof active.selectionStart === 'number' ? active.selectionStart : null
  const end = active && typeof active.selectionEnd === 'number' ? active.selectionEnd : null
  render()
  if (!focusId) return
  const el = document.getElementById(focusId)
  if (!el) return
  el.focus()
  if (start != null && typeof el.setSelectionRange === 'function') {
    try { el.setSelectionRange(start, end ?? start) } catch (_) { /* ignore non-text inputs */ }
  }
}

function render() {
  const state = store.getState()
  if (!state.session) {
    root.innerHTML = pageContent(state) || V.viewLogin(state)
  } else {
    const content = pageContent(state)
    if (content) root.innerHTML = shell(state, content)
  }
  bind()
  // Auto-open customer create modal
  if (route().path === '/customers/new') openCustomerModal()
}

function bind() {
  const state = store.getState()

  // Login
  const loginForm = document.getElementById('login-form')
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault()
      const fd = new FormData(loginForm)
      const res = store.login(String(fd.get('identifier') || ''), String(fd.get('pin') || ''))
      if (!res.ok) {
        root.innerHTML = V.viewLogin(store.getState(), res.message)
        bind()
        return
      }
      go(res.path)
    })
    document.getElementById('toggle-pin')?.addEventListener('click', () => {
      const input = loginForm.querySelector('[name=pin]')
      input.type = input.type === 'password' ? 'text' : 'password'
    })
  }

  // Generic nav rows
  root.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => go(el.getAttribute('data-nav')))
  })

  // Qty controls (doorstep collect columns)
  const readCollectForm = () => {
    ui.collectForm = {
      pay: document.getElementById('col-pay')?.value || '',
      method: document.getElementById('col-method')?.value || 'Cash',
    }
  }
  document.getElementById('col-pay')?.addEventListener('input', readCollectForm)
  document.getElementById('col-method')?.addEventListener('change', readCollectForm)
  const syncCollectSearches = () => {
    const next = { ...ui.collectSearch }
    root.querySelectorAll('[data-collect-search]').forEach((el) => {
      next[el.getAttribute('data-collect-search')] = el.value || ''
    })
    ui.collectSearch = next
  }
  root.querySelectorAll('[data-collect-search]').forEach((el) => {
    el.addEventListener('input', () => {
      readCollectForm()
      syncCollectSearches()
      renderKeepingFilterFocus()
    })
  })
  root.querySelectorAll('[data-qty-key]').forEach((wrap) => {
    const key = wrap.getAttribute('data-qty-key')
    const input = wrap.querySelector('.qty-ctrl-input')
    const commitQty = (next, { rerender = true } = {}) => {
      readCollectForm()
      syncCollectSearches()
      const n = Math.max(0, Math.floor(Number(next) || 0))
      ui.collectQty[key] = n
      if (input) input.value = String(n)
      if (rerender) render()
    }
    wrap.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.getAttribute('data-qty'))
        commitQty((ui.collectQty[key] || 0) + delta)
      })
    })
    input?.addEventListener('input', () => {
      const raw = input.value
      if (raw === '') return
      const n = Math.max(0, Math.floor(Number(raw) || 0))
      ui.collectQty[key] = n
      readCollectForm()
      syncCollectSearches()
    })
    input?.addEventListener('change', () => {
      commitQty(input.value)
    })
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        commitQty(input.value)
        input.blur()
      }
    })
  })

  // Counter order line grid — rate from rate card, amount = qty × rate
  bindGarmentSearchCombos(state)
  bindPickupCollectLines(state)
  root.querySelectorAll('.co-service').forEach((el) => {
    el.addEventListener('change', () => {
      readCounterForm()
      syncCounterLinesFromDom()
      render()
    })
  })
  root.querySelectorAll('.co-qty').forEach((el) => {
    const onQty = () => {
      const idx = Number(el.getAttribute('data-idx'))
      if (!Number.isNaN(idx) && ui.counterLines[idx]) {
        ui.counterLines[idx].qty = Math.max(0, Number(el.value) || 0)
      }
      readCounterForm()
      updateCounterTotalsDom()
    }
    el.addEventListener('input', onQty)
    el.addEventListener('change', onQty)
  })
  bindCustomerPicker(state)
  ;['co-discount', 'co-pay', 'co-method'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', readCounterForm)
    document.getElementById(id)?.addEventListener('input', readCounterForm)
  })

  // Order filters — one control per column (G360 style)
  const applyOrderFilters = () => {
    ui.orderFilters = {
      orderNo: document.getElementById('f-order')?.value || '',
      date: document.getElementById('f-date')?.value || '',
      customer: document.getElementById('f-customer')?.value || '',
      channel: document.getElementById('f-channel')?.value || '',
      stage: document.getElementById('f-stage')?.value || '',
      pay: document.getElementById('f-pay')?.value || '',
      activeOnly: false,
    }
    renderKeepingFilterFocus()
  }
  ;['f-order', 'f-date', 'f-customer', 'f-channel', 'f-stage', 'f-pay'].forEach((id) => {
    const el = document.getElementById(id)
    if (!el) return
    const evt = (id === 'f-order' || id === 'f-customer') ? 'input' : 'change'
    el.addEventListener(evt, applyOrderFilters)
  })

  // Customer filters
  const applyCustomerFilters = () => {
    ui.customerFilters = {
      code: document.getElementById('cu-code')?.value || '',
      name: document.getElementById('cu-name')?.value || '',
      mobile: document.getElementById('cu-mobile')?.value || '',
      area: document.getElementById('cu-area')?.value || '',
      building: document.getElementById('cu-building')?.value || '',
      door: document.getElementById('cu-door')?.value || '',
      access: document.getElementById('cu-access')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  ;['cu-code', 'cu-name', 'cu-mobile', 'cu-area', 'cu-building', 'cu-door'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyCustomerFilters)
  })
  document.getElementById('cu-access')?.addEventListener('change', applyCustomerFilters)

  // Report table column filters (same pattern as Customers / Orders)
  const applyReportTableFilters = () => {
    const prev = ui.reportUi.tableFilters || {}
    ui.reportUi = {
      ...ui.reportUi,
      tableFilters: {
        ...prev,
        customer: document.getElementById('rpt-f-customer')?.value ?? prev.customer ?? '',
        orders: document.getElementById('rpt-f-orders')?.value ?? prev.orders ?? '',
        pieces: document.getElementById('rpt-f-pieces')?.value ?? prev.pieces ?? '',
        sales: document.getElementById('rpt-f-sales')?.value ?? prev.sales ?? '',
        received: document.getElementById('rpt-f-received')?.value ?? prev.received ?? '',
        outstanding: document.getElementById('rpt-f-outstanding')?.value ?? prev.outstanding ?? '',
        credit: document.getElementById('rpt-f-credit')?.value ?? prev.credit ?? '',
        net: document.getElementById('rpt-f-net')?.value ?? prev.net ?? '',
        dueCustomer: document.getElementById('rpt-f-due-customer')?.value ?? prev.dueCustomer ?? '',
        dueOrders: document.getElementById('rpt-f-due-orders')?.value ?? prev.dueOrders ?? '',
        dueOutstanding: document.getElementById('rpt-f-due-outstanding')?.value ?? prev.dueOutstanding ?? '',
        dueCredit: document.getElementById('rpt-f-due-credit')?.value ?? prev.dueCredit ?? '',
        dueNet: document.getElementById('rpt-f-due-net')?.value ?? prev.dueNet ?? '',
        salesDate: (document.getElementById('rpt-f-sales-date') || document.getElementById('rpt-f-cal-date'))?.value ?? prev.salesDate ?? '',
        salesOrders: (document.getElementById('rpt-f-sales-orders') || document.getElementById('rpt-f-cal-orders'))?.value ?? prev.salesOrders ?? '',
        salesPieces: (document.getElementById('rpt-f-sales-pieces') || document.getElementById('rpt-f-cal-pieces'))?.value ?? prev.salesPieces ?? '',
        salesAmt: (document.getElementById('rpt-f-sales-amt') || document.getElementById('rpt-f-cal-amt'))?.value ?? prev.salesAmt ?? '',
        payWhen: document.getElementById('rpt-f-pay-when')?.value ?? prev.payWhen ?? '',
        payOrder: document.getElementById('rpt-f-pay-order')?.value ?? prev.payOrder ?? '',
        payCustomer: document.getElementById('rpt-f-pay-customer')?.value ?? prev.payCustomer ?? '',
        payMethod: document.getElementById('rpt-f-pay-method')?.value ?? prev.payMethod ?? '',
        payContext: document.getElementById('rpt-f-pay-context')?.value ?? prev.payContext ?? '',
        payBy: document.getElementById('rpt-f-pay-by')?.value ?? prev.payBy ?? '',
        payAmount: document.getElementById('rpt-f-pay-amount')?.value ?? prev.payAmount ?? '',
        opsStage: document.getElementById('rpt-f-ops-stage')?.value ?? prev.opsStage ?? '',
        opsOrders: document.getElementById('rpt-f-ops-orders')?.value ?? prev.opsOrders ?? '',
        opsPieces: document.getElementById('rpt-f-ops-pieces')?.value ?? prev.opsPieces ?? '',
      },
    }
    renderKeepingFilterFocus()
  }
  ;[
    'rpt-f-customer', 'rpt-f-orders', 'rpt-f-pieces', 'rpt-f-sales', 'rpt-f-received',
    'rpt-f-outstanding', 'rpt-f-credit', 'rpt-f-net',
    'rpt-f-due-customer', 'rpt-f-due-orders', 'rpt-f-due-outstanding', 'rpt-f-due-credit', 'rpt-f-due-net',
    'rpt-f-sales-date', 'rpt-f-sales-orders', 'rpt-f-sales-pieces', 'rpt-f-sales-amt',
    'rpt-f-cal-date', 'rpt-f-cal-orders', 'rpt-f-cal-pieces', 'rpt-f-cal-amt',
    'rpt-f-pay-when', 'rpt-f-pay-order', 'rpt-f-pay-customer', 'rpt-f-pay-method',
    'rpt-f-pay-context', 'rpt-f-pay-by', 'rpt-f-pay-amount',
    'rpt-f-ops-stage', 'rpt-f-ops-orders', 'rpt-f-ops-pieces',
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyReportTableFilters)
  })

  // Counter order
  document.getElementById('co-submit')?.addEventListener('click', () => {
    syncCounterLinesFromDom()
    readCounterForm()
    const lines = ui.counterLines
      .filter((r) => r.garmentId && r.serviceId && Number(r.qty) > 0)
      .map((r) => ({ garmentId: r.garmentId, serviceId: r.serviceId, quantity: Number(r.qty) }))
    const res = store.createCounterOrder({
      customerId: ui.counterForm.customerId || document.getElementById('co-customer')?.value,
      lines,
      discountId: ui.counterForm.discountId || null,
      paymentAmount: ui.counterForm.pay,
      paymentMethod: ui.counterForm.method || document.getElementById('co-method')?.value,
    })
    if (res.ok) {
      ui.counterLines = [{ id: 'ln0', garmentId: '', serviceId: '', qty: 1 }]
      ui.counterForm = {}
      // Shop / counter intake starts at Received
      go(`#/orders/${res.order.id}/receive`)
    } else store.toast(res.message || 'Failed', 'err')
  })

  // Pickup request
  document.getElementById('pr-customer')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions[0]
    const addr = document.getElementById('pr-addr')
    if (addr) addr.value = opt?.dataset.addr || ''
  })
  document.getElementById('pr-submit')?.addEventListener('click', () => {
    const isCustomer = state.session.role === ROLES.CUSTOMER
    const res = store.createPickupRequest({
      customerId: document.getElementById('pr-customer')?.value,
      preferredTime: preferredDateTimeValue(document.getElementById('pr-datetime')),
      landmark: document.getElementById('pr-landmark')?.value,
      notes: document.getElementById('pr-notes')?.value,
      assignedDeliveryId: document.getElementById('pr-driver')?.value || null,
    })
    if (res.ok) go(isCustomer ? `#/orders/${res.order.id}` : '#/assignments')
    else store.toast(res.message || 'Failed', 'err')
  })

  // Collect
  document.getElementById('col-submit')?.addEventListener('click', () => {
    const orderId = document.getElementById('col-submit').dataset.id
    const lines = Object.entries(ui.collectQty).filter(([, q]) => q > 0).map(([k, quantity]) => {
      const [garmentId, serviceId] = k.split('|')
      return { garmentId, serviceId, quantity }
    })
    const res = store.collectDoorstep({
      orderId,
      lines,
      paymentAmount: document.getElementById('col-pay')?.value,
      paymentMethod: document.getElementById('col-method')?.value,
    })
    if (res.ok) {
      ui.collectQty = {}
      ui.collectForm = { pay: '', method: 'Cash' }
      ui.collectSearch = {}
      go('#/stops/pickup')
    } else store.toast(res.message || 'Failed', 'err')
  })

  // Processing filter
  root.querySelectorAll('[data-proc-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.procFilter = btn.getAttribute('data-proc-filter')
      render()
    })
  })

  // Requested → status Requested + assign → next: Collect
  document.getElementById('pa-save')?.addEventListener('click', () => {
    const orderId = document.getElementById('pa-save').getAttribute('data-id')
    const driverId = document.getElementById('pa-driver')?.value
    const status = document.getElementById('pa-status')?.value || 'Pickup Requested'
    if (!driverId) return store.toast('Select a delivery person', 'err')
    if (status !== 'Pickup Requested') return store.toast('Select Requested status', 'err')
    store.assignPickups([orderId], driverId)
    ui.pickupCollectOrderId = null
    go(`#/orders/${orderId}/collect`)
  })

  // Collected → status Collected + items → next: Receive
  document.getElementById('pc-save')?.addEventListener('click', () => {
    syncPickupCollectLinesFromDom()
    const orderId = document.getElementById('pc-save').getAttribute('data-id')
    const status = document.getElementById('pc-status')?.value || 'Collected'
    if (status !== 'Collected') return store.toast('Select Collected to submit', 'err')
    const lines = (ui.pickupCollectLines || [])
      .filter((r) => r.garmentId && r.serviceId && Number(r.qty) > 0)
      .map((r) => ({ garmentId: r.garmentId, serviceId: r.serviceId, quantity: Number(r.qty) }))
    const res = store.collectDoorstep({
      orderId,
      lines,
      paymentAmount: document.getElementById('pc-pay')?.value,
      paymentMethod: document.getElementById('pc-method')?.value,
    })
    if (res.ok) {
      ui.pickupCollectOrderId = null
      ui.pickupCollectLines = null
      go(`#/orders/${orderId}/receive`)
    } else store.toast(res.message || 'Failed', 'err')
  })

  const takeStagePayment = (orderId, payElId, methodElId, context) => {
    const amount = document.getElementById(payElId)?.value
    if (amount === '' || amount == null || Number(amount) <= 0) return
    store.recordPayment({
      orderId,
      amount,
      method: document.getElementById(methodElId)?.value || 'Cash',
      context,
    })
  }

  // Received → status Received + remark → update status (+ optional payment)
  document.getElementById('prcv-save')?.addEventListener('click', () => {
    const orderId = document.getElementById('prcv-save').getAttribute('data-id')
    const status = document.getElementById('prcv-status')?.value || 'Received'
    if (status !== 'Received') return store.toast('Select Received to submit', 'err')
    const remark = document.getElementById('prcv-remark')?.value || ''
    const res = store.progressStage(orderId, 'Received', remark)
    if (!res.ok) return store.toast(res.message || 'Failed', 'err')
    takeStagePayment(orderId, 'prcv-pay', 'prcv-method', 'received')
    go(`#/orders/${orderId}/progress`)
  })

  // In Progress → dropdown only In Progress | Out for Delivery (+ optional payment)
  document.getElementById('pstg-save')?.addEventListener('click', () => {
    const btn = document.getElementById('pstg-save')
    const orderId = btn.getAttribute('data-id')
    const target = document.getElementById('pstg-status')?.value || btn.getAttribute('data-target')
    const order = store.getState().orders.find((o) => o.id === orderId)
    if (!target) return store.toast('Select a status', 'err')
    if (target === 'In Progress' && order?.laundryStatus === 'In Progress') {
      return store.toast('Select Out for Delivery to move next', 'err')
    }
    const remark = document.getElementById('pstg-remark')?.value || ''

    const advance = (stage, note = '') => store.progressStage(orderId, stage, note)
    let res = { ok: true }
    if (target === 'In Progress') {
      res = advance('In Progress', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      takeStagePayment(orderId, 'pstg-pay', 'pstg-method', 'in_progress')
      go(`#/orders/${orderId}/progress`)
    } else if (target === 'Out for Delivery') {
      if (order?.laundryStatus === 'Received') {
        res = advance('In Progress')
        if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      }
      const cur = store.getState().orders.find((o) => o.id === orderId)
      if (cur?.laundryStatus === 'In Progress') {
        res = advance('Ready')
        if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      }
      res = advance('Out for Delivery', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      takeStagePayment(orderId, 'pstg-pay', 'pstg-method', 'dispatch')
      go(`#/orders/${orderId}/dispatch`)
    } else {
      return store.toast('Select In Progress or Out for Delivery', 'err')
    }
  })

  // Out for Delivery → update status / move next (Delivered) (+ optional payment)
  document.getElementById('ostg-save')?.addEventListener('click', () => {
    const btn = document.getElementById('ostg-save')
    const orderId = btn.getAttribute('data-id')
    const target = document.getElementById('ostg-status')?.value || btn.getAttribute('data-target')
    if (!target || target === store.getState().orders.find((o) => o.id === orderId)?.laundryStatus) {
      return store.toast('Select the next status', 'err')
    }
    const remark = document.getElementById('ostg-remark')?.value || ''
    const res = store.progressStage(orderId, target, remark)
    if (!res.ok) return store.toast(res.message || 'Failed', 'err')
    takeStagePayment(orderId, 'ostg-pay', 'ostg-method', target === 'Delivered' ? 'handover' : 'dispatch')
    if (target === 'Delivered') go(`#/orders/${orderId}/delivered`)
    else go(`#/orders/${orderId}/dispatch`)
  })

  // Assignments
  root.querySelectorAll('[data-asg-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.asgTab = btn.getAttribute('data-asg-tab')
      ui.asgFilters = {}
      ui.asgSelected = []
      render()
    })
  })
  const applyAsgFilters = () => {
    ui.asgFilters = {
      date: document.getElementById('asg-f-date')?.value || '',
      orderNo: document.getElementById('asg-f-order')?.value || '',
      customer: document.getElementById('asg-f-customer')?.value || '',
      mobile: document.getElementById('asg-f-mobile')?.value || '',
      area: document.getElementById('asg-f-area')?.value || '',
      building: document.getElementById('asg-f-building')?.value || '',
      door: document.getElementById('asg-f-door')?.value || '',
      notes: document.getElementById('asg-f-notes')?.value || '',
      time: document.getElementById('asg-f-time')?.value || '',
      landmark: document.getElementById('asg-f-landmark')?.value || '',
      assign: document.getElementById('asg-f-assign')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  ;['asg-f-order', 'asg-f-customer', 'asg-f-mobile', 'asg-f-area', 'asg-f-building', 'asg-f-door', 'asg-f-notes', 'asg-f-time', 'asg-f-landmark'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyAsgFilters)
  })
  document.getElementById('asg-f-date')?.addEventListener('change', applyAsgFilters)
  document.getElementById('asg-f-assign')?.addEventListener('change', applyAsgFilters)

  // Catalog tabs + filters
  root.querySelectorAll('[data-cat-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.catalogTab = btn.getAttribute('data-cat-tab')
      ui.catalogFilters = { name: '', status: '' }
      render()
    })
  })
  const applyCatalogFilters = () => {
    ui.catalogFilters = {
      name: document.getElementById('cat-f-name')?.value || '',
      status: document.getElementById('cat-f-status')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  document.getElementById('cat-f-name')?.addEventListener('input', applyCatalogFilters)
  document.getElementById('cat-f-status')?.addEventListener('change', applyCatalogFilters)

  const applyRatesFilters = () => {
    ui.ratesFilters = {
      garment: document.getElementById('rate-f-garment')?.value || '',
      service: document.getElementById('rate-f-service')?.value || '',
      status: document.getElementById('rate-f-status')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  document.getElementById('rate-f-garment')?.addEventListener('input', applyRatesFilters)
  document.getElementById('rate-f-service')?.addEventListener('input', applyRatesFilters)
  document.getElementById('rate-f-status')?.addEventListener('change', applyRatesFilters)

  const applyDiscountsFilters = () => {
    ui.discountsFilters = {
      name: document.getElementById('disc-f-name')?.value || '',
      type: document.getElementById('disc-f-type')?.value || '',
      status: document.getElementById('disc-f-status')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  document.getElementById('disc-f-name')?.addEventListener('input', applyDiscountsFilters)
  document.getElementById('disc-f-type')?.addEventListener('change', applyDiscountsFilters)
  document.getElementById('disc-f-status')?.addEventListener('change', applyDiscountsFilters)

  const applyStaffFilters = () => {
    ui.staffFilters = {
      name: document.getElementById('staff-f-name')?.value || '',
      login: document.getElementById('staff-f-login')?.value || '',
      mobile: document.getElementById('staff-f-mobile')?.value || '',
      role: document.getElementById('staff-f-role')?.value || '',
      status: document.getElementById('staff-f-status')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  ;['staff-f-name', 'staff-f-login', 'staff-f-mobile'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyStaffFilters)
  })
  document.getElementById('staff-f-role')?.addEventListener('change', applyStaffFilters)
  document.getElementById('staff-f-status')?.addEventListener('change', applyStaffFilters)

  const applyDriverDashFilters = () => {
    ui.driverDash = {
      building: document.getElementById('dd-building')?.value || '',
      sort: document.getElementById('dd-sort')?.value === 'order' ? 'order' : 'building',
    }
    render()
  }
  document.getElementById('dd-building')?.addEventListener('change', applyDriverDashFilters)
  document.getElementById('dd-sort')?.addEventListener('change', applyDriverDashFilters)

  const applyStopsFilters = () => {
    ui.stopsFilters = {
      orderNo: document.getElementById('stop-f-order')?.value || '',
      customer: document.getElementById('stop-f-customer')?.value || '',
      mobile: document.getElementById('stop-f-mobile')?.value || '',
      area: document.getElementById('stop-f-area')?.value || '',
      building: document.getElementById('stop-f-building')?.value || '',
      door: document.getElementById('stop-f-door')?.value || '',
      notes: document.getElementById('stop-f-notes')?.value || '',
      time: document.getElementById('stop-f-time')?.value || '',
      landmark: document.getElementById('stop-f-landmark')?.value || '',
      status: document.getElementById('stop-f-status')?.value || '',
    }
    renderKeepingFilterFocus()
  }
  ;['stop-f-order', 'stop-f-customer', 'stop-f-mobile', 'stop-f-area', 'stop-f-building', 'stop-f-door', 'stop-f-notes', 'stop-f-time', 'stop-f-landmark'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', applyStopsFilters)
  })
  document.getElementById('stop-f-status')?.addEventListener('change', applyStopsFilters)

  if (document.getElementById('biz-currency') || document.getElementById('biz-timezone')) {
    bindSearchSelects(root, {
      optionsByAttr: {
        'data-biz-currency': CURRENCIES.map((c) => ({ id: c.code, name: `${c.code} — ${c.name}` })),
        'data-biz-timezone': allTimeZones().map((tz) => ({ id: tz, name: timeZoneLabel(tz) })),
      },
    })
  }

  // Global actions
  root.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (el.tagName === 'INPUT' && el.type === 'checkbox') return
      if (el.tagName === 'SELECT') return
      const action = el.getAttribute('data-action')
      handleAction(action, el, e)
    })
    if (el.tagName === 'SELECT' && el.getAttribute('data-action') === 'assign-delivery') {
      el.addEventListener('change', () => {
        if (el.value) store.assignDelivery(el.getAttribute('data-id'), el.value)
      })
    }
    if (el.tagName === 'SELECT' && el.getAttribute('data-action') === 'rpt-group-by') {
      el.addEventListener('change', () => handleAction('rpt-group-by', el))
    }
    if (el.tagName === 'INPUT' && el.getAttribute('data-action') === 'rpt-cal-busy') {
      el.addEventListener('change', () => handleAction('rpt-cal-busy', el))
    }
  })

  root.querySelectorAll('[data-copy-wa]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(decodeURIComponent(btn.getAttribute('data-copy-wa')))
      store.toast('Message copied')
    })
  })

}

function handleAction(action, el) {
  const state = store.getState()
  const id = el.getAttribute('data-id')

  if (action === 'co-add-customer') {
    readCounterForm()
    syncCounterLinesFromDom()
    openCustomerModal(null, {
      onSaved: (customer) => {
        ui.counterForm = { ...ui.counterForm, customerId: customer.id }
        render()
      },
    })
    return
  }
  if (action === 'co-add-line') {
    readCounterForm()
    syncCounterLinesFromDom()
    ui.counterLines.push({ id: `ln${Date.now()}`, garmentId: '', serviceId: '', qty: 1 })
    render()
    return
  }
  if (action === 'co-del-line') {
    readCounterForm()
    syncCounterLinesFromDom()
    const idx = Number(el.getAttribute('data-idx'))
    ui.counterLines = ui.counterLines.filter((_, i) => i !== idx)
    if (!ui.counterLines.length) {
      ui.counterLines = [{ id: `ln${Date.now()}`, garmentId: '', serviceId: '', qty: 1 }]
    }
    render()
    return
  }
  if (action === 'page-back') {
    if (window.history.length > 1) window.history.back()
    else go(state.session?.role === ROLES.CUSTOMER ? '/home' : '/dashboard')
    return
  }
  if (action === 'logout') {
    ui.profileMenuOpen = false
    store.logout()
    go('/login')
    return
  }
  if (action === 'toggle-profile-menu') {
    ui.profileMenuOpen = !ui.profileMenuOpen
    render()
    return
  }
  if (action === 'close-profile-menu') {
    ui.profileMenuOpen = false
    render()
    return
  }
  if (action === 'set-accent') {
    const accent = el.getAttribute('data-accent') || '#1f9d57'
    store.saveTheme(state.theme || 'light', accent)
    return
  }
  if (action === 'profile-reset-pin') {
    store.toast('Reset password is available from your admin')
    return
  }
  if (action === 'profile-app-tour') {
    ui.profileMenuOpen = false
    store.toast('App tour coming soon')
    render()
    return
  }
  if (action === 'toggle-theme') {
    const next = state.theme === 'graphite' ? 'light' : 'graphite'
    store.saveTheme(next, state.accent)
    return
  }
  if (action === 'save-theme') {
    store.saveTheme(document.getElementById('th-theme').value, document.getElementById('th-accent').value)
    return
  }
  if (action === 'pickup-collect') {
    openCollectedPopup(id)
    return
  }
  if (action === 'pickup-receive') {
    openStageFlowPopup(id, 'receive')
    return
  }
  if (action === 'order-progress') {
    openStageFlowPopup(id, 'progress')
    return
  }
  if (action === 'order-dispatch') {
    openStageFlowPopup(id, 'dispatch')
    return
  }
  if (action === 'order-delivered') {
    openStageFlowPopup(id, 'delivered')
    return
  }
  if (action === 'order-drawer') {
    const order = state.orders.find((o) => o.id === id)
    const stage = el.getAttribute('data-stage') || ''
    const stepState = el.getAttribute('data-step-state') || ''
    if (order?.channel === 'pickup' && order.laundryStatus === 'Pickup Requested' && stage !== 'Collected') {
      go(`#/orders/${id}`)
      return
    }
    openOrderDrawer(id, stage)
    return
  }
  if (action === 'pc-add-line') {
    syncPickupCollectLinesFromDom()
    ui.pickupCollectLines = ui.pickupCollectLines || []
    ui.pickupCollectLines.push({ id: `pc${Date.now()}`, garmentId: '', serviceId: '', qty: 1 })
    render()
    return
  }
  if (action === 'pc-del-line') {
    syncPickupCollectLinesFromDom()
    const idx = Number(el.getAttribute('data-idx'))
    ui.pickupCollectLines = (ui.pickupCollectLines || []).filter((_, i) => i !== idx)
    if (!ui.pickupCollectLines.length) {
      ui.pickupCollectLines = [{ id: `pc${Date.now()}`, garmentId: '', serviceId: '', qty: 1 }]
    }
    render()
    return
  }
  if (action === 'stage') {
    const stage = el.getAttribute('data-stage')
    if (stage === 'Collected') {
      openCollectedPopup(id)
      return
    }
    if (stage === 'Received') {
      openStageFlowPopup(id, 'receive')
      return
    }
    if (stage === 'In Progress') {
      openStageFlowPopup(id, 'progress')
      return
    }
    if (stage === 'Out for Delivery') {
      openStageFlowPopup(id, 'dispatch')
      return
    }
    if (stage === 'Delivered') {
      openStageFlowPopup(id, 'delivered')
      return
    }
    if (state.settings.confirmStageChange && !confirm(`Move to ${stage}?`)) return
    store.progressStage(id, stage)
    return
  }
  if (action === 'pay') {
    const due = el.getAttribute('data-due')
    const amount = prompt('Payment amount', due)
    if (amount == null) return
    const method = prompt('Method (Cash/Card/Bank Transfer/Other)', 'Cash') || 'Cash'
    store.recordPayment({ orderId: id, amount, method })
    return
  }
  if (action === 'apply-credit') {
    store.applyCreditToOrder(id, el.getAttribute('data-amt'))
    return
  }
  if (action === 'proc-open') {
    go(`#/orders/${id}`)
    return
  }
  if (action === 'dash-refresh') {
    render()
    return
  }
  if (action === 'driver-cash-hint') {
    const uid = state.session.id
    const myCash = state.orders.reduce((s, o) => s + (o.payments || [])
      .filter((p) => p.actorId === uid && p.method === 'Cash' && ['collect', 'handover', 'doorstep'].includes(p.context))
      .reduce((a, p) => a + (Number(p.amount) || 0), 0), 0)
    store.toast(myCash > 0
      ? `Cash held: ${money(myCash, state.business.currency)}`
      : 'No cash held')
    return
  }
  if (action === 'stops-clear-filters') {
    ui.stopsFilters = {
      orderNo: '', customer: '', mobile: '', area: '', building: '', door: '',
      notes: '', time: '', landmark: '', status: '',
    }
    render()
    return
  }
  if (action === 'handover-open') {
    openHandoverPopup(id)
    return
  }
  if (action === 'dash-toggle-stages') {
    ui.dashHideStages = !ui.dashHideStages
    render()
    return
  }
  if (action === 'dash-stage') {
    const stage = el.getAttribute('data-stage') || ''
    ui.orderFilters = {
      orderNo: '',
      date: '',
      customer: '',
      channel: '',
      pay: '',
      stage: stage === 'active' ? '' : stage,
      activeOnly: stage === 'active',
    }
    go('#/orders')
    return
  }
  if (action === 'pickup-new') {
    openPickupRequestModal()
    return
  }
  if (action === 'pickup-assign') {
    openAssignDriverModal(id, 'pickup')
    return
  }
  if (action === 'delivery-assign') {
    openAssignDriverModal(id, 'delivery')
    return
  }
  if (action === 'asg-toggle') {
    if (ui.asgSelected.includes(id)) ui.asgSelected = ui.asgSelected.filter((x) => x !== id)
    else ui.asgSelected = [...ui.asgSelected, id]
    render()
    return
  }
  if (action === 'asg-toggle-all') {
    let ids = []
    try { ids = JSON.parse(el.getAttribute('data-ids') || '[]') } catch { ids = [] }
    const allOn = ids.length && ids.every((x) => ui.asgSelected.includes(x))
    ui.asgSelected = allOn
      ? ui.asgSelected.filter((x) => !ids.includes(x))
      : [...new Set([...ui.asgSelected, ...ids])]
    render()
    return
  }
  if (action === 'asg-clear-selection') {
    ui.asgSelected = []
    render()
    return
  }
  if (action === 'asg-bulk-assign') {
    if (!ui.asgSelected.length) return store.toast('Select orders first', 'err')
    openAssignDriverModal(ui.asgSelected, ui.asgTab === 'delivery' ? 'delivery' : 'pickup')
    return
  }
  if (action === 'select-all-pickups') {
    ui.asgSelected = state.orders.filter((o) => o.laundryStatus === 'Pickup Requested').map((o) => o.id)
    render()
    return
  }
  if (action === 'assign-pickups') {
    const driverId = document.getElementById('asg-driver')?.value
    if (!ui.asgSelected.length || !driverId) return store.toast('Select pickups and a driver', 'err')
    store.assignPickups(ui.asgSelected, driverId)
    ui.asgSelected = []
    return
  }
  if (action === 'notif' || action === 'notif-open') {
    openNotificationDrawer(id)
    return
  }
  if (action === 'notif-dismiss') {
    store.dismissNotification(id)
    return
  }
  if (action === 'customer-new') { openCustomerModal(); return }
  if (action === 'customer-history') { openCustomerHistoryModal(id); return }
  if (action === 'customer-payment') { openCustomerPaymentModal(id); return }
  if (action === 'receive-payment') { openReceivePaymentPicker(); return }
  if (action === 'customer-edit') { openCustomerModal(state.customers.find((c) => c.id === id)); return }
  if (action === 'staff-new') { openStaffModal(); return }
  if (action === 'staff-edit') { openStaffModal(state.staff.find((s) => s.id === id)); return }
  if (action === 'staff-clear-filters') {
    ui.staffFilters = { name: '', login: '', mobile: '', role: '', status: '' }
    render()
    return
  }
  if (action === 'staff-toggle') {
    const item = state.staff.find((s) => s.id === id)
    if (!item) return
    if (item.id === state.session?.id && item.enabled) {
      store.toast('You cannot disable your own account', 'err')
      return
    }
    store.set({ staff: state.staff.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)) })
    store.toast(item.enabled ? 'Disabled' : 'Enabled')
    return
  }
  if (action === 'staff-delete') {
    const item = state.staff.find((s) => s.id === id)
    if (!item) return
    if (item.id === state.session?.id) {
      store.toast('You cannot delete your own account', 'err')
      return
    }
    if (!confirm(`Delete ${item.name}? This cannot be undone.`)) return
    store.set({ staff: state.staff.filter((s) => s.id !== id) })
    store.toast('Deleted')
    return
  }
  if (action === 'save-business') {
    const currency = String(document.getElementById('biz-currency')?.value || 'AED').toUpperCase().trim() || 'AED'
    const timeZone = String(document.getElementById('biz-timezone')?.value || 'Asia/Dubai').trim() || 'Asia/Dubai'
    store.set({
      business: {
        ...state.business,
        name: document.getElementById('biz-name').value,
        phone: document.getElementById('biz-phone').value,
        address: document.getElementById('biz-address').value,
        currency,
        timeZone,
        receiptIdentity: document.getElementById('biz-receipt').value,
      },
      rates: state.rates.map((r) => ({ ...r, currency })),
    })
    store.toast('Business settings saved')
    return
  }
  if (action === 'save-workflow') {
    store.set({
      settings: {
        ...state.settings,
        workflowMode: document.getElementById('wf-mode').value,
        confirmStageChange: document.getElementById('wf-confirm').value === '1',
      },
    })
    store.toast('Workflow settings saved')
    return
  }
  if (action === 'reset-demo') {
    if (document.getElementById('reset-text')?.value !== 'RESET') {
      store.toast('Type RESET exactly to confirm', 'err')
      return
    }
    store.resetDemoData()
    return
  }
  if (action === 'catalog-view') {
    ui.catalogViewMode = el.getAttribute('data-mode') === 'card' ? 'card' : 'table'
    render()
    return
  }
  if (action === 'catalog-clear-filters') {
    ui.catalogFilters = { name: '', status: '' }
    render()
    return
  }
  if (action === 'catalog-add') {
    openCatalogItemModal(null, ui.catalogTab)
    return
  }
  if (action === 'catalog-edit') {
    const tab = el.getAttribute('data-tab') || ui.catalogTab
    const list = tab === 'garments' ? state.garments : state.services
    openCatalogItemModal(list.find((x) => x.id === id) || null, tab)
    return
  }
  if (action === 'catalog-toggle') {
    const tab = el.getAttribute('data-tab')
    if (tab === 'garments') {
      const item = state.garments.find((g) => g.id === id)
      store.set({ garments: state.garments.map((g) => (g.id === id ? { ...g, active: !g.active } : g)) })
      store.toast(item?.active ? 'Disabled' : 'Enabled')
    } else {
      const item = state.services.find((g) => g.id === id)
      store.set({ services: state.services.map((g) => (g.id === id ? { ...g, active: !g.active } : g)) })
      store.toast(item?.active ? 'Disabled' : 'Enabled')
    }
    return
  }
  if (action === 'catalog-delete') {
    const tab = el.getAttribute('data-tab') || ui.catalogTab
    const list = tab === 'garments' ? state.garments : state.services
    const item = list.find((x) => x.id === id)
    if (!item) return
    if (!confirm(`Delete ${item.name}? This cannot be undone.`)) return
    if (tab === 'garments') store.set({ garments: state.garments.filter((g) => g.id !== id) })
    else store.set({ services: state.services.filter((g) => g.id !== id) })
    store.toast('Deleted')
    return
  }
  if (action === 'rates-view') {
    ui.ratesViewMode = el.getAttribute('data-mode') === 'card' ? 'card' : 'table'
    render()
    return
  }
  if (action === 'rates-clear-filters') {
    ui.ratesFilters = { garment: '', service: '', status: '' }
    render()
    return
  }
  if (action === 'rate-add') {
    openRateModal(null)
    return
  }
  if (action === 'rate-edit') {
    openRateModal(state.rates.find((r) => r.id === id) || null)
    return
  }
  if (action === 'rate-toggle') {
    const item = state.rates.find((r) => r.id === id)
    store.set({ rates: state.rates.map((r) => (r.id === id ? { ...r, active: r.active === false } : r)) })
    store.toast(item?.active === false ? 'Enabled' : 'Disabled')
    return
  }
  if (action === 'rate-delete') {
    const item = state.rates.find((r) => r.id === id)
    if (!item) return
    const g = state.garments.find((x) => x.id === item.garmentId)?.name || item.garmentId
    const s = state.services.find((x) => x.id === item.serviceId)?.name || item.serviceId
    if (!confirm(`Delete rate for ${g} / ${s}? This cannot be undone.`)) return
    store.set({ rates: state.rates.filter((r) => r.id !== id) })
    store.toast('Deleted')
    return
  }
  if (action === 'discounts-view') {
    ui.discountsViewMode = el.getAttribute('data-mode') === 'card' ? 'card' : 'table'
    render()
    return
  }
  if (action === 'discounts-clear-filters') {
    ui.discountsFilters = { name: '', type: '', status: '' }
    render()
    return
  }
  if (action === 'discount-add') {
    openDiscountModal(null)
    return
  }
  if (action === 'discount-edit') {
    openDiscountModal(state.discounts.find((d) => d.id === id) || null)
    return
  }
  if (action === 'discount-toggle') {
    const item = state.discounts.find((d) => d.id === id)
    store.set({ discounts: state.discounts.map((d) => (d.id === id ? { ...d, active: !d.active } : d)) })
    store.toast(item?.active ? 'Disabled' : 'Enabled')
    return
  }
  if (action === 'discount-delete') {
    const item = state.discounts.find((d) => d.id === id)
    if (!item) return
    if (!confirm(`Delete ${item.name}? This cannot be undone.`)) return
    store.set({ discounts: state.discounts.filter((d) => d.id !== id) })
    store.toast('Deleted')
    return
  }
  if (action === 'rpt-tab') {
    ui.reportUi = { ...ui.reportUi, tab: el.getAttribute('data-value') }
    render()
    return
  }
  if (action === 'rpt-sales-view') {
    ui.reportUi = { ...ui.reportUi, tab: 'Sales', salesView: el.getAttribute('data-value') || 'Sales Summary' }
    render()
    return
  }
  if (action === 'rpt-preset') {
    ui.reportUi = { ...ui.reportUi, preset: el.getAttribute('data-value') }
    render()
    return
  }
  if (action === 'rpt-group-by') {
    ui.reportUi = { ...ui.reportUi, groupBy: el.value || 'Day' }
    render()
    return
  }
  if (action === 'rpt-cal-prev' || action === 'rpt-cal-next' || action === 'rpt-cal-today') {
    const todayStr = todayYmd(businessTimeZone(state))
    const cur = ui.reportUi.calMonth && /^\d{4}-\d{2}$/.test(ui.reportUi.calMonth)
      ? ui.reportUi.calMonth
      : todayStr.slice(0, 7)
    let [y, mth] = cur.split('-').map(Number)
    if (action === 'rpt-cal-today') {
      ui.reportUi = {
        ...ui.reportUi,
        tab: 'Calendar',
        calMonth: todayStr.slice(0, 7),
        calDay: todayStr,
      }
      render()
      openCalendarDayPopup(todayStr)
    } else {
      const d = new Date(y, mth - 1 + (action === 'rpt-cal-next' ? 1 : -1), 1)
      ui.reportUi = {
        ...ui.reportUi,
        tab: 'Calendar',
        calMonth: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        calDay: '',
      }
      closeCalendarDayPopup()
      render()
    }
    return
  }
  if (action === 'rpt-cal-day') {
    const day = el.getAttribute('data-value') || ''
    const same = ui.reportUi.calDay === day
    ui.reportUi = {
      ...ui.reportUi,
      tab: 'Calendar',
      calDay: same ? '' : day,
      calMonth: day ? day.slice(0, 7) : ui.reportUi.calMonth,
    }
    render()
    if (same) closeCalendarDayPopup()
    else openCalendarDayPopup(day)
    return
  }
  if (action === 'rpt-cal-day-prev' || action === 'rpt-cal-day-next') {
    const fallback = todayYmd(businessTimeZone(state))
    const base = ui.reportUi.calDay || fallback
    const d = new Date(`${base}T12:00:00`)
    d.setDate(d.getDate() + (action === 'rpt-cal-day-next' ? 1 : -1))
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    ui.reportUi = {
      ...ui.reportUi,
      tab: 'Calendar',
      calDay: ymd,
      calMonth: ymd.slice(0, 7),
    }
    render()
    openCalendarDayPopup(ymd)
    return
  }
  if (action === 'rpt-cal-busy') {
    ui.reportUi = { ...ui.reportUi, tab: 'Calendar', calBusyOnly: !!el.checked }
    render()
    return
  }
  if (action === 'rpt-custom-apply') {
    ui.reportUi = {
      ...ui.reportUi,
      preset: 'Custom',
      customFrom: document.getElementById('rpt-from')?.value || '',
      customTo: document.getElementById('rpt-to')?.value || '',
    }
    render()
    return
  }
  if (action === 'demo-login') {
    const login = el.getAttribute('data-login') || ''
    const pin = el.getAttribute('data-pin') || ''
    const idInput = document.querySelector('#login-form [name=identifier]')
    const pinInput = document.querySelector('#login-form [name=pin]')
    if (idInput) idInput.value = login
    if (pinInput) pinInput.value = pin
    const res = store.login(login, pin)
    if (!res.ok) {
      root.innerHTML = V.viewLogin(store.getState(), res.message)
      bind()
      return
    }
    go(res.path)
    return
  }
  if (action === 'orders-view') {
    const mode = el.getAttribute('data-mode')
    ui.ordersViewMode = mode === 'progress' || mode === 'modern' ? mode : 'standard'
    render()
    return
  }
  if (action === 'invoice-doc') {
    openInvoiceDocModal(id || el.getAttribute('data-id'))
    return
  }
  if (action === 'export') {
    exportCurrentReport(el.getAttribute('data-fmt') || 'PDF')
    return
  }
  if (action === 'customer-pay') {
    store.recordCustomerPayment({
      customerId: document.getElementById('cp-customer').value,
      amount: document.getElementById('cp-amt').value,
      method: document.getElementById('cp-method').value,
    })
  }
}

function bindGarmentSearchCombos(state) {
  const garments = state.garments.filter((g) => g.active)
  root.querySelectorAll('.search-combo[data-kind="garment"]').forEach((wrap) => {
    const idx = Number(wrap.getAttribute('data-idx'))
    const hidden = wrap.querySelector('.co-garment')
    const search = wrap.querySelector('.co-garment-search')
    const dd = wrap.querySelector('.search-combo-dd')
    if (!hidden || !search || !dd) return

    const paint = (q = '') => {
      const query = q.trim().toLowerCase()
      const list = garments.filter((g) => !query || g.name.toLowerCase().includes(query))
      if (!list.length) {
        dd.innerHTML = `<div class="empty-opt">No garments found</div>`
      } else {
        dd.innerHTML = list.map((g) =>
          `<button type="button" data-id="${esc(g.id)}" class="${g.id === hidden.value ? 'active' : ''}">${esc(g.name)}</button>`
        ).join('')
      }
      dd.hidden = false
      dd.querySelectorAll('button[data-id]').forEach((btn) => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          const g = garments.find((x) => x.id === btn.getAttribute('data-id'))
          if (!g) return
          hidden.value = g.id
          search.value = g.name
          dd.hidden = true
          readCounterForm()
          syncCounterLinesFromDom()
          const row = ui.counterLines[idx]
          if (row?.garmentId && !row.serviceId) row.serviceId = defaultServiceId(state)
          render()
        })
      })
    }

    search.addEventListener('focus', () => paint(hidden.value ? '' : search.value))
    search.addEventListener('click', () => paint(hidden.value ? '' : search.value))
    search.addEventListener('input', () => {
      hidden.value = ''
      if (ui.counterLines[idx]) ui.counterLines[idx].garmentId = ''
      paint(search.value)
      updateCounterTotalsDom()
    })
    search.addEventListener('blur', () => {
      setTimeout(() => { dd.hidden = true }, 120)
      if (!hidden.value) {
        search.value = ''
        if (ui.counterLines[idx]) ui.counterLines[idx].garmentId = ''
        updateCounterTotalsDom()
      } else {
        const g = garments.find((x) => x.id === hidden.value)
        if (g) search.value = g.name
      }
    })
  })
}

function bindPickupCollectLines(state) {
  const garments = state.garments.filter((g) => g.active)
  root.querySelectorAll('.search-combo[data-kind="pc-garment"]').forEach((wrap) => {
    const idx = Number(wrap.getAttribute('data-idx'))
    const hidden = wrap.querySelector('.pc-garment')
    const search = wrap.querySelector('.pc-garment-search')
    const dd = wrap.querySelector('.search-combo-dd')
    if (!hidden || !search || !dd) return

    const paint = (q = '') => {
      const query = q.trim().toLowerCase()
      const list = garments.filter((g) => !query || g.name.toLowerCase().includes(query))
      dd.innerHTML = list.length
        ? list.map((g) => `<button type="button" data-id="${esc(g.id)}" class="${g.id === hidden.value ? 'active' : ''}">${esc(g.name)}</button>`).join('')
        : `<div class="empty-opt">No garments found</div>`
      dd.hidden = false
      dd.querySelectorAll('button[data-id]').forEach((btn) => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          const g = garments.find((x) => x.id === btn.getAttribute('data-id'))
          if (!g) return
          hidden.value = g.id
          search.value = g.name
          dd.hidden = true
          syncPickupCollectLinesFromDom()
          const row = ui.pickupCollectLines?.[idx]
          if (row) {
            row.garmentId = g.id
            if (!row.serviceId) row.serviceId = defaultServiceId(state)
          }
          render()
        })
      })
    }

    search.addEventListener('focus', () => paint(hidden.value ? '' : search.value))
    search.addEventListener('click', () => paint(hidden.value ? '' : search.value))
    search.addEventListener('input', () => {
      hidden.value = ''
      if (ui.pickupCollectLines?.[idx]) ui.pickupCollectLines[idx].garmentId = ''
      paint(search.value)
      updatePickupCollectTotalsDom()
    })
    search.addEventListener('blur', () => {
      setTimeout(() => { dd.hidden = true }, 120)
      if (!hidden.value) {
        search.value = ''
        if (ui.pickupCollectLines?.[idx]) ui.pickupCollectLines[idx].garmentId = ''
        updatePickupCollectTotalsDom()
      } else {
        const g = garments.find((x) => x.id === hidden.value)
        if (g) search.value = g.name
      }
    })
  })

  root.querySelectorAll('.pc-service').forEach((el) => {
    el.addEventListener('change', () => {
      syncPickupCollectLinesFromDom()
      render()
    })
  })
  root.querySelectorAll('.pc-qty').forEach((el) => {
    el.addEventListener('input', () => {
      const idx = Number(el.getAttribute('data-idx'))
      if (ui.pickupCollectLines?.[idx]) {
        ui.pickupCollectLines[idx].qty = Math.max(0, Number(el.value) || 0)
      }
      updatePickupCollectTotalsDom()
    })
    el.addEventListener('change', () => {
      syncPickupCollectLinesFromDom()
      updatePickupCollectTotalsDom()
    })
  })
}

function bindCustomerPicker(state) {
  const search = document.getElementById('co-customer-search')
  const hidden = document.getElementById('co-customer')
  const dd = document.getElementById('co-customer-dd')
  if (!search || !hidden || !dd) return

  const labelFor = (c) => `${c.code} — ${c.name}`
  const renderOptions = (q = '') => {
    const query = q.trim().toLowerCase()
    const list = state.customers.filter((c) => {
      if (!query) return true
      return [c.code, c.name, c.mobile, c.building, c.area]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
    }).slice(0, 40)
    if (!list.length) {
      dd.innerHTML = `<div class="empty-opt">No customers found</div>`
    } else {
      dd.innerHTML = list.map((c) =>
        `<button type="button" data-id="${esc(c.id)}" class="${c.id === hidden.value ? 'active' : ''}">${esc(labelFor(c))}<div style="font-size:11px;color:var(--g360-faint)">${esc(c.mobile || '')}</div></button>`
      ).join('')
    }
    dd.hidden = false
    dd.querySelectorAll('button[data-id]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault()
        const cust = state.customers.find((c) => c.id === btn.getAttribute('data-id'))
        if (!cust) return
        hidden.value = cust.id
        search.value = labelFor(cust)
        readCounterForm()
        ui.counterForm = { ...ui.counterForm, customerId: cust.id }
        dd.hidden = true
        render()
      })
    })
  }

  search.addEventListener('focus', () => renderOptions(search.value.includes('—') ? '' : search.value))
  search.addEventListener('input', () => {
    hidden.value = ''
    ui.counterForm = { ...ui.counterForm, customerId: '' }
    const dueEl = document.getElementById('co-customer-due')
    if (dueEl) {
      dueEl.value = '—'
      dueEl.classList.remove('has-due')
    }
    renderOptions(search.value)
  })
  search.addEventListener('blur', () => {
    setTimeout(() => { dd.hidden = true }, 120)
    if (!hidden.value) {
      search.value = ''
      readCounterForm()
      ui.counterForm = { ...ui.counterForm, customerId: '' }
      const dueEl = document.getElementById('co-customer-due')
      if (dueEl) {
        dueEl.value = '—'
        dueEl.classList.remove('has-due')
      }
    }
  })
}


function fmtWhen(iso) {
  return formatDateTime(iso, businessTimeZone(store.getState()))
}

function eventInfo(order, stage) {
  const hits = (order.events || []).filter((e) => e.to === stage)
  return hits.length ? hits[hits.length - 1] : null
}

function openOrderDrawer(orderId, focusStage = '') {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return
  document.querySelectorAll('[data-order-drawer]').forEach((el) => el.remove())

  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const due = orderDue(order)
  const paid = (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const credit = customerAvailableCredit(state.creditLedger, order.customerId)
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const canOps = state.session.role === ROLES.ADMIN || state.session.role === ROLES.MANAGER
  const mode = state.settings.workflowMode
  const reqEv = eventInfo(order, 'Pickup Requested')
  const colEv = eventInfo(order, 'Collected')
  const receivedAt = eventInfo(order, 'Received')?.at || (order.channel === 'counter' ? order.createdAt : null)
  const pieces = (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const channelLabel = order.channel === 'pickup' ? 'Pickup order' : 'Counter order'
  const nextHint = (() => {
    if (order.laundryStatus === 'Pickup Requested') {
      return driver ? `Awaiting collection by ${driver.name}` : 'Awaiting driver assignment / collection'
    }
    if (order.laundryStatus === 'Collected') return 'Bring garments to shop (Received)'
    if (order.laundryStatus === 'Received') return 'Start processing'
    if (order.laundryStatus === 'In Progress') return 'Mark Ready when finished'
    if (order.laundryStatus === 'Ready') return order.channel === 'pickup' ? 'Assign Delivery or Hand Over in Shop' : 'Hand to Customer'
    if (order.laundryStatus === 'Out for Delivery') return 'Complete doorstep handover'
    return 'Order complete'
  })()
  const waText = encodeURIComponent(`Hello ${order.customerName}, order ${order.orderNumber} is ${order.laundryStatus}. Total ${m(order.total)}, due ${m(due)}. — ${state.business.name}`)
  const waLink = customer?.mobile ? `https://wa.me/${customer.mobile.replace(/\D/g, '')}?text=${waText}` : null
  const focus = focusStage || order.laundryStatus
  const hasCollected = !!colEv || ((order.items || []).length > 0 && order.channel === 'pickup' && !['Pickup Requested'].includes(order.laundryStatus))
  const collectorName = colEv?.actorName || (hasCollected ? (driver?.name || '—') : null)
  const collectedWhen = colEv?.at || null
  const processSummary = (() => {
    const map = {}
    ;(order.items || []).forEach((it) => {
      const key = it.serviceName || 'Service'
      map[key] = (map[key] || 0) + (Number(it.quantity) || 0)
    })
    return Object.entries(map).map(([name, qty]) => `${qty} for ${name}`).join(' · ')
  })()

  const requestedBlock = order.channel === 'pickup' || reqEv ? `
        <div class="od-card od-stage-card ${focus === 'Pickup Requested' ? 'is-focus' : ''}">
          <div class="od-card-top">
            <div>
              <label>Requested</label>
              <strong>${esc(fmtWhen(reqEv?.at || (order.channel === 'pickup' ? order.createdAt : receivedAt)))}</strong>
            </div>
            ${badge('Requested', 'danger')}
          </div>
          <div class="od-kv"><span>Requested by</span><strong>${esc(reqEv?.actorName || '—')}</strong></div>
          <div class="od-kv"><span>Assigned for pickup</span><strong>${esc(driver?.name || 'Not assigned')}</strong></div>
          ${driver?.mobile ? `<div class="od-kv"><span>Driver mobile</span><strong>${esc(driver.mobile)}</strong></div>` : ''}
          ${order.preferredTime ? `<div class="od-kv"><span>Preferred window</span><strong>${esc(order.preferredTime)}</strong></div>` : ''}
          ${order.landmark ? `<div class="od-kv"><span>Landmark</span><strong>${esc(order.landmark)}</strong></div>` : ''}
          ${order.notes ? `<div class="od-kv"><span>Instructions</span><strong>${esc(order.notes)}</strong></div>` : ''}
          <div class="od-sub" style="margin-top:6px">${esc(order.addressSnapshot || '—')}</div>
        </div>` : `
        <div class="od-card od-stage-card">
          <div class="od-card-top">
            <div>
              <label>Received at shop</label>
              <strong>${esc(fmtWhen(receivedAt || order.createdAt))}</strong>
            </div>
            ${badge('Counter', 'info')}
          </div>
          <div class="od-kv"><span>Taken by</span><strong>${esc(eventInfo(order, 'Received')?.actorName || '—')}</strong></div>
        </div>`

  const collectedItemsHtml = (order.items || []).length
    ? `<div class="od-collect-table">
        <div class="od-collect-head">
          <span>Garment</span><span>Process</span><span>Qty</span><span>Rate</span><span>Amount</span>
        </div>
        ${(order.items || []).map((it) => `
          <div class="od-collect-row">
            <span>${esc(it.garmentName)}</span>
            <span class="od-process-pill">${esc(it.serviceName)}</span>
            <span>×${it.quantity}</span>
            <span>${m(it.unitRate)}</span>
            <strong>${m(it.lineTotal)}</strong>
          </div>`).join('')}
      </div>
      <div class="od-process-groups">
        ${Object.entries((order.items || []).reduce((acc, it) => {
          const k = it.serviceName || 'Process'
          if (!acc[k]) acc[k] = { qty: 0, amount: 0 }
          acc[k].qty += Number(it.quantity) || 0
          acc[k].amount += Number(it.lineTotal) || 0
          return acc
        }, {})).map(([name, g]) =>
          `<div class="od-process-chip"><span>${esc(name)}</span><strong>${g.qty} pcs · ${m(g.amount)}</strong></div>`
        ).join('')}
      </div>`
    : `<div class="od-empty-pieces">No garment lines on this collection.</div>`

  const collectedBlock = `
        <div class="od-card od-stage-card ${focus === 'Collected' ? 'is-focus' : ''}">
          <div class="od-card-top">
            <div>
              <label>Collected</label>
              <strong>${hasCollected ? esc(fmtWhen(collectedWhen || order.createdAt)) : 'Not collected yet'}</strong>
            </div>
            ${hasCollected ? badge('Collected', 'ok') : badge('Pending', 'warn')}
          </div>
          ${hasCollected ? `
            <div class="od-kv"><span>Collected by</span><strong>${esc(collectorName || '—')}</strong></div>
            <div class="od-kv"><span>When</span><strong>${esc(fmtWhen(collectedWhen))}</strong></div>
            ${colEv?.note ? `<div class="od-kv"><span>Note</span><strong>${esc(colEv.note)}</strong></div>` : ''}
            <div class="od-kv"><span>Process summary</span><strong>${esc(processSummary || '—')}</strong></div>
            <div class="od-section-label" style="margin-top:8px">Items collected (${pieces})</div>
            ${collectedItemsHtml}
          ` : `
            <div class="od-sub">Driver will capture garments and process (Wash Only / Wash + Iron / Iron Only / Dry Clean) at doorstep collection.</div>
            ${driver ? `<div class="od-kv" style="margin-top:6px"><span>Waiting on</span><strong>${esc(driver.name)}</strong></div>` : ''}
          `}
        </div>`

  const recvEv = eventInfo(order, 'Received')
  const hasReceived = !!recvEv || !['Pickup Requested', 'Collected'].includes(order.laundryStatus)
  const receivedBlock = order.channel === 'pickup' ? `
        <div class="od-card od-stage-card ${focus === 'Received' ? 'is-focus' : ''}">
          <div class="od-card-top">
            <div>
              <label>Received</label>
              <strong>${hasReceived ? esc(fmtWhen(recvEv?.at || receivedAt || order.createdAt)) : 'Not received yet'}</strong>
            </div>
            ${hasReceived ? badge('Received', 'ok') : badge('Pending', 'warn')}
          </div>
          ${hasReceived ? `
            <div class="od-kv"><span>Received by</span><strong>${esc(recvEv?.actorName || '—')}</strong></div>
            <div class="od-kv"><span>When</span><strong>${esc(fmtWhen(recvEv?.at || receivedAt))}</strong></div>
            ${recvEv?.note ? `<div class="od-kv"><span>Note</span><strong>${esc(recvEv.note)}</strong></div>` : ''}
            <div class="od-kv"><span>Process summary</span><strong>${esc(processSummary || '—')}</strong></div>
            <div class="od-section-label" style="margin-top:8px">Items received (${pieces})</div>
            ${collectedItemsHtml}
          ` : `
            <div class="od-sub">Confirm collected garments at the shop to mark Received.</div>
          `}
        </div>` : ''

  const wrap = document.createElement('div')
  wrap.setAttribute('data-order-drawer', orderId)
  wrap.innerHTML = `
    <div class="drawer-backdrop" data-close-drawer></div>
    <aside class="drawer order-drawer">
      <div class="drawer-h order-drawer-h">
        <div>
          <div class="od-eyebrow">${esc(channelLabel)}</div>
          <h2>${esc(order.orderNumber)}</h2>
        </div>
        <button type="button" class="icon-btn" data-close-drawer aria-label="Close">✕</button>
      </div>
      <div class="drawer-b">
        <div class="od-current">
          <span class="od-dot"></span>
          Current: <strong>${esc(stageShortLabel(order.laundryStatus))}</strong>
          ${focus ? `<span class="od-focus">Viewing: ${esc(stageShortLabel(focus))}</span>` : ''}
        </div>
        <div class="od-flow">${orderFlowHtml(order, mode, { canAdvance: canOps, openDrawer: false })}</div>

        <div class="od-money">
          <div class="od-money-card accent"><label>Total</label><strong>${m(order.total)}</strong></div>
          <div class="od-money-card"><label>Paid</label><strong>${m(paid)}</strong></div>
          <div class="od-money-card"><label>Due</label><strong>${m(due)}</strong></div>
          <div class="od-money-card"><label>Credit</label><strong>${m(credit)}</strong></div>
        </div>

        <div class="od-card">
          <div class="od-card-top">
            <div>
              <label>Customer</label>
              <strong>${esc(order.customerName)}</strong>
              <div class="od-sub">${esc(order.customerCode)} · ${esc(customer?.mobile || '—')}</div>
            </div>
            ${!(order.items || []).length ? `<span class="badge badge-warn">Unpriced</span>` : badge(order.paymentStatus)}
          </div>
        </div>

        ${requestedBlock}
        ${order.channel === 'pickup' || hasCollected ? collectedBlock : `
        <div class="od-section-label">Pieces ${pieces ? `(${pieces})` : ''}</div>
        ${(order.items || []).length
          ? `<div class="od-pieces">${(order.items || []).map((it) =>
              `<div class="od-piece-row">
                <span><strong>${esc(it.garmentName)}</strong><br><span class="od-process">Process: ${esc(it.serviceName)}</span></span>
                <span>×${it.quantity}</span>
                <strong>${m(it.lineTotal)}</strong>
              </div>`
            ).join('')}</div>`
          : `<div class="od-empty-pieces">No garments captured yet.</div>`}
        `}
        ${receivedBlock}

        <div class="od-next">Next action: ${esc(nextHint)}</div>

        <div class="od-actions">
          ${canOps ? `<button type="button" class="od-act" data-drawer-act="pay" data-id="${order.id}" data-due="${due}">Payment</button>` : ''}
          ${canOps ? `<button type="button" class="od-act" data-drawer-act="driver" data-id="${order.id}">Driver</button>` : ''}
          <button type="button" class="od-act" data-action="invoice-doc" data-id="${order.id}">Invoice</button>
          ${waLink
            ? `<a class="od-act" href="${waLink}" target="_blank" rel="noreferrer">WhatsApp</a>`
            : `<button type="button" class="od-act" data-copy-wa="${waText}">WhatsApp</button>`}
        </div>
      </div>
    </aside>`

  document.body.appendChild(wrap)
  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-drawer]').forEach((b) => b.addEventListener('click', close))
  wrap.querySelector('[data-drawer-act="pay"]')?.addEventListener('click', () => {
    const amount = prompt('Payment amount', String(due))
    if (amount == null) return
    const method = prompt('Method (Cash/Card/Bank Transfer/Other)', 'Cash') || 'Cash'
    store.recordPayment({ orderId, amount, method })
    close()
    openOrderDrawer(orderId, focusStage)
  })
  wrap.querySelector('[data-drawer-act="driver"]')?.addEventListener('click', () => {
    close()
    openAssignDriverModal(orderId)
  })
  wrap.querySelectorAll('[data-copy-wa]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(decodeURIComponent(btn.getAttribute('data-copy-wa')))
      store.toast('Message copied')
    })
  })
  wrap.querySelectorAll('[data-action="invoice-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      close()
      openInvoiceDocModal(btn.getAttribute('data-id'))
    })
  })
}

function openInvoiceDocModal(orderId) {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return store.toast('Order not found', 'err')
  const day = todayYmd(businessTimeZone(state))
  const fileName = `Invoice_info_${order.orderNumber}_${day}.pdf`
  document.querySelectorAll('[data-invoice-doc-modal]').forEach((el) => el.remove())

  const wrap = document.createElement('div')
  wrap.setAttribute('data-invoice-doc-modal', orderId)
  wrap.innerHTML = `
    <div class="modal-backdrop" data-close-inv>
      <div class="modal inv-doc-modal" onclick="event.stopPropagation()">
        <div class="modal-h"><h2>Document ready</h2>
          <button type="button" class="icon-btn" data-close-inv aria-label="Close">✕</button>
        </div>
        <div class="modal-b inv-doc-body">
          <div class="inv-doc-icon" aria-hidden="true">🖨</div>
          <div class="inv-doc-ask">What would you like to do?</div>
          <div class="inv-doc-file">${esc(fileName)}</div>
        </div>
        <div class="modal-f inv-doc-actions">
          <button type="button" class="btn btn-secondary" data-close-inv>Cancel</button>
          <button type="button" class="btn btn-secondary" data-inv-download>↓ Download PDF</button>
          <button type="button" class="btn btn-primary" data-inv-print>🖨 Print</button>
        </div>
      </div>
    </div>`
  document.body.appendChild(wrap)
  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-inv]').forEach((b) => {
    b.addEventListener('click', (e) => {
      if (b.classList.contains('modal-backdrop') && e.target !== b) return
      close()
    })
  })
  wrap.querySelector('[data-inv-download]')?.addEventListener('click', () => {
    close()
    store.toast(`Use “Save as PDF” · ${fileName}`)
    printInvoiceDirect(orderId)
  })
  wrap.querySelector('[data-inv-print]')?.addEventListener('click', () => {
    close()
    printInvoiceDirect(orderId)
  })
}

/** 80mm Bluetooth thermal receipt — wider professional layout for Received */
function printThermalReceipt80(orderId, { stageLabel = 'Received', by = '—', at = '—', remark = '' } = {}) {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return store.toast('Order not found', 'err')
  const biz = state.business || {}
  const customer = state.customers.find((c) => c.id === order.customerId)
  const cur = biz.currency || 'AED'
  const m = (n) => money(n, cur)
  const items = order.items || []
  const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const amount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
  const total = Number(order.total) || amount
  const paid = (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const due = orderDue(order)
  const lines = items.map((it) => `
    <tr>
      <td class="item">
        <strong>${esc(it.garmentName || 'Item')}</strong>
        <span>${esc(it.serviceName || '')}</span>
      </td>
      <td class="qty">×${Number(it.quantity) || 0}</td>
      <td class="amt">${m(it.lineTotal)}</td>
    </tr>`).join('') || `<tr><td colspan="3" class="empty-line">No items</td></tr>`

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" />
    <title>Thermal Receipt — ${esc(order.orderNumber)}</title>
    <style>
      @page { size: 80mm auto; margin: 0; }
      * { box-sizing: border-box; }
      html, body {
        margin: 0; padding: 0;
        background: #fff;
        color: #111;
        font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .t80 {
        width: 80mm;
        max-width: 80mm;
        margin: 0 auto;
        padding: 4mm 3.5mm 5mm;
        font-size: 12px;
        line-height: 1.35;
      }
      .brand {
        text-align: center;
        border-bottom: 2px solid #111;
        padding-bottom: 3mm;
        margin-bottom: 3mm;
      }
      .brand .mark {
        display: inline-block;
        width: 12mm; height: 12mm;
        border: 2px solid #111;
        border-radius: 2mm;
        font-size: 16px; font-weight: 800;
        line-height: 12mm;
        margin-bottom: 1.5mm;
      }
      .brand h1 {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        letter-spacing: .02em;
        text-transform: uppercase;
      }
      .brand .sub {
        margin-top: 1mm;
        font-size: 10px;
        color: #333;
      }
      .brand .contact {
        margin-top: 1.5mm;
        font-size: 10px;
        color: #444;
      }
      .doc-title {
        text-align: center;
        margin: 3mm 0 2.5mm;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: .08em;
        text-transform: uppercase;
      }
      .meta {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 2.5mm;
        font-size: 11px;
      }
      .meta td { padding: 0.6mm 0; vertical-align: top; }
      .meta .k { color: #555; width: 28%; }
      .meta .v { font-weight: 700; text-align: right; }
      .rule {
        border: 0;
        border-top: 1px dashed #333;
        margin: 2.5mm 0;
      }
      .rule-solid {
        border: 0;
        border-top: 2px solid #111;
        margin: 2.5mm 0;
      }
      .sec {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: .08em;
        text-transform: uppercase;
        margin: 0 0 1.5mm;
        color: #222;
      }
      .items {
        width: 100%;
        border-collapse: collapse;
        font-size: 11px;
      }
      .items th {
        text-align: left;
        font-size: 9px;
        letter-spacing: .06em;
        text-transform: uppercase;
        color: #555;
        border-bottom: 1px solid #222;
        padding: 0 0 1mm;
      }
      .items th.qty, .items th.amt,
      .items td.qty, .items td.amt { text-align: right; }
      .items td { padding: 1.4mm 0; border-bottom: 1px dotted #ccc; vertical-align: top; }
      .items td.item strong { display: block; font-size: 11.5px; }
      .items td.item span { display: block; font-size: 10px; color: #444; margin-top: 0.4mm; }
      .items td.qty { width: 12mm; white-space: nowrap; }
      .items td.amt { width: 22mm; white-space: nowrap; font-weight: 700; }
      .empty-line { text-align: center; color: #666; padding: 2mm 0 !important; }
      .totals {
        width: 100%;
        border-collapse: collapse;
        margin-top: 1mm;
        font-size: 12px;
      }
      .totals td { padding: 0.8mm 0; }
      .totals .k { color: #444; }
      .totals .v { text-align: right; font-weight: 700; }
      .totals .grand td {
        padding-top: 1.5mm;
        border-top: 2px solid #111;
        font-size: 14px;
        font-weight: 800;
      }
      .note {
        margin-top: 2mm;
        padding: 2mm;
        border: 1px solid #bbb;
        border-radius: 1mm;
        font-size: 10.5px;
        color: #222;
      }
      .note label {
        display: block;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: .06em;
        text-transform: uppercase;
        color: #666;
        margin-bottom: 0.8mm;
      }
      .foot {
        text-align: center;
        margin-top: 3.5mm;
        padding-top: 2.5mm;
        border-top: 1px dashed #333;
        font-size: 10px;
        color: #444;
      }
      .foot strong {
        display: block;
        font-size: 11px;
        color: #111;
        margin-bottom: 1mm;
      }
      @media print {
        html, body { width: 80mm; }
        .t80 { width: 80mm; max-width: 80mm; }
      }
    </style>
  </head><body>
    <div class="t80">
      <div class="brand">
        <div class="mark">${esc((biz.name || 'L').charAt(0).toUpperCase())}</div>
        <h1>${esc(biz.receiptIdentity || biz.name || 'Laundry Desk')}</h1>
        <div class="sub">${esc(biz.name || '')}</div>
        <div class="contact">${esc([biz.phone, biz.address].filter(Boolean).join(' · '))}</div>
      </div>
      <div class="doc-title">${esc(stageLabel)} receipt</div>
      <table class="meta">
        <tr><td class="k">Order</td><td class="v">${esc(order.orderNumber)}</td></tr>
        <tr><td class="k">Customer</td><td class="v">${esc(order.customerName || customer?.name || '—')}</td></tr>
        <tr><td class="k">Mobile</td><td class="v">${esc(customer?.mobile || '—')}</td></tr>
        <tr><td class="k">Channel</td><td class="v">${esc(channelLabel(order.channel))}</td></tr>
        <tr><td class="k">Received by</td><td class="v">${esc(by)}</td></tr>
        <tr><td class="k">Received at</td><td class="v">${esc(at)}</td></tr>
        <tr><td class="k">Pieces</td><td class="v">${pieces}</td></tr>
      </table>
      ${order.addressSnapshot ? `<div class="note"><label>Address</label>${esc(order.addressSnapshot)}</div><hr class="rule" />` : '<hr class="rule" />'}
      <div class="sec">Items</div>
      <table class="items">
        <thead><tr><th>Item</th><th class="qty">Qty</th><th class="amt">Amount</th></tr></thead>
        <tbody>${lines}</tbody>
      </table>
      <hr class="rule-solid" />
      <table class="totals">
        <tr><td class="k">Subtotal</td><td class="v">${m(amount)}</td></tr>
        ${Number(order.discountAmount) > 0 ? `<tr><td class="k">Discount</td><td class="v">-${m(order.discountAmount)}</td></tr>` : ''}
        <tr><td class="k">Paid</td><td class="v">${m(paid)}</td></tr>
        <tr><td class="k">Due</td><td class="v">${m(due)}</td></tr>
        <tr class="grand"><td class="k">Total</td><td class="v">${m(total)}</td></tr>
      </table>
      ${remark && remark !== '—' ? `<div class="note"><label>Remark</label>${esc(remark)}</div>` : ''}
      <div class="foot">
        <strong>Thank you</strong>
        80mm thermal receipt · ${esc(formatDateTime(new Date().toISOString(), businessTimeZone(store.getState())))}
      </div>
    </div>
  </body></html>`

  const iframe = document.createElement('iframe')
  iframe.setAttribute('data-thermal-print-frame', '1')
  iframe.style.cssText = 'position:fixed;inset:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument || iframe.contentWindow.document
  doc.open()
  doc.write(html)
  doc.close()
  const runPrint = () => {
    try { iframe.contentWindow.focus(); iframe.contentWindow.print() } catch (_) {}
    setTimeout(() => iframe.remove(), 1200)
  }
  if (doc.readyState === 'complete') setTimeout(runPrint, 250)
  else iframe.onload = () => setTimeout(runPrint, 250)
}

/** Build a global-standard printable report payload for the active Reports tab */
function buildStandardReport(state, reportUi = {}) {
  const role = state.session?.role
  const cur = state.business.currency || 'AED'
  const m = (n) => money(n, cur)
  const tab = (reportUi.tab === 'Due customers' ? 'Due Customers' : reportUi.tab)
    || (role === ROLES.CUSTOMER ? 'Sales' : 'Customers')
  const preset = ({
    'This week': 'This Week',
    'Last week': 'Last Week',
    'This month': 'This Month',
    'Last month': 'Last Month',
    'This year': 'This Year',
    'Last year': 'Last Year',
  })[reportUi.preset] || reportUi.preset || 'Yesterday'
  const range = reportDateRange(preset, reportUi.customFrom, reportUi.customTo)
  const tz = businessTimeZone(state)
  const now = new Date()
  const hoursAgo = (at) => (now.getTime() - new Date(at).getTime()) / 3600000

  let scoped = state.orders || []
  if (role === ROLES.CUSTOMER) scoped = scoped.filter((o) => o.customerId === state.session.customerId)
  if (role === ROLES.DELIVERY) scoped = scoped.filter((o) => o.assignedDeliveryId === state.session.id)

  const inPeriod = (at) => {
    const t = new Date(at).getTime()
    return t >= range.from.getTime() && t <= range.to.getTime()
  }
  const periodOrders = scoped.filter((o) => inPeriod(o.createdAt))
  const open = scoped.filter((o) => o.laundryStatus !== 'Delivered')

  const payments = []
  scoped.forEach((o) => {
    ;(o.payments || []).forEach((p) => {
      if (!inPeriod(p.at)) return
      payments.push({
        at: p.at,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        method: p.method || 'Cash',
        context: p.context || '',
        amount: Number(p.amount) || 0,
        by: p.actorName || '—',
      })
    })
  })

  const stageCount = (status) => open.filter((o) => normalizeStatus(o.laundryStatus) === normalizeStatus(status)).length
  const eventCountInPeriod = (status) => {
    const ids = new Set()
    scoped.forEach((o) => {
      ;(o.events || []).forEach((e) => {
        if (normalizeStatus(e.to) === normalizeStatus(status) && inPeriod(e.at)) ids.add(o.id)
      })
    })
    return ids.size
  }
  const agedOpen = (status, hours) => open.filter((o) => {
    if (normalizeStatus(o.laundryStatus) !== normalizeStatus(status)) return false
    const ev = [...(o.events || [])].reverse().find((e) => normalizeStatus(e.to) === normalizeStatus(status))
    const at = ev?.at || o.updatedAt || o.createdAt
    return hoursAgo(at) > hours
  }).length

  const biz = state.business.name || 'Laundry Desk'
  const periodLine = `${range.label} · ${cur}`
  const fileSlug = `${tab.toLowerCase().replace(/\s+/g, '-')}-${range.ymdFrom}-to-${range.ymdTo}`
  const sections = []

  const kvSection = (title, rows, cols = ['Metric', 'Value']) => {
    sections.push({ title, columns: cols, rows })
  }
  const tableSection = (title, columns, rows) => {
    sections.push({ title, columns, rows })
  }

  if (tab === 'Operations') {
    kvSection('Current Quick Workflow', [
      ['Requested', String(stageCount('Pickup Requested'))],
      ['Collected', String(stageCount('Collected'))],
      ['Received', String(stageCount('Received'))],
      ['In Progress', String(stageCount('In Progress'))],
      ['Ready', String(stageCount('Ready'))],
      ['Out for Delivery', String(stageCount('Out for Delivery'))],
    ], ['Stage', 'Count'])
    kvSection('Operational Exceptions', [
      ['Collected in Period', String(eventCountInPeriod('Collected'))],
      ['Delivered in Period', String(eventCountInPeriod('Delivered'))],
      ['Collected >12h', String(agedOpen('Collected', 12))],
      ['In Progress >48h', String(agedOpen('In Progress', 48))],
      ['Ready >24h', String(agedOpen('Ready', 24))],
    ], ['Metric', 'Count'])
    tableSection('Detailed Stage Counts (Current)', ['Stage', 'Orders', 'Pieces'],
      getStages(state.settings?.workflowMode).filter((s) => s !== 'Delivered').map((s) => {
        const list = open.filter((o) => normalizeStatus(o.laundryStatus) === normalizeStatus(s))
        const pcs = list.reduce((a, o) => a + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0)
        return [stageShortLabel(s), String(list.length), String(pcs)]
      }))
    const dayMap = {}
    scoped.forEach((o) => {
      ;(o.events || []).forEach((e) => {
        if (!inPeriod(e.at)) return
        const d = (e.at || '').slice(0, 10)
        if (!dayMap[d]) dayMap[d] = { collected: 0, delivered: 0 }
        const st = normalizeStatus(e.to)
        if (st === 'Collected') dayMap[d].collected += 1
        if (st === 'Delivered') dayMap[d].delivered += 1
      })
    })
    tableSection('Workflow Activity by Day', ['Period', 'Collected', 'Delivered'],
      Object.keys(dayMap).sort().map((d) => [d, String(dayMap[d].collected), String(dayMap[d].delivered)]))
  } else if (tab === 'Payments') {
    const uid = state.session?.id
    const collectedByMe = payments.filter((p) => {
      const o = scoped.find((x) => x.orderNumber === p.orderNumber)
      const pay = (o?.payments || []).find((x) => x.at === p.at && Number(x.amount) === p.amount)
      return pay?.actorId === uid
    }).reduce((s, p) => s + p.amount, 0)
    const outstanding = scoped.reduce((s, o) => s + orderDue(o), 0)
    const credit = role === ROLES.CUSTOMER
      ? customerAvailableCredit(state.creditLedger, state.session.customerId)
      : state.customers.reduce((s, c) => s + customerAvailableCredit(state.creditLedger, c.id), 0)
    const creditAdded = (state.creditLedger || []).filter((e) => inPeriod(e.at) && Number(e.amount) > 0)
      .reduce((s, e) => s + Number(e.amount), 0)
    const creditApplied = (state.creditLedger || []).filter((e) => inPeriod(e.at) && Number(e.amount) < 0)
      .reduce((s, e) => s + Math.abs(Number(e.amount)), 0)
    kvSection('Payment Summary', [
      ['Collected by Me', m(collectedByMe)],
      ['Payments Received', m(payments.reduce((s, p) => s + p.amount, 0))],
      ['Outstanding Now', m(outstanding)],
      ['Customer Credit', m(credit)],
      ['Credit Added', m(creditAdded)],
      ['Credit Applied', m(creditApplied)],
    ], ['Metric', cur])
    const byMethod = {}
    payments.forEach((p) => { byMethod[p.method] = (byMethod[p.method] || 0) + p.amount })
    const methodKeys = Object.keys(byMethod).sort()
    tableSection('By Method', ['Method', cur],
      methodKeys.length ? methodKeys.map((k) => [k, m(byMethod[k])]) : [['—', m(0)]])
    const byPoint = {}
    payments.forEach((p) => {
      const label = paymentContextLabel(p.context) || p.context || 'Other'
      byPoint[label] = (byPoint[label] || 0) + p.amount
    })
    const pointKeys = Object.keys(byPoint).sort()
    tableSection('By Collection Point', ['Point', cur],
      pointKeys.length ? pointKeys.map((k) => [k, m(byPoint[k])]) : [['—', m(0)]])
    const byDay = {}
    payments.forEach((p) => {
      const d = (p.at || '').slice(0, 10)
      byDay[d] = (byDay[d] || 0) + p.amount
    })
    tableSection('Receipts by Day', ['Period', 'Payments Received'],
      Object.keys(byDay).sort().map((d) => [d, m(byDay[d])]))
    tableSection('Payment Journal', ['When', 'Order', 'Customer', 'Method', 'Context', 'By', 'Amount'],
      payments.sort((a, b) => (a.at < b.at ? 1 : -1)).map((p) => [
        formatDateTime(p.at, tz),
        p.orderNumber,
        p.customerName || '—',
        p.method,
        paymentContextLabel(p.context) || '—',
        p.by,
        m(p.amount),
      ]))
  } else if (tab === 'Sales') {
    const billed = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const discounts = periodOrders.reduce((s, o) => s + (Number(o.discountAmount) || 0), 0)
    const pieces = periodOrders.reduce((s, o) => s + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0)
    const received = payments.reduce((s, p) => s + p.amount, 0)
    kvSection('Sales Summary', [
      ['Billed Sales', m(billed)],
      ['Discounts', m(discounts)],
      ['Payments Received', m(received)],
      ['Orders', String(periodOrders.length)],
      ['Pieces', String(pieces)],
      ['Average Order', m(periodOrders.length ? billed / periodOrders.length : 0)],
    ], ['Metric', cur])
    const buckets = {}
    periodOrders.forEach((o) => {
      const k = (o.createdAt || '').slice(0, 10)
      if (!buckets[k]) buckets[k] = { orders: 0, pieces: 0, sales: 0 }
      buckets[k].orders += 1
      buckets[k].pieces += (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0)
      buckets[k].sales += Number(o.total) || 0
    })
    tableSection('Sales by Day', ['Date', 'Orders', 'Pieces', 'Sales'],
      Object.keys(buckets).sort().map((k) => [k, String(buckets[k].orders), String(buckets[k].pieces), m(buckets[k].sales)]))
  } else if (tab === 'Overview') {
    const sales = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const pieces = periodOrders.reduce((s, o) => s + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0)
    const received = payments.reduce((s, p) => s + p.amount, 0)
    const outstanding = scoped.reduce((s, o) => s + orderDue(o), 0)
    const credit = state.customers.reduce((s, c) => s + customerAvailableCredit(state.creditLedger, c.id), 0)
    kvSection('Period Activity', [
      ['Orders', String(periodOrders.length)],
      ['Pieces', String(pieces)],
      ['Sales', m(sales)],
      ['Payments Received', m(received)],
      ['Collected', String(eventCountInPeriod('Collected'))],
      ['Delivered', String(eventCountInPeriod('Delivered'))],
      ['Avg Order', m(periodOrders.length ? sales / periodOrders.length : 0)],
    ], ['Metric', 'Value'])
    kvSection('Current Position', [
      ['Active Orders', String(open.length)],
      ['Outstanding', m(outstanding)],
      ['Customer Credit', m(credit)],
      ['In Progress', String(stageCount('In Progress'))],
      ['Ready', String(stageCount('Ready'))],
    ], ['Metric', 'Value'])
  } else if (tab === 'Customers' || tab === 'Due Customers' || tab === 'Due customers') {
    const map = {}
    state.customers.forEach((c) => {
      if (role === ROLES.CUSTOMER && c.id !== state.session.customerId) return
      map[c.id] = {
        name: c.name, code: c.code, orders: 0, pieces: 0, sales: 0, received: 0,
        outstanding: 0, credit: customerAvailableCredit(state.creditLedger, c.id),
      }
    })
    periodOrders.forEach((o) => {
      const row = map[o.customerId]
      if (!row) return
      row.orders += 1
      row.pieces += (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
      row.sales += Number(o.total) || 0
      row.received += (o.payments || []).filter((p) => inPeriod(p.at)).reduce((s, p) => s + (Number(p.amount) || 0), 0)
    })
    scoped.forEach((o) => {
      const row = map[o.customerId]
      if (!row) return
      row.outstanding += orderDue(o)
    })
    let rows = Object.values(map).filter((r) => r.orders > 0 || r.outstanding > 0 || r.received > 0 || r.credit > 0)
    if (tab === 'Due Customers' || tab === 'Due customers') rows = rows.filter((r) => r.outstanding > 0.001)
    rows.sort((a, b) => b.outstanding - a.outstanding || b.sales - a.sales)
    tableSection(
      (tab === 'Due Customers' || tab === 'Due customers') ? 'Due Customers' : 'Customer-wise Business',
      ['Customer', 'Code', 'Orders', 'Pieces', 'Sales', 'Received', 'Outstanding', 'Credit', 'Net'],
      rows.map((r) => {
        const net = r.outstanding - r.credit
        const netLabel = net > 0.001 ? `${m(net)} Due` : net < -0.001 ? `${m(Math.abs(net))} Credit` : 'Settled'
        return [r.name, r.code || '—', String(r.orders), String(r.pieces), m(r.sales), m(r.received), m(r.outstanding), m(r.credit), netLabel]
      }))
  } else if (tab === 'Calendar') {
    const calMonth = (reportUi.calMonth && /^\d{4}-\d{2}$/.test(reportUi.calMonth))
      ? reportUi.calMonth
      : todayYmd(tz).slice(0, 7)
    const dayMap = {}
    scoped.forEach((o) => {
      ;(o.events || []).forEach((e) => {
        const ymd = (e.at || '').slice(0, 10)
        if (!ymd.startsWith(calMonth)) return
        if (!dayMap[ymd]) dayMap[ymd] = { collected: 0, delivered: 0, amount: 0, orders: 0 }
        const st = normalizeStatus(e.to)
        if (st === 'Collected') dayMap[ymd].collected += 1
        if (st === 'Delivered') dayMap[ymd].delivered += 1
      })
      ;(o.payments || []).forEach((p) => {
        const ymd = (p.at || '').slice(0, 10)
        if (!ymd.startsWith(calMonth)) return
        if (!dayMap[ymd]) dayMap[ymd] = { collected: 0, delivered: 0, amount: 0, orders: 0 }
        dayMap[ymd].amount += Number(p.amount) || 0
      })
      const created = (o.createdAt || '').slice(0, 10)
      if (created.startsWith(calMonth)) {
        if (!dayMap[created]) dayMap[created] = { collected: 0, delivered: 0, amount: 0, orders: 0 }
        dayMap[created].orders += 1
      }
    })
    tableSection(`Daily Operations · ${calMonth}`, ['Date', 'Orders', 'Collected', 'Delivered', 'Payments'],
      Object.keys(dayMap).sort().map((d) => [
        d, String(dayMap[d].orders), String(dayMap[d].collected), String(dayMap[d].delivered), m(dayMap[d].amount),
      ]))
  } else {
    kvSection('Report', [['Note', 'No Exportable Data for This View']], ['Metric', 'Value'])
  }

  const titleMap = {
    Operations: 'Operations Report',
    Payments: 'Payments Report',
    Sales: 'Sales Report',
    Overview: 'Overview Report',
    Customers: 'Customer Position Report',
    'Due Customers': 'Due Customers Report',
    'Due customers': 'Due Customers Report',
    Calendar: 'Calendar Operations Report',
  }

  return {
    businessName: biz,
    reportTitle: titleMap[tab] || `${tab} Report`,
    periodLine,
    currency: cur,
    generatedAt: formatDateTime(now.toISOString(), tz),
    fileSlug,
    tab,
    sections,
  }
}

function reportDocHtml(doc) {
  const sections = (doc.sections || []).map((sec) => {
    const head = `<tr>${(sec.columns || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr>`
    const body = (sec.rows || []).length
      ? sec.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i === r.length - 1 ? 'num' : ''}">${esc(String(c))}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${(sec.columns || []).length}">No data</td></tr>`
    return `<section class="rpt-doc-sec">
      <h2>${esc(sec.title)}</h2>
      <table class="rpt-doc-table"><thead>${head}</thead><tbody>${body}</tbody></table>
    </section>`
  }).join('')
  return `<div class="rpt-doc">
    <header class="rpt-doc-h">
      <div class="rpt-doc-brand">${esc(doc.businessName)}</div>
      <h1>${esc(doc.reportTitle)}</h1>
      <p>${esc(doc.periodLine)}</p>
    </header>
    ${sections}
    <footer class="rpt-doc-f">Generated ${esc(doc.generatedAt)} · Laundry Desk</footer>
  </div>`
}

function downloadReportCsv(doc) {
  const lines = []
  lines.push(`"${doc.businessName} — ${doc.reportTitle}"`)
  lines.push(`"${doc.periodLine}"`)
  lines.push('')
  ;(doc.sections || []).forEach((sec) => {
    lines.push(`"${sec.title}"`)
    lines.push((sec.columns || []).map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    ;(sec.rows || []).forEach((r) => {
      lines.push(r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    })
    lines.push('')
  })
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `Laundry-Desk-${doc.fileSlug}.csv`
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500)
}

function printReportPdf(doc) {
  const fileName = `Laundry-Desk-${doc.fileSlug}.pdf`
  const cssHrefs = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((l) => l.href)
    .filter(Boolean)
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;inset:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
  document.body.appendChild(iframe)
  const idoc = iframe.contentDocument || iframe.contentWindow.document
  idoc.open()
  idoc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />
    <title>${esc(fileName)}</title>
    ${cssHrefs.map((h) => `<link rel="stylesheet" href="${esc(h)}" />`).join('')}
    <style>
      html, body { margin: 0; background: #fff !important; color: #111; }
      .rpt-doc { max-width: 820px; margin: 0 auto; padding: 18mm 14mm; font: 12px/1.35 "Segoe UI", Arial, sans-serif; color: #111; }
      .rpt-doc-h { border-bottom: 2px solid #1a2332; padding-bottom: 10px; margin-bottom: 16px; }
      .rpt-doc-brand { font-size: 13px; font-weight: 700; color: #1a2332; }
      .rpt-doc-h h1 { margin: 4px 0 2px; font-size: 18px; font-weight: 700; }
      .rpt-doc-h p { margin: 0; color: #555; font-size: 12px; }
      .rpt-doc-sec { margin: 0 0 16px; }
      .rpt-doc-sec h2 { margin: 0 0 6px; font-size: 13px; font-weight: 700; color: #1a2332; }
      .rpt-doc-table { width: 100%; border-collapse: collapse; }
      .rpt-doc-table th, .rpt-doc-table td { border: 1px solid #cfd6e0; padding: 6px 8px; text-align: left; font-size: 11.5px; }
      .rpt-doc-table th { background: #eef2f6; font-weight: 700; }
      .rpt-doc-table td.num { text-align: right; font-variant-numeric: tabular-nums; }
      .rpt-doc-f { margin-top: 18px; padding-top: 8px; border-top: 1px solid #cfd6e0; color: #666; font-size: 10.5px; }
      @media print {
        .rpt-doc { padding: 10mm 8mm; }
        .rpt-doc-table th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    </style>
  </head><body>${reportDocHtml(doc)}</body></html>`)
  idoc.close()
  store.toast(`Use “Save as PDF” · ${fileName}`)
  const runPrint = () => {
    try { iframe.contentWindow.focus(); iframe.contentWindow.print() } catch (_) {}
    setTimeout(() => iframe.remove(), 1200)
  }
  if (idoc.readyState === 'complete') setTimeout(runPrint, 250)
  else iframe.onload = () => setTimeout(runPrint, 250)
}

function exportCurrentReport(fmt) {
  const state = store.getState()
  const doc = buildStandardReport(state, ui.reportUi || {})
  const kind = String(fmt || 'PDF').toLowerCase()
  if (kind === 'excel' || kind === 'csv') {
    downloadReportCsv(doc)
    store.toast(`Downloaded ${doc.reportTitle} (CSV)`)
    return
  }
  printReportPdf(doc)
}

/** Print tax invoice via hidden iframe — no preview page */
function printInvoiceDirect(orderId) {
  const state = store.getState()
  const markup = V.viewPrint(state, orderId, 'receipt')
  const tmp = document.createElement('div')
  tmp.innerHTML = markup
  const sheet = tmp.querySelector('.inv-sheet')
  const sheetOnly = sheet ? sheet.outerHTML : markup
  const cssHrefs = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((l) => l.href)
    .filter(Boolean)
  const iframe = document.createElement('iframe')
  iframe.setAttribute('data-invoice-print-frame', '1')
  iframe.style.cssText = 'position:fixed;inset:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument || iframe.contentWindow.document
  doc.open()
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />
    <title>Tax Invoice</title>
    ${cssHrefs.map((h) => `<link rel="stylesheet" href="${esc(h)}" />`).join('')}
    <style>
      html, body { margin: 0; background: #fff !important; }
      .inv-sheet { margin: 0 auto; border: none !important; box-shadow: none !important; }
      @media print {
        .inv-sheet { padding: 14mm 12mm !important; }
        .inv-contact-bar, .inv-lines th, .inv-total-row td, .inv-logo, .inv-foot-mark {
          -webkit-print-color-adjust: exact; print-color-adjust: exact;
        }
      }
    </style>
  </head><body>${sheetOnly}</body></html>`)
  doc.close()
  const runPrint = () => {
    try { iframe.contentWindow.focus(); iframe.contentWindow.print() } catch (_) {}
    setTimeout(() => iframe.remove(), 1200)
  }
  if (doc.readyState === 'complete') setTimeout(runPrint, 250)
  else iframe.onload = () => setTimeout(runPrint, 250)
}

function openStageFlowPopup(orderId, kind) {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return store.toast('Order not found', 'err')
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const items = order.items || []
  const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const amount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
  const status = order.laundryStatus
  const mode = state.settings.workflowMode

  const ev = (to) => (order.events || []).filter((e) => e.to === to).slice(-1)[0]
  const recvEv = ev('Received')
  const progEv = ev('In Progress')
  const outEv = ev('Out for Delivery')
  const delEv = ev('Delivered')
  const fmt = (at) => formatDateTime(at, businessTimeZone(state))

  let title = ''
  let badgeLabel = ''
  let readOnly = false
  let by = '—'
  let at = 'Pending'
  let statusOptions = []
  let defaultTarget = ''
  let remarkPlaceholder = 'Optional remark…'

  if (kind === 'receive') {
    title = stageReached(order, 'Received') ? 'Received' : 'Receive'
    badgeLabel = stageReached(order, 'Received') ? 'Received' : 'Receive'
    readOnly = stageReached(order, 'Received')
    by = readOnly ? (recvEv?.actorName || '—') : (state.session?.name || '—')
    at = readOnly ? fmt(recvEv?.at) : 'Pending'
    defaultTarget = 'Received'
  } else if (kind === 'progress') {
    title = 'In Progress'
    badgeLabel = 'In Progress'
    readOnly = stageReached(order, 'Out for Delivery') || ['Ready', 'Out for Delivery', 'Delivered'].includes(status)
    by = progEv?.actorName || (readOnly ? '—' : (state.session?.name || '—'))
    at = progEv?.at ? fmt(progEv.at) : (readOnly ? '—' : 'Pending')
    defaultTarget = 'Out for Delivery'
  } else if (kind === 'dispatch') {
    title = 'Out for Delivery'
    badgeLabel = 'Out for Del.'
    readOnly = stageReached(order, 'Delivered') || status === 'Delivered'
    by = outEv?.actorName || (readOnly ? '—' : (driver?.name || state.session?.name || '—'))
    at = outEv?.at ? fmt(outEv.at) : (readOnly ? '—' : 'Pending')
    defaultTarget = 'Delivered'
    if (!readOnly) {
      const canDeliver = status === 'Out for Delivery' || status === 'Ready' || canSkipTo(order, mode, 'Delivered')
      if (!canDeliver && !canSkipTo(order, mode, 'Out for Delivery')) {
        readOnly = true
      }
    }
  } else {
    title = 'Delivered'
    badgeLabel = 'Delivered'
    readOnly = true
    by = delEv?.actorName || driver?.name || '—'
    at = fmt(delEv?.at)
    defaultTarget = 'Delivered'
    if (!stageReached(order, 'Delivered') && status !== 'Delivered') {
      if (canSkipTo(order, mode, 'Delivered')) {
        readOnly = false
        at = 'Pending'
        by = state.session?.name || '—'
      } else {
        return store.toast('Order is not ready to deliver', 'err')
      }
    }
  }

  const tone = readOnly ? 'ok' : 'warn'
  const lastNote = (kind === 'receive' ? recvEv : kind === 'progress' ? progEv : kind === 'dispatch' ? outEv : delEv)?.note || '—'

  document.querySelectorAll('[data-stage-flow-popup]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-stage-flow-popup', `${kind}-${orderId}`)
  wrap.innerHTML = `
    <div class="modal-backdrop collected-pop-backdrop" data-close-stage-pop>
      <div class="modal collected-popup stage-flow-popup" onclick="event.stopPropagation()" role="dialog" aria-modal="true">
        <div class="modal-h">
          <div>
            <h2>${esc(title)}</h2>
            <div class="collected-pop-sub">${esc(order.orderNumber)} · ${esc(order.customerName)}</div>
          </div>
          <button type="button" class="icon-btn" data-close-stage-pop aria-label="Close">✕</button>
        </div>
        <div class="modal-b collected-popup-body">
          <div class="collected-pop-top">
            <div class="collected-pop-cust">${esc(customer?.mobile || '—')}${order.addressSnapshot ? ` · ${esc(order.addressSnapshot)}` : ''}</div>
            ${badge(badgeLabel, tone)}
          </div>
          <div class="collected-pop-meta">
            <div><span>By</span><strong>${esc(by)}</strong></div>
            <div><span>At</span><strong>${esc(at)}</strong></div>
            <div><span>Pieces</span><strong>${pieces}</strong></div>
            <div><span>Amount</span><strong>${m(amount)}</strong></div>
          </div>
          ${!readOnly && statusOptions.length ? `
            <div class="field" style="margin-bottom:12px">
              <label>Status <span class="req">*</span></label>
              <select id="stg-pop-status" class="g360-meta-input">
                ${statusOptions.map((o) => `<option value="${esc(o.value)}" ${o.value === defaultTarget ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
              </select>
            </div>` : ''}
          <div class="collected-pop-section-label">Items</div>
          <div class="collected-pop-items">
            ${items.length
              ? `<div class="collected-pop-head"><span>Item</span><span>Qty</span><span>Amount</span></div>
                ${items.map((it) => `
                  <div class="collected-pop-line">
                    <span>${esc(it.garmentName)} · ${esc(it.serviceName)}</span>
                    <strong>×${Number(it.quantity) || 0}</strong>
                    <em>${m(it.lineTotal)}</em>
                  </div>`).join('')}`
              : `<div class="empty" style="padding:12px 0">No items on this order</div>`}
          </div>
          <div class="field" style="margin-top:14px">
            <label>Remark</label>
            ${readOnly
              ? `<div class="collected-pop-note">${esc(lastNote)}</div>`
              : `<textarea id="stg-pop-remark" rows="2" placeholder="${esc(remarkPlaceholder)}"></textarea>`}
          </div>
        </div>
        <div class="modal-f">
          ${!readOnly
            ? `${ctrlSShortcutHtml()}<button type="button" class="btn btn-primary" data-stg-pop-save data-ctrl-s>${kind === 'receive' ? 'Received' : kind === 'progress' ? 'Out for Del.' : 'Delivered'}</button>
              <button type="button" class="btn btn-secondary" data-close-stage-pop>Cancel</button>`
            : `${kind === 'receive' ? `<button type="button" class="btn btn-secondary" data-stg-pop-thermal>🖨 Print thermal receipt</button>` : ''}
              ${kind === 'delivered' ? `<button type="button" class="btn btn-primary" data-stg-pop-invoice>Download Invoice</button>` : ''}
              <button type="button" class="btn btn-secondary" data-close-stage-pop>Close</button>`}
        </div>
      </div>
    </div>`
  document.body.appendChild(wrap)
  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-stage-pop]').forEach((b) => {
    b.addEventListener('click', (e) => {
      if (b.classList.contains('modal-backdrop') && e.target !== b) return
      close()
    })
  })
  wrap.querySelector('[data-stg-pop-invoice]')?.addEventListener('click', () => {
    openInvoiceDocModal(orderId)
  })
  wrap.querySelector('[data-stg-pop-thermal]')?.addEventListener('click', () => {
    printThermalReceipt80(orderId, { stageLabel: 'Received', by, at, remark: lastNote })
  })

  if (readOnly) return

  wrap.querySelector('[data-stg-pop-save]')?.addEventListener('click', () => {
    const remark = wrap.querySelector('#stg-pop-remark')?.value || ''
    const target = wrap.querySelector('#stg-pop-status')?.value || defaultTarget
    const advance = (stage, note = '') => store.progressStage(orderId, stage, note)

    if (kind === 'receive') {
      if (!(order.items || []).length) return store.toast('No items to receive', 'err')
      const res = advance('Received', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      close()
      render()
      return
    }

    if (kind === 'progress') {
      const live = store.getState().orders.find((o) => o.id === orderId)
      let res = { ok: true }
      if (live?.laundryStatus === 'Received') {
        res = advance('In Progress')
        if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      }
      const curOrd = store.getState().orders.find((o) => o.id === orderId)
      if (curOrd?.laundryStatus === 'In Progress') {
        res = advance('Ready')
        if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      }
      res = advance('Out for Delivery', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      close()
      render()
      return
    }

    if (kind === 'dispatch') {
      const live = store.getState().orders.find((o) => o.id === orderId)
      let res = { ok: true }
      if (live?.laundryStatus === 'Ready' && live.channel === 'pickup' && canSkipTo(live, mode, 'Out for Delivery')) {
        res = advance('Out for Delivery')
        if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      }
      res = advance('Delivered', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      close()
      render()
      return
    }

    if (kind === 'delivered') {
      const res = advance('Delivered', remark)
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      close()
      render()
    }
  })
}

function openHandoverPopup(orderId) {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return store.toast('Order not found', 'err')
  if (state.session.role === ROLES.DELIVERY && order.assignedDeliveryId !== state.session.id) {
    return store.toast('Not assigned to you', 'err')
  }
  const customer = state.customers.find((c) => c.id === order.customerId)
  const due = orderDue(order)
  const cur = businessCurrency(state)
  const m = (n) => money(n, cur)
  const addr = customer
    ? [customer.building, customer.door ? `Door ${customer.door}` : '', customer.area].filter(Boolean).join(' · ')
    : (order.addressSnapshot || '—')

  document.querySelectorAll('[data-handover-popup]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-handover-popup', orderId)
  wrap.innerHTML = `
    <div class="modal-backdrop" data-close-handover>
      <div class="modal handover-popup" onclick="event.stopPropagation()" role="dialog" aria-modal="true">
        <div class="modal-h">
          <div class="handover-pop-title">
            <h2>${esc(order.customerName || customer?.name || '—')}</h2>
            <div class="handover-pop-sub">${esc(addr)}</div>
          </div>
          <button type="button" class="icon-btn" data-close-handover aria-label="Close">✕</button>
        </div>
        <div class="modal-b handover-pop-body">
          <div class="handover-pop-badges">
            ${badge(order.laundryStatus)}
            ${badge(order.paymentStatus)}
            <span class="badge badge-muted">${esc(order.orderNumber)}</span>
          </div>
          <div class="totals-box handover-pop-due">
            <div class="line total"><span>Amount Due</span><span>${m(due)}</span></div>
          </div>
          <div class="form-grid handover-pop-form">
            <div class="field"><label>Collected Now (0 Allowed)</label>
              <input id="ho-pay" type="number" min="0" step="0.01" placeholder="0" value="0" /></div>
            <div class="field"><label>Method</label>
              <select id="ho-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
          </div>
          <div class="alert warn handover-pop-warn">Confirming marks laundry Delivered even if a balance remains due.</div>
        </div>
        <div class="modal-f handover-pop-foot">
          ${ctrlSShortcutHtml()}
          <button type="button" class="btn btn-primary" id="ho-submit" data-id="${esc(order.id)}" data-ctrl-s>Confirm Handover</button>
        </div>
      </div>
    </div>`
  document.body.appendChild(wrap)

  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-handover]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (el.classList.contains('modal-backdrop') && e.target !== el) return
      close()
    })
  })
  wrap.querySelector('#ho-pay')?.focus()
  wrap.querySelector('#ho-submit')?.addEventListener('click', () => {
    const amt = document.getElementById('ho-pay')?.value
    const res = store.confirmHandover({
      orderId: order.id,
      amount: amt === '' ? 0 : amt,
      method: document.getElementById('ho-method')?.value,
    })
    if (!res.ok) return store.toast(res.message || 'Failed', 'err')
    close()
    const live = store.getState()
    if (live.session.role === ROLES.DELIVERY) {
      if (location.hash.includes('/stops/handover/')) go('#/stops/delivery')
      else render()
    } else {
      go(`#/orders/${order.id}`)
    }
  })
}

function openCollectedPopup(orderId) {
  const state = store.getState()
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) return store.toast('Order not found', 'err')
  const readOnly = stageReached(order, 'Collected')
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const colEv = (order.events || []).filter((e) => e.to === 'Collected').slice(-1)[0]
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = todayYmd(businessTimeZone(state))
  const cur = state.business.currency
  const m = (n) => money(n, cur)

  let lines = (order.items || []).length
    ? order.items.map((it, i) => ({
      id: `cp${i}`, garmentId: it.garmentId, serviceId: it.serviceId, qty: Number(it.quantity) || 1,
    }))
    : [{ id: `cp${Date.now()}`, garmentId: '', serviceId: '', qty: 1 }]

  const lineAmount = (row) => {
    if (!row.garmentId || !row.serviceId) return 0
    const rate = getEffectiveRate(state.rates, row.garmentId, row.serviceId, asOf)
    return (Number(row.qty) || 0) * (rate ? Number(rate.amount) : 0)
  }

  document.querySelectorAll('[data-collected-popup]').forEach((el) => {
    el._collectClose?.()
    el.remove()
  })
  const wrap = document.createElement('div')
  wrap.setAttribute('data-collected-popup', orderId)

  let syncLines = () => {}
  let submitCollected = () => {}

  const close = () => {
    wrap._collectClose = null
    wrap.remove()
  }
  wrap._collectClose = close

  const paint = () => {
    const pieces = lines.reduce((s, r) => s + (Number(r.qty) || 0), 0)
    const amount = readOnly
      ? (order.items || []).reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
      : lines.reduce((s, r) => s + lineAmount(r), 0)
    const validLines = lines.filter((r) => r.garmentId && r.serviceId && Number(r.qty) > 0).length
    const collectedAt = formatDateTime(colEv?.at, businessTimeZone(state))
    const collectedBy = colEv?.actorName || driver?.name || '—'
    const phone = customer?.mobile || '—'
    const address = order.addressSnapshot || [customer?.building, customer?.door ? `Door ${customer.door}` : '', customer?.area].filter(Boolean).join(', ') || '—'
    const itemsHtml = readOnly
      ? ((order.items || []).length
        ? `<div class="collected-pop-head" role="row">
            <span>Garment / Service</span><span>Qty</span><span>Amount</span>
          </div>
          ${(order.items || []).map((it) => `
            <div class="collected-pop-line" role="row">
              <div class="collected-pop-line-main">
                <strong>${esc(it.garmentName)}</strong>
                <span>${esc(it.serviceName)}</span>
              </div>
              <strong class="collected-pop-qty">${Number(it.quantity) || 0}</strong>
              <em>${m(it.lineTotal)}</em>
            </div>`).join('')}`
        : `<div class="collected-pop-empty">No items recorded for this collection.</div>`)
      : `<div class="collected-pop-edit">
          <div class="collected-pop-edit-head" role="row">
            <span>Garment</span><span>Service</span><span>Qty</span><span>Amount</span><span></span>
          </div>
          ${lines.map((row, idx) => `
            <div class="collected-pop-edit-row" data-idx="${idx}" role="row">
              ${searchSelectHtml({
                attr: 'data-cp-garment',
                value: row.garmentId,
                options: garments,
                placeholder: 'Select garment…',
                label: 'Garment',
              })}
              ${searchSelectHtml({
                attr: 'data-cp-service',
                value: row.serviceId,
                options: services,
                placeholder: 'Select service…',
                label: 'Service',
              })}
              <input data-cp-qty type="number" min="1" inputmode="numeric" value="${Number(row.qty) || 1}" aria-label="Quantity" />
              <div class="collected-pop-amt" aria-live="polite">${m(lineAmount(row))}</div>
              <button type="button" class="icon-btn collected-pop-del" data-cp-del title="Remove line" aria-label="Remove line">✕</button>
            </div>`).join('')}
          <div class="collected-pop-edit-foot">
            <button type="button" class="btn btn-sm btn-secondary collected-pop-add" data-cp-add>+ Add Line</button>
            <span class="collected-pop-hint">${validLines ? `${validLines} line${validLines === 1 ? '' : 's'} ready` : 'Select garment and service for each line'}</span>
          </div>
        </div>`

    wrap.innerHTML = `
      <div class="modal-backdrop collected-pop-backdrop" data-close-collected>
        <div class="modal collected-popup" onclick="event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="collected-pop-title">
          <div class="modal-h">
            <div class="collected-pop-titleblock">
              <div class="collected-pop-kicker">${esc(order.orderNumber)}</div>
              <h2 id="collected-pop-title">${readOnly ? 'Collection Complete' : 'Doorstep Collection'}</h2>
              <div class="collected-pop-sub">${esc(order.customerName)}</div>
            </div>
            <button type="button" class="icon-btn" data-close-collected aria-label="Close">✕</button>
          </div>
          <div class="modal-b collected-popup-body">
            <div class="collected-pop-top">
              <div class="collected-pop-cust">
                <div class="collected-pop-cust-row"><span>Mobile</span><strong>${phone !== '—' && customer?.mobile
                  ? `<a class="collected-pop-tel" href="tel:${esc(String(customer.mobile).replace(/\s+/g, ''))}">${esc(phone)}</a>`
                  : esc(phone)}</strong></div>
                <div class="collected-pop-cust-row"><span>Address</span><strong>${esc(address)}</strong></div>
              </div>
              ${readOnly ? badge('Collected', 'ok') : badge('In Progress', 'warn')}
            </div>
            <div class="collected-pop-meta" role="group" aria-label="Collection summary">
              <div><span>Collected By</span><strong>${esc(readOnly ? collectedBy : (driver?.name || state.session?.name || '—'))}</strong></div>
              <div><span>Collected At</span><strong>${esc(readOnly ? collectedAt : 'Pending')}</strong></div>
              <div><span>Pieces</span><strong data-cp-meta-pieces>${pieces}</strong></div>
              <div><span>Amount</span><strong data-cp-meta-amount>${m(amount)}</strong></div>
            </div>
            <div class="collected-pop-section-h">
              <div class="collected-pop-section-label">${readOnly ? 'Collected Items' : 'Garments'}</div>
              ${!readOnly ? `<span class="collected-pop-section-note">Rates apply from the active price list</span>` : ''}
            </div>
            <div class="collected-pop-items">${itemsHtml}</div>
          </div>
          <div class="modal-f collected-pop-footer">
            <div class="collected-pop-footer-total">
              <span>Total</span>
              <strong data-cp-footer-total>${m(amount)}</strong>
            </div>
            <div class="collected-pop-footer-actions">
              <button type="button" class="btn btn-secondary" data-close-collected>${readOnly ? 'Close' : 'Cancel'}</button>
              ${readOnly
                ? ''
                : `${ctrlSShortcutHtml()}
                  <button type="button" class="btn btn-primary" data-cp-save data-ctrl-s ${validLines ? '' : 'disabled'}>Confirm Collection</button>`}
            </div>
          </div>
        </div>
      </div>`

    wrap.querySelectorAll('[data-close-collected]').forEach((b) => {
      b.addEventListener('click', (e) => {
        if (b.classList.contains('modal-backdrop') && e.target !== b) return
        close()
      })
    })

    if (readOnly) return

    syncLines = () => {
      wrap.querySelectorAll('.collected-pop-edit-row').forEach((rowEl, idx) => {
        if (!lines[idx]) return
        lines[idx].garmentId = rowEl.querySelector('[data-cp-garment]')?.value || ''
        lines[idx].serviceId = rowEl.querySelector('[data-cp-service]')?.value || ''
        lines[idx].qty = Math.max(1, Number(rowEl.querySelector('[data-cp-qty]')?.value) || 1)
      })
    }

    submitCollected = () => {
      syncLines()
      const payload = lines
        .filter((r) => r.garmentId && r.serviceId && Number(r.qty) > 0)
        .map((r) => ({ garmentId: r.garmentId, serviceId: r.serviceId, quantity: Number(r.qty) }))
      if (!payload.length) return store.toast('Add at least one garment line', 'err')
      const res = store.collectDoorstep({ orderId, lines: payload })
      if (!res.ok) return store.toast(res.message || 'Failed', 'err')
      close()
      render()
      openStageFlowPopup(orderId, 'receive')
    }

    const refreshTotals = () => {
      syncLines()
      const pcs = lines.reduce((s, r) => s + (Number(r.qty) || 0), 0)
      const amt = lines.reduce((s, r) => s + lineAmount(r), 0)
      const valid = lines.filter((r) => r.garmentId && r.serviceId && Number(r.qty) > 0).length
      const pcsEl = wrap.querySelector('[data-cp-meta-pieces]')
      const amtEl = wrap.querySelector('[data-cp-meta-amount]')
      const footEl = wrap.querySelector('[data-cp-footer-total]')
      if (pcsEl) pcsEl.textContent = String(pcs)
      if (amtEl) amtEl.textContent = m(amt)
      if (footEl) footEl.textContent = m(amt)
      const hint = wrap.querySelector('.collected-pop-hint')
      if (hint) hint.textContent = valid
        ? `${valid} line${valid === 1 ? '' : 's'} ready`
        : 'Select garment and service for each line'
      const saveBtn = wrap.querySelector('[data-cp-save]')
      if (saveBtn) saveBtn.disabled = !valid
      wrap.querySelectorAll('.collected-pop-edit-row').forEach((rowEl, idx) => {
        const rowAmt = rowEl.querySelector('.collected-pop-amt')
        if (rowAmt && lines[idx]) rowAmt.textContent = m(lineAmount(lines[idx]))
      })
    }

    const fieldSequence = () => {
      const seq = []
      wrap.querySelectorAll('.collected-pop-edit-row').forEach((rowEl) => {
        const g = rowEl.querySelector('[data-cp-garment]')?.closest('[data-search-select]')?.querySelector('.search-select-input')
        const s = rowEl.querySelector('[data-cp-service]')?.closest('[data-search-select]')?.querySelector('.search-select-input')
        const q = rowEl.querySelector('[data-cp-qty]')
        if (g) seq.push(g)
        if (s) seq.push(s)
        if (q) seq.push(q)
      })
      const save = wrap.querySelector('[data-cp-save]')
      if (save) seq.push(save)
      return seq
    }

    const focusNextFrom = (el) => {
      const seq = fieldSequence()
      const i = seq.indexOf(el)
      const next = i >= 0 ? seq[i + 1] : seq[0]
      if (!next) return
      next.focus()
      if (typeof next.select === 'function' && next.tagName === 'INPUT') next.select()
    }

    bindSearchSelects(wrap, {
      optionsByAttr: {
        'data-cp-garment': garments,
        'data-cp-service': services,
      },
      onChange: () => refreshTotals(),
      onAdvance: (_hidden, input) => focusNextFrom(input),
    })

    wrap.querySelectorAll('[data-cp-qty]').forEach((el) => {
      el.addEventListener('input', refreshTotals)
      el.addEventListener('change', refreshTotals)
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return
        e.preventDefault()
        const qtys = [...wrap.querySelectorAll('[data-cp-qty]')]
        const rowEl = el.closest('.collected-pop-edit-row')
        const isLastQty = qtys[qtys.length - 1] === el
        const garmentOk = rowEl?.querySelector('[data-cp-garment]')?.value
        const serviceOk = rowEl?.querySelector('[data-cp-service]')?.value
        if (isLastQty && garmentOk && serviceOk) {
          syncLines()
          lines.push({ id: `cp${Date.now()}`, garmentId: '', serviceId: '', qty: 1 })
          paint()
          requestAnimationFrame(() => {
            const lastRow = [...wrap.querySelectorAll('.collected-pop-edit-row')].pop()
            lastRow?.querySelector('.search-select-input')?.focus()
          })
          return
        }
        focusNextFrom(el)
      })
    })
    wrap.querySelector('[data-cp-add]')?.addEventListener('click', () => {
      syncLines()
      lines.push({ id: `cp${Date.now()}`, garmentId: '', serviceId: '', qty: 1 })
      paint()
      requestAnimationFrame(() => {
        const lastRow = [...wrap.querySelectorAll('.collected-pop-edit-row')].pop()
        lastRow?.querySelector('.search-select-input')?.focus()
      })
    })
    wrap.querySelectorAll('[data-cp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncLines()
        const idx = Number(btn.closest('[data-idx]')?.getAttribute('data-idx'))
        lines = lines.filter((_, i) => i !== idx)
        if (!lines.length) lines = [{ id: `cp${Date.now()}`, garmentId: '', serviceId: '', qty: 1 }]
        paint()
      })
    })
    wrap.querySelector('[data-cp-save]')?.addEventListener('click', () => submitCollected())

    requestAnimationFrame(() => {
      const first = wrap.querySelector('.collected-pop-edit-row .search-select-input')
      if (first && !first.value) first.focus()
    })
  }

  document.body.appendChild(wrap)
  paint()
}

function openPickupRequestModal() {
  const state = store.getState()
  const drivers = state.staff.filter((s) => s.role === 'delivery' && s.enabled)
  const customerOpts = state.customers.map((c) => ({
    id: c.id,
    name: `${c.code} — ${c.name}`,
    addr: `${c.building}, Door ${c.door}, ${c.area}`,
  }))
  const driverOpts = [
    { id: '', name: 'Unassigned' },
    ...drivers.map((d) => ({ id: d.id, name: d.name })),
  ]
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('pr-new', 'New Pickup Request', `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field span-2"><label>Customer <span class="req">*</span></label>
        ${searchSelectHtml({
          attr: 'id="m-pr-customer" data-pr-customer',
          value: '',
          options: customerOpts,
          placeholder: 'Select customer…',
          label: 'Customer',
        })}
      </div>
      <div class="field"><label>Preferred date & time</label><input id="m-pr-datetime" type="datetime-local" value="${esc(preferredDateTimeDefault(17, 0))}" /></div>
      <div class="field"><label>Assign delivery (optional)</label>
        ${searchSelectHtml({
          attr: 'id="m-pr-driver" data-pr-driver',
          value: '',
          options: driverOpts,
          placeholder: 'Search delivery…',
          label: 'Assign delivery',
        })}
      </div>
      <div class="field span-2"><label>Building / Door</label><input id="m-pr-addr" readonly placeholder="Select customer" /></div>
      <div class="field"><label>Landmark</label><input id="m-pr-landmark" /></div>
      <div class="field span-2"><label>Instructions</label><textarea id="m-pr-notes"></textarea></div>
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="pr-new">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="m-pr-save" data-ctrl-s>Save request</button>`)
  document.body.appendChild(wrap)
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) wrap.remove()
  })

  const syncCustomerAddr = () => {
    const customerId = wrap.querySelector('#m-pr-customer')?.value || ''
    const c = customerOpts.find((o) => o.id === customerId)
    const addr = wrap.querySelector('#m-pr-addr')
    if (addr) addr.value = c?.addr || ''
  }

  bindSearchSelects(wrap, {
    optionsByAttr: {
      'data-pr-customer': customerOpts,
      'data-pr-driver': driverOpts,
    },
    onChange: (hidden) => {
      if (hidden?.id === 'm-pr-customer' || hidden?.hasAttribute?.('data-pr-customer')) syncCustomerAddr()
    },
  })
  // Default Unassigned visible label
  const driverInput = wrap.querySelector('[data-pr-driver]')?.closest('[data-search-select]')?.querySelector('.search-select-input')
  if (driverInput && !wrap.querySelector('#m-pr-driver')?.value) driverInput.value = 'Unassigned'

  wrap.querySelector('#m-pr-save')?.addEventListener('click', () => {
    const res = store.createPickupRequest({
      customerId: wrap.querySelector('#m-pr-customer')?.value,
      preferredTime: preferredDateTimeValue(wrap.querySelector('#m-pr-datetime')),
      landmark: wrap.querySelector('#m-pr-landmark')?.value,
      notes: wrap.querySelector('#m-pr-notes')?.value,
      assignedDeliveryId: wrap.querySelector('#m-pr-driver')?.value || null,
    })
    if (res.ok) {
      wrap.remove()
      ui.asgTab = 'pickup'
      if (route().path !== '/assignments') go('/assignments')
      else render()
    } else store.toast(res.message || 'Failed', 'err')
  })
}

function openAssignDriverModal(orderIdOrIds, mode = 'pickup') {
  const state = store.getState()
  const orderIds = Array.isArray(orderIdOrIds) ? orderIdOrIds.filter(Boolean) : [orderIdOrIds].filter(Boolean)
  const orders = orderIds.map((oid) => state.orders.find((o) => o.id === oid)).filter(Boolean)
  if (!orders.length) return
  const order = orders[0]
  const drivers = state.staff.filter((s) => s.role === 'delivery' && s.enabled)
  let selectedId = orders.length === 1 ? (order.assignedDeliveryId || '') : ''
  let query = ''
  const isDelivery = mode === 'delivery' || orders.some((o) => ['Ready', 'Out for Delivery'].includes(o.laundryStatus))
  const subLabel = orders.length > 1
    ? `${orders.length} orders selected`
    : `${esc(order.orderNumber)} · ${esc(order.customerName)}`

  const wrap = document.createElement('div')
  const paint = () => {
    const list = drivers.filter((d) => {
      if (!query) return true
      const q = query.toLowerCase()
      return d.name.toLowerCase().includes(q) || (d.mobile || '').includes(q) || (d.login || '').toLowerCase().includes(q)
    })
    wrap.innerHTML = `
      <div class="modal-backdrop" data-close-modal="asg">
        <div class="modal modal-lg assign-modal" onclick="event.stopPropagation()">
          <div class="modal-h assign-modal-h">
            <div>
              <h2>${isDelivery ? 'Assign delivery' : 'Assign Driver'}</h2>
              <div class="assign-sub">${subLabel}</div>
            </div>
            <button class="icon-btn" data-close-modal="asg" style="color:#fff">✕</button>
          </div>
          <div class="modal-b">
            <div class="assign-search-row">
              <input id="asg-emp-q" type="text" placeholder="Search driver…" value="${esc(query)}" />
              <span class="assign-avail">${list.length} available</span>
            </div>
            <div class="assign-list">
              <table class="data-table assign-table">
                <thead><tr><th>Driver</th><th>Role</th><th>Mobile</th><th>Action</th></tr></thead>
                <tbody>${list.map((d) => {
                  const initials = d.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
                  const active = selectedId === d.id
                  return `<tr class="${active ? 'is-selected' : ''}">
                    <td><div class="emp-cell"><span class="emp-avatar">${esc(initials)}</span>${esc(d.name)}</div></td>
                    <td>Delivery</td>
                    <td>${esc(d.mobile || '—')}</td>
                    <td><button type="button" class="btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}" data-pick-driver="${d.id}">${active ? 'Selected' : '+ Assign'}</button></td>
                  </tr>`
                }).join('') || `<tr><td colspan="4"><div class="empty">No drivers found</div></td></tr>`}</tbody>
              </table>
            </div>
          </div>
          <div class="modal-f">
            <button class="btn btn-secondary" data-close-modal="asg">Cancel</button>
            ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="asg-save" data-ctrl-s>Save Assignment</button>
          </div>
        </div>
      </div>`
    wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
    wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) wrap.remove()
    })
    wrap.querySelector('#asg-emp-q')?.addEventListener('input', (e) => {
      query = e.target.value
      paint()
      const input = wrap.querySelector('#asg-emp-q')
      if (input) {
        input.focus()
        input.setSelectionRange(query.length, query.length)
      }
    })
    wrap.querySelectorAll('[data-pick-driver]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedId = btn.getAttribute('data-pick-driver')
        paint()
      })
    })
    wrap.querySelector('#asg-save')?.addEventListener('click', () => {
      if (!selectedId) return store.toast('Select a driver', 'err')
      const save = () => {
        const ids = orders.map((o) => o.id)
        if (isDelivery) store.assignDeliveries(ids, selectedId)
        else store.assignPickups(ids, selectedId)
        ui.asgSelected = []
        wrap.remove()
        render()
      }
      const already = orders.filter((o) => o.assignedDeliveryId)
      if (!already.length) {
        save()
        return
      }
      const staffById = Object.fromEntries(state.staff.map((s) => [s.id, s]))
      const lines = already.map((o) => {
        const cur = staffById[o.assignedDeliveryId]?.name || 'Assigned'
        return `<li><strong>${esc(o.orderNumber)}</strong> — currently ${esc(cur)}</li>`
      }).join('')
      const confirmWrap = document.createElement('div')
      confirmWrap.className = 'asg-confirm-layer'
      confirmWrap.innerHTML = `
        <div class="modal-backdrop asg-confirm-backdrop">
          <div class="modal asg-confirm-modal" onclick="event.stopPropagation()" role="alertdialog" aria-labelledby="asg-confirm-title">
            <div class="modal-h">
              <h2 id="asg-confirm-title">Already assigned</h2>
              <button type="button" class="icon-btn" data-asg-confirm-cancel aria-label="Close">✕</button>
            </div>
            <div class="modal-b">
              <p class="asg-confirm-lead">
                ${already.length === 1
                  ? 'This order is already assigned. Do you want to continue and reassign?'
                  : `${already.length} of the selected orders are already assigned. Do you want to continue and reassign?`}
              </p>
              <ul class="asg-confirm-list">${lines}</ul>
            </div>
            <div class="modal-f">
              <button type="button" class="btn btn-secondary" data-asg-confirm-cancel>No, cancel</button>
              <button type="button" class="btn btn-primary" data-asg-confirm-ok>Yes, continue</button>
            </div>
          </div>
        </div>`
      wrap.appendChild(confirmWrap)
      const dismiss = () => confirmWrap.remove()
      confirmWrap.querySelectorAll('[data-asg-confirm-cancel]').forEach((b) => b.addEventListener('click', dismiss))
      confirmWrap.querySelector('.asg-confirm-backdrop')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) dismiss()
      })
      confirmWrap.querySelector('[data-asg-confirm-ok]')?.addEventListener('click', () => {
        dismiss()
        save()
      })
    })
  }

  document.body.appendChild(wrap)
  paint()
}

function closeCalendarDayPopup() {
  document.querySelectorAll('[data-cal-day-popup]').forEach((el) => el.remove())
}

function openCalendarDayPopup(ymd) {
  const day = String(ymd || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return
  const state = store.getState()
  closeCalendarDayPopup()
  const wrap = document.createElement('div')
  wrap.setAttribute('data-cal-day-popup', day)
  wrap.innerHTML = `
    <div class="modal-backdrop rpt-cal-day-backdrop" data-close-cal-day>
      <div class="modal rpt-cal-day-modal" onclick="event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="cdp-title">
        <div class="modal-h">
          <h2 id="cdp-title">Daily Summary</h2>
          <button type="button" class="icon-btn" data-close-cal-day aria-label="Close">✕</button>
        </div>
        <div class="modal-b">${V.viewCalendarDayDetail(state, day)}</div>
        <div class="modal-f">
          <button type="button" class="btn btn-secondary" data-close-cal-day>Close</button>
        </div>
      </div>
    </div>`
  document.body.appendChild(wrap)

  const close = () => {
    wrap.remove()
    if (ui.reportUi?.calDay === day) {
      ui.reportUi = { ...ui.reportUi, calDay: '' }
      render()
    }
  }
  wrap.querySelector('.rpt-cal-day-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close()
  })
  wrap.querySelectorAll('button[data-close-cal-day]').forEach((b) => {
    b.addEventListener('click', close)
  })
  wrap.querySelector('[data-cal-day-prev]')?.addEventListener('click', () => {
    handleAction('rpt-cal-day-prev', wrap.querySelector('[data-cal-day-prev]'))
  })
  wrap.querySelector('[data-cal-day-next]')?.addEventListener('click', () => {
    handleAction('rpt-cal-day-next', wrap.querySelector('[data-cal-day-next]'))
  })
  wrap.querySelectorAll('a[href^="#/orders/"]').forEach((a) => {
    a.addEventListener('click', () => closeCalendarDayPopup())
  })
}

function bindCustomerPaymentForm(wrap, customerId, { onDone } = {}) {
  const state = store.getState()
  const unpaidCount = state.orders.filter((o) => o.customerId === customerId && orderDue(o) > 0.001).length
  const rootPay = wrap.querySelector('.cust-pay')
  if (!rootPay || !unpaidCount) return

  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const amtInput = wrap.querySelector('#cpay-amt')
  const allCb = wrap.querySelector('#cpay-all')
  let amtTouched = false

  const selectedRows = () => [...wrap.querySelectorAll('.cpay-order:checked')]
  const selectedDue = () => selectedRows().reduce((s, el) => s + (Number(el.getAttribute('data-due')) || 0), 0)

  const syncTotals = () => {
    const due = selectedDue()
    const paying = Math.max(0, Number(amtInput?.value) || 0)
    const balance = due - paying
    const dueEl = wrap.querySelector('#cpay-due')
    const payingEl = wrap.querySelector('#cpay-paying')
    const balEl = wrap.querySelector('#cpay-balance')
    const balWrap = wrap.querySelector('#cpay-balance-wrap')
    if (dueEl) dueEl.textContent = m(due)
    if (payingEl) payingEl.textContent = m(paying)
    if (balEl) {
      if (balance > 0.001) {
        balEl.textContent = m(balance)
        balWrap?.classList.remove('is-credit')
        balWrap?.classList.add('is-due')
        balWrap.querySelector('span').textContent = 'Balance'
      } else if (balance < -0.001) {
        balEl.textContent = m(Math.abs(balance))
        balWrap?.classList.remove('is-due')
        balWrap?.classList.add('is-credit')
        balWrap.querySelector('span').textContent = 'Credit'
      } else {
        balEl.textContent = m(0)
        balWrap?.classList.remove('is-due', 'is-credit')
        balWrap.querySelector('span').textContent = 'Balance'
      }
    }
    const submit = wrap.querySelector('#cpay-submit')
    if (submit) submit.disabled = !selectedRows().length || paying <= 0
  }

  const syncAmountFromSelection = () => {
    if (amtTouched) {
      syncTotals()
      return
    }
    if (amtInput) amtInput.value = selectedDue().toFixed(2)
    syncTotals()
  }

  allCb?.addEventListener('change', () => {
    wrap.querySelectorAll('.cpay-order').forEach((cb) => { cb.checked = allCb.checked })
    syncAmountFromSelection()
  })
  wrap.querySelectorAll('.cpay-order').forEach((cb) => {
    cb.addEventListener('change', () => {
      const boxes = [...wrap.querySelectorAll('.cpay-order')]
      if (allCb) allCb.checked = boxes.length > 0 && boxes.every((b) => b.checked)
      syncAmountFromSelection()
    })
  })
  amtInput?.addEventListener('input', () => {
    amtTouched = true
    syncTotals()
  })

  wrap.querySelector('#cpay-submit')?.addEventListener('click', () => {
    const orderIds = selectedRows().map((el) => el.value)
    const amount = Number(amtInput?.value) || 0
    const method = wrap.querySelector('#cpay-method')?.value || 'Cash'
    if (!orderIds.length) return store.toast('Select at least one order', 'err')
    if (amount <= 0) return store.toast('Enter amount', 'err')
    const res = store.recordCustomerPayment({ customerId, amount, method, orderIds })
    if (!res.ok) return store.toast(res.message || 'Payment failed', 'err')
    onDone?.()
  })

  syncTotals()
}

function openReceivePaymentPicker() {
  const state = store.getState()
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const customerOpts = state.customers
    .map((c) => {
      const due = customerOutstandingDue(state.orders, c.id)
      return {
        id: c.id,
        name: `${c.code} — ${c.name}`,
        code: c.code || '',
        displayName: c.name || '',
        mobile: c.mobile || '',
        addr: [c.building, c.door ? `Door ${c.door}` : '', c.area].filter(Boolean).join(', '),
        due,
        meta: due > 0.001 ? m(due) : 'Settled',
      }
    })
    .sort((a, b) => (b.due - a.due) || String(a.name).localeCompare(String(b.name)))

  document.querySelectorAll('[data-receive-pay-picker]').forEach((el) => el.remove())
  document.querySelectorAll('[data-customer-pay-modal]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-receive-pay-picker', '1')
  wrap.innerHTML = modal('rpick', 'Receive Payment', `
    <div class="field rpick-field">
      <label>Customer <span class="req">*</span></label>
      ${searchSelectHtml({
        attr: 'id="rpick-customer" data-rpick-customer',
        value: '',
        options: customerOpts,
        placeholder: 'Search by code, name, or mobile…',
        label: 'Customer',
      })}
    </div>
    <div class="rpick-pay-host is-empty" id="rpick-pay-host" aria-live="polite">
      <div class="rpick-empty">
        <div class="rpick-empty-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M8 14h3"/></svg>
        </div>
        <strong>Select a customer</strong>
        <span>Outstanding invoices and payment options will appear here.</span>
      </div>
    </div>`, `
    <button type="button" class="btn btn-secondary" data-close-modal="rpick">Cancel</button>
    <span id="rpick-apply-slot"></span>`)
  document.body.appendChild(wrap)
  wrap.querySelector('.modal')?.classList.add('rpick-modal')
  wrap.querySelector('.modal-b')?.classList.add('rpick-body')
  wrap.querySelector('.modal-f')?.classList.add('rpick-footer')

  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-modal="rpick"]').forEach((b) => b.addEventListener('click', close))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close()
  })

  const paintPayment = (customerId) => {
    const host = wrap.querySelector('#rpick-pay-host')
    const applySlot = wrap.querySelector('#rpick-apply-slot')
    if (!host || !applySlot) return
    const live = store.getState()
    if (!customerId) {
      host.className = 'rpick-pay-host is-empty'
      host.innerHTML = `
        <div class="rpick-empty">
          <div class="rpick-empty-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M8 14h3"/></svg>
          </div>
          <strong>Select a customer</strong>
          <span>Outstanding invoices and payment options will appear here.</span>
        </div>`
      applySlot.innerHTML = ''
      return
    }
    const unpaidCount = live.orders.filter((o) => o.customerId === customerId && orderDue(o) > 0.001).length
    host.className = 'rpick-pay-host'
    host.innerHTML = V.viewCustomerPayment(live, customerId)
    applySlot.innerHTML = unpaidCount
      ? `${ctrlSShortcutHtml()}<button type="button" class="btn btn-primary" id="cpay-submit" data-ctrl-s>Apply payment</button>`
      : ''
    bindCustomerPaymentForm(wrap, customerId, { onDone: close })
  }

  bindSearchSelects(wrap, {
    optionsByAttr: { 'data-rpick-customer': customerOpts },
    onChange: (hidden) => paintPayment(hidden?.value || ''),
  })

  requestAnimationFrame(() => {
    wrap.querySelector('[data-search-select] .search-select-input')?.focus()
  })
}

function openCustomerPaymentModal(customerId) {
  const state = store.getState()
  const customer = state.customers.find((c) => c.id === customerId)
  if (!customer) return store.toast('Customer not found', 'err')
  document.querySelectorAll('[data-customer-pay-modal]').forEach((el) => el.remove())
  document.querySelectorAll('[data-receive-pay-picker]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-customer-pay-modal', customerId)
  const unpaidCount = state.orders.filter((o) => o.customerId === customerId && orderDue(o) > 0.001).length
  wrap.innerHTML = modal('cpay', `Receive Payment — ${esc(customer.name)}`, V.viewCustomerPayment(state, customerId), `
    <button type="button" class="btn btn-secondary" data-close-modal="cpay">Cancel</button>
    ${unpaidCount
      ? `${ctrlSShortcutHtml()}<button type="button" class="btn btn-primary" id="cpay-submit" data-ctrl-s>Apply payment</button>`
      : ''}`)
  document.body.appendChild(wrap)

  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-modal="cpay"]').forEach((b) => b.addEventListener('click', close))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) close()
  })

  bindCustomerPaymentForm(wrap, customerId, { onDone: close })
}

function openNotificationDrawer(notifId) {
  const state = store.getState()
  const notif = state.notifications.find((n) => n.id === notifId)
  if (!notif) return store.toast('Notification not found', 'err')
  store.markNotificationRead(notifId)
  document.querySelectorAll('[data-notif-drawer]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-notif-drawer', notifId)
  const orderId = notif.relatedOrderId || ''
  wrap.innerHTML = `
    <div class="drawer-backdrop" data-close-notif></div>
    <aside class="drawer notif-drawer" role="dialog" aria-modal="true" aria-label="Notification report">
      <div class="drawer-h">
        <div>
          <div class="notif-drawer-eyebrow">Notification report</div>
          <h2>${esc(notif.title)}</h2>
        </div>
        <button type="button" class="icon-btn" data-close-notif aria-label="Close">✕</button>
      </div>
      <div class="drawer-b notif-drawer-body">
        ${V.viewNotificationReport(store.getState(), notifId)}
      </div>
      <div class="drawer-f notif-drawer-f">
        <button type="button" class="btn btn-secondary" data-close-notif>Close</button>
        ${orderId ? `<a class="btn btn-primary" href="#/orders/${esc(orderId)}" data-close-notif>Go to order</a>` : ''}
      </div>
    </aside>`
  document.body.appendChild(wrap)
  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-notif]').forEach((b) => {
    b.addEventListener('click', () => close())
  })
}

function openCustomerHistoryModal(customerId) {
  const state = store.getState()
  const customer = state.customers.find((c) => c.id === customerId)
  if (!customer) return store.toast('Customer not found', 'err')
  document.querySelectorAll('[data-customer-history-drawer]').forEach((el) => el.remove())
  const wrap = document.createElement('div')
  wrap.setAttribute('data-customer-history-drawer', customerId)
  wrap.innerHTML = `
    <div class="drawer-backdrop" data-close-cust-hist></div>
    <aside class="drawer cust-hist-drawer" role="dialog" aria-modal="true" aria-label="Customer order history">
      <div class="drawer-h">
        <h2>Customer order history</h2>
        <button type="button" class="icon-btn" data-close-cust-hist aria-label="Close">✕</button>
      </div>
      <div class="drawer-b cust-hist-drawer-body">
        ${V.viewCustomerHistory(state, customerId)}
      </div>
      <div class="drawer-f cust-hist-drawer-f">
        <button type="button" class="btn btn-secondary" data-close-cust-hist>Close</button>
        <button type="button" class="btn btn-primary" data-print-cust-hist>Print</button>
      </div>
    </aside>`
  document.body.appendChild(wrap)
  const close = () => wrap.remove()
  wrap.querySelectorAll('[data-close-cust-hist]').forEach((b) => b.addEventListener('click', close))
  wrap.querySelector('[data-print-cust-hist]')?.addEventListener('click', () => {
    const sheet = wrap.querySelector('[data-cust-hist-print]')
    if (!sheet) return
    const cssHrefs = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .map((l) => l.href)
      .filter(Boolean)
    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;inset:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow.document
    doc.open()
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />
      <title>Customer Order History — ${esc(customer.name)}</title>
      ${cssHrefs.map((h) => `<link rel="stylesheet" href="${esc(h)}" />`).join('')}
      <style>
        html, body { margin: 0; padding: 16px; background: #fff !important; }
        .cust-hist-head, .data-table th, .badge {
          -webkit-print-color-adjust: exact; print-color-adjust: exact;
        }
      </style>
    </head><body>
      <h2 style="margin:0 0 12px;font:700 16px/1.3 var(--font,#1a2332)">Customer order history</h2>
      ${sheet.outerHTML}
    </body></html>`)
    doc.close()
    setTimeout(() => {
      try { iframe.contentWindow.focus(); iframe.contentWindow.print() } catch (_) {}
      setTimeout(() => iframe.remove(), 1200)
    }, 250)
  })
}

function openRateModal(existing) {
  const state = store.getState()
  const cur = businessCurrency(state)
  const today = todayYmd(businessTimeZone(state))
  const item = existing || {
    garmentId: state.garments.find((g) => g.active !== false)?.id || '',
    serviceId: state.services.find((s) => s.active !== false)?.id || '',
    amount: '',
    currency: cur,
    effectiveDate: today,
    active: true,
  }
  const garmentOpts = state.garments
    .filter((g) => g.active !== false || g.id === item.garmentId)
    .map((g) => `<option value="${esc(g.id)}" ${g.id === item.garmentId ? 'selected' : ''}>${esc(g.name)}</option>`)
    .join('')
  const serviceOpts = state.services
    .filter((s) => s.active !== false || s.id === item.serviceId)
    .map((s) => `<option value="${esc(s.id)}" ${s.id === item.serviceId ? 'selected' : ''}>${esc(s.name)}</option>`)
    .join('')
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('rate-item', existing ? 'Edit Rate' : 'Add Rate', `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field"><label>Garment <span class="req">*</span></label>
        <select id="rate-m-garment">${garmentOpts || '<option value="">No garments</option>'}</select></div>
      <div class="field"><label>Service <span class="req">*</span></label>
        <select id="rate-m-service">${serviceOpts || '<option value="">No services</option>'}</select></div>
      <div class="field"><label>Amount (${esc(cur)}) <span class="req">*</span></label>
        <input id="rate-m-amount" type="number" min="0" step="0.01" value="${item.amount === '' || item.amount == null ? '' : Number(item.amount)}" placeholder="0.00" /></div>
      <div class="field"><label>Currency</label>
        <input value="${esc(cur)}" disabled />
        <small class="field-hint">Set in Setup → Business.</small></div>
      <div class="field span-2"><label>Effective date</label>
        <input id="rate-m-effective" type="date" value="${esc(item.effectiveDate || today)}" />
        <small class="field-hint">The latest effective date on or before the order date is used for pricing.</small></div>
      ${existing ? `
      <div class="field span-2"><label>Status</label>
        <select id="rate-m-active">
          <option value="1" ${item.active !== false ? 'selected' : ''}>Active</option>
          <option value="0" ${item.active === false ? 'selected' : ''}>Disabled</option>
        </select>
        <small class="field-hint">Disabled rates are ignored when calculating prices.</small></div>` : `
      <div class="field span-2">
        <div class="cat-m-active-note">New rates are created as <strong>Active</strong> automatically.</div>
      </div>`}
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="rate-item">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="rate-m-save" data-ctrl-s>Save</button>`)
  document.body.appendChild(wrap)
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) wrap.remove()
  })
  wrap.querySelector('#rate-m-amount')?.focus()
  wrap.querySelector('#rate-m-save')?.addEventListener('click', () => {
    const garmentId = document.getElementById('rate-m-garment')?.value || ''
    const serviceId = document.getElementById('rate-m-service')?.value || ''
    const amountRaw = document.getElementById('rate-m-amount')?.value
    const amount = Number(amountRaw)
    const currency = businessCurrency(store.getState())
    const effectiveDate = document.getElementById('rate-m-effective')?.value || today
    if (!garmentId || !serviceId) return store.toast('Garment and service are required', 'err')
    if (amountRaw === '' || Number.isNaN(amount) || amount < 0) return store.toast('Invalid amount', 'err')
    const live = store.getState()
    if (existing) {
      const active = document.getElementById('rate-m-active')?.value !== '0'
      store.set({
        rates: live.rates.map((r) => (r.id === existing.id
          ? { ...r, garmentId, serviceId, amount, currency, effectiveDate, active }
          : r)),
      })
      store.toast('Updated')
    } else {
      store.set({
        rates: [...live.rates, {
          id: uid('rate'),
          garmentId,
          serviceId,
          amount,
          currency,
          effectiveDate,
          active: true,
        }],
      })
      store.toast('Created')
    }
    wrap.remove()
  })
}

function openDiscountModal(existing) {
  const item = existing || { name: '', type: 'fixed', value: '', active: true }
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('discount-item', existing ? 'Edit Discount' : 'Add Discount', `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field span-2"><label>Name <span class="req">*</span></label>
        <input id="disc-m-name" value="${esc(item.name || '')}" placeholder="e.g. Loyalty 10%" /></div>
      <div class="field"><label>Type <span class="req">*</span></label>
        <select id="disc-m-type">
          <option value="fixed" ${item.type !== 'percentage' ? 'selected' : ''}>Fixed</option>
          <option value="percentage" ${item.type === 'percentage' ? 'selected' : ''}>Percentage</option>
        </select></div>
      <div class="field"><label>Value <span class="req">*</span></label>
        <input id="disc-m-value" type="number" min="0" step="0.01" value="${item.value === '' || item.value == null ? '' : Number(item.value)}" placeholder="0" /></div>
      ${existing ? `
      <div class="field span-2"><label>Status</label>
        <select id="disc-m-active">
          <option value="1" ${item.active !== false ? 'selected' : ''}>Active</option>
          <option value="0" ${item.active === false ? 'selected' : ''}>Disabled</option>
        </select>
        <small class="field-hint">Disabled discounts cannot be selected on new orders.</small></div>` : `
      <div class="field span-2">
        <div class="cat-m-active-note">New discounts are created as <strong>Active</strong> automatically.</div>
      </div>`}
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="discount-item">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="disc-m-save" data-ctrl-s>Save</button>`)
  document.body.appendChild(wrap)
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) wrap.remove()
  })
  wrap.querySelector('#disc-m-name')?.focus()
  wrap.querySelector('#disc-m-save')?.addEventListener('click', () => {
    const name = document.getElementById('disc-m-name')?.value.trim()
    const type = document.getElementById('disc-m-type')?.value === 'percentage' ? 'percentage' : 'fixed'
    const valueRaw = document.getElementById('disc-m-value')?.value
    const value = Number(valueRaw)
    if (!name) return store.toast('Name is required', 'err')
    if (valueRaw === '' || Number.isNaN(value) || value < 0) return store.toast('Invalid value', 'err')
    if (type === 'percentage' && value > 100) return store.toast('Percentage cannot exceed 100', 'err')
    const live = store.getState()
    if (existing) {
      const active = document.getElementById('disc-m-active')?.value !== '0'
      store.set({
        discounts: live.discounts.map((d) => (d.id === existing.id
          ? { ...d, name, type, value, active }
          : d)),
      })
      store.toast('Updated')
    } else {
      store.set({
        discounts: [...live.discounts, { id: uid('d'), name, type, value, active: true }],
      })
      store.toast('Created')
    }
    wrap.remove()
  })
}

function openCatalogItemModal(existing, tab = 'garments') {
  const isGarment = tab === 'garments'
  const state = store.getState()
  const list = isGarment ? state.garments : state.services
  const nextSort = list.reduce((max, item) => Math.max(max, Number(item.sort) || 0), 0) + 1
  const title = existing
    ? (isGarment ? 'Edit Garment' : 'Edit Service')
    : (isGarment ? 'Add Garment' : 'Add Service')
  const item = existing || { name: '', active: true, sort: nextSort }
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('catalog-item', title, `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field span-2"><label>Name <span class="req">*</span></label>
        <input id="cat-m-name" value="${esc(item.name || '')}" placeholder="${isGarment ? 'e.g. Shirt' : 'e.g. Wash Only'}" /></div>
      <div class="field span-2"><label>Sort Order</label>
        <input id="cat-m-sort" type="number" min="1" step="1" value="${Number(item.sort) || nextSort}" />
        <small class="field-hint">Lower numbers show first in lists and dropdowns (1, 2, 3…). New items get the next number automatically.</small></div>
      ${existing ? `
      <div class="field span-2"><label>Status</label>
        <select id="cat-m-active">
          <option value="1" ${item.active !== false ? 'selected' : ''}>Active</option>
          <option value="0" ${item.active === false ? 'selected' : ''}>Disabled</option>
        </select>
        <small class="field-hint">New items are always created as Active. Use Disable on the list to turn one off.</small></div>` : `
      <div class="field span-2">
        <div class="cat-m-active-note">New items are created as <strong>Active</strong> automatically.</div>
      </div>`}
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="catalog-item">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="cat-m-save" data-ctrl-s>Save</button>`)
  document.body.appendChild(wrap)
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) wrap.remove()
  })
  wrap.querySelector('#cat-m-name')?.focus()
  wrap.querySelector('#cat-m-save')?.addEventListener('click', () => {
    const name = document.getElementById('cat-m-name')?.value.trim()
    if (!name) return store.toast('Name is required', 'err')
    const sort = Math.max(1, Number(document.getElementById('cat-m-sort')?.value) || nextSort)
    const live = store.getState()
    if (existing) {
      const active = document.getElementById('cat-m-active')?.value !== '0'
      if (isGarment) {
        store.set({
          garments: live.garments.map((g) => (g.id === existing.id ? { ...g, name, sort, active } : g)),
        })
      } else {
        store.set({
          services: live.services.map((g) => (g.id === existing.id ? { ...g, name, sort, active } : g)),
        })
      }
      store.toast('Updated')
    } else {
      const payload = {
        id: uid(isGarment ? 'g' : 'svc'),
        name,
        active: true,
        sort,
        ...(isGarment ? {} : { rules: {} }),
      }
      if (isGarment) store.set({ garments: [...live.garments, payload] })
      else store.set({ services: [...live.services, payload] })
      store.toast('Created')
    }
    wrap.remove()
  })
}

function openCustomerModal(existing, { onSaved } = {}) {
  const isAdmin = store.getState().session.role === ROLES.ADMIN
  const c = existing || { name: '', mobile: '', area: '', building: '', door: '', notes: '', accessEnabled: true }
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('cust', existing ? 'Edit Customer' : 'Add Customer', `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field"><label>Name <span class="req">*</span></label><input id="m-name" value="${esc(c.name)}" /></div>
      <div class="field"><label>Mobile <span class="req">*</span></label><input id="m-mobile" value="${esc(c.mobile)}" /></div>
      <div class="field"><label>Area</label><input id="m-area" value="${esc(c.area || '')}" /></div>
      <div class="field"><label>Building <span class="req">*</span></label><input id="m-building" value="${esc(c.building || '')}" /></div>
      <div class="field"><label>Door <span class="req">*</span></label><input id="m-door" value="${esc(c.door || '')}" /></div>
      <div class="field span-2"><label>Notes</label><textarea id="m-notes">${esc(c.notes || '')}</textarea></div>
      ${isAdmin && existing ? `<div class="field"><label>Portal access</label>
        <select id="m-access"><option value="1" ${c.accessEnabled?'selected':''}>Enabled</option>
        <option value="0" ${!c.accessEnabled?'selected':''}>Disabled</option></select></div>` : ''}
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="cust">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="m-save-cust" data-ctrl-s>Save</button>`)
  document.body.appendChild(wrap)
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) wrap.remove()
  })
  wrap.querySelector('#m-save-cust').addEventListener('click', () => {
    const payload = {
      name: document.getElementById('m-name').value.trim(),
      mobile: document.getElementById('m-mobile').value.trim(),
      area: document.getElementById('m-area').value.trim(),
      building: document.getElementById('m-building').value.trim(),
      door: document.getElementById('m-door').value.trim(),
      notes: document.getElementById('m-notes').value.trim(),
    }
    if (!payload.name || !payload.mobile || !payload.building || !payload.door) {
      store.toast('Fill required fields', 'err')
      return
    }
    if (existing) {
      const accessEl = document.getElementById('m-access')
      const updated = {
        ...existing, ...payload,
        accessEnabled: accessEl ? accessEl.value === '1' : existing.accessEnabled,
      }
      store.updateCustomer(updated)
      wrap.remove()
      onSaved?.(updated)
    } else {
      const created = store.createCustomer(payload)
      wrap.remove()
      onSaved?.(created)
    }
    if (route().path === '/customers/new') go('/customers')
  })
}

function openStaffModal(existing) {
  const s = existing || { name: '', login: '', mobile: '', role: 'manager', pin: '', enabled: true }
  const wrap = document.createElement('div')
  wrap.innerHTML = modal('staff', existing ? 'Edit Staff' : 'Add Staff', `
    <div class="form-grid" style="grid-template-columns:1fr 1fr">
      <div class="field"><label>Name *</label><input id="s-name" value="${esc(s.name)}" /></div>
      <div class="field"><label>Login *</label><input id="s-login" value="${esc(s.login)}" /></div>
      <div class="field"><label>Mobile</label><input id="s-mobile" value="${esc(s.mobile || '')}" /></div>
      <div class="field"><label>Role</label>
        <select id="s-role">
          <option value="admin" ${s.role==='admin'?'selected':''}>Admin</option>
          <option value="manager" ${s.role==='manager'?'selected':''}>Manager</option>
          <option value="delivery" ${s.role==='delivery'?'selected':''}>Delivery</option>
        </select></div>
      <div class="field"><label>PIN</label>
        <div style="display:flex;gap:8px">
          <input id="s-pin" value="" placeholder="${existing ? 'Leave blank to keep' : '6 digits'}" />
          <button type="button" class="btn btn-secondary" id="s-gen">Generate</button>
        </div></div>
      <div class="field"><label>Status</label>
        <select id="s-enabled"><option value="1" ${s.enabled?'selected':''}>Enabled</option>
        <option value="0" ${!s.enabled?'selected':''}>Disabled</option></select></div>
    </div>`, `
    <button class="btn btn-secondary" data-close-modal="staff">Cancel</button>
    ${ctrlSShortcutHtml()}<button class="btn btn-primary" id="s-save" data-ctrl-s>Save</button>`)
  document.body.appendChild(wrap)
  let generated = null
  wrap.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => wrap.remove()))
  wrap.querySelector('#s-gen').addEventListener('click', () => {
    generated = String(Math.floor(100000 + Math.random() * 900000))
    document.getElementById('s-pin').value = generated
  })
  wrap.querySelector('#s-save').addEventListener('click', () => {
    const pin = document.getElementById('s-pin').value
    if (!existing && !/^\d{6}$/.test(pin)) return store.toast('Six-digit PIN required', 'err')
    store.saveStaff({
      ...(existing || {}),
      id: existing?.id,
      name: document.getElementById('s-name').value,
      login: document.getElementById('s-login').value,
      mobile: document.getElementById('s-mobile').value,
      role: document.getElementById('s-role').value,
      enabled: document.getElementById('s-enabled').value === '1',
      pin: pin || existing?.pin,
    }, generated || (!existing ? pin : null))
    wrap.remove()
  })
}

window.addEventListener('hashchange', render)
if (!location.hash) location.hash = '#/login'
bindGlobalCtrlS()
render()
