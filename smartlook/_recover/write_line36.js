import {
  esc, money, orderDue, statusTone, customerOutstandingDue, customerAvailableCredit,
  getEffectiveRate, calcOrderTotals, permittedNextStages, getStages, PAYMENT_METHODS, ROLES,
} from './domain.js'
import { badge, kpi, pageHead, tableFoot, qtyCtrl } from './ui.js'

export function viewLogin(state, error = '') {
  return `<div class="login-page">
    <form class="login-card" id="login-form">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="mark" style="width:36px;height:36px;border-radius:9px;background:linear-gradient(135deg,#2ecc71,#1f9d57);display:grid;place-items:center;color:#fff;font-weight:800">L</div>
        <strong style="color:var(--g360-green)">${esc(state.business.name)}</strong>
      </div>
      <h1>Sign in</h1>
      <p class="lead">Use your login or mobile and six-digit PIN. Role is resolved from your account.</p>
      ${error ? `<div class="alert">${esc(error)}</div>` : ''}
      <div style="display:grid;gap:12px">
        <div class="field"><label>Login / Mobile <span class="req">*</span></label>
          <input name="identifier" value="manager" autocomplete="username" required /></div>
        <div class="field"><label>PIN <span class="req">*</span></label>
          <div style="position:relative">
            <input name="pin" type="password" inputmode="numeric" maxlength="6" value="222222" style="padding-right:40px" required />
            <button type="button" class="icon-btn" id="toggle-pin" style="position:absolute;right:4px;top:1px">👁</button>
          </div>
        </div>
        <button class="btn btn-primary btn-lg" type="submit">Sign in</button>
      </div>
      <div class="demo-hints">
        <strong style="color:var(--g360-ink)">Demo logins</strong>
        <div>admin / <code>111111</code></div>
        <div>manager / <code>222222</code></div>
        <div>driver / <code>333333</code></div>
        <div>+971501234567 / <code>444444</code> (customer)</div>
      </div>
    </form>
  </div>`
}

export function viewDashboard(state) {
  const role = state.session.role
  const cur = state.business.currency
  const m = (n) => money(n, cur)

  if (role === ROLES.DELIVERY) {
    const uid = state.session.id
    const pickups = state.orders.filter((o) => o.assignedDeliveryId === uid && o.laundryStatus === 'Pickup Requested').length
    const deliveries = state.orders.filter((o) => o.assignedDeliveryId === uid && ['Ready', 'Out for Delivery'].includes(o.laundryStatus)).length
    const stops = state.orders
      .filter((o) => o.assignedDeliveryId === uid && ['Pickup Requested', 'Ready', 'Out for Delivery'].includes(o.laundryStatus))
      .sort((a, b) => (a.addressSnapshot || '').localeCompare(b.addressSnapshot || ''))
    return `${pageHead('Delivery overview', 'Operations dashboard')}
      <div class="kpi-grid">
        ${kpi('Assigned pickups', pickups, '', pickups ? 'warn' : '')}
        ${kpi('Assigned deliveries', deliveries, '', deliveries ? 'warn' : '')}
        ${kpi('Open stops', stops.length)}
      </div>
      <div class="panel"><div class="panel-h"><h3>Today's stops by building</h3></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Type</th><th>Status</th><th></th></tr></thead>
        <tbody>${stops.map((o) => `<tr>
          <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${esc(o.addressSnapshot)}</td>
          <td>${o.laundryStatus === 'Pickup Requested' ? 'Pickup' : 'Delivery'}</td>
          <td>${badge(o.laundryStatus)}</td>
          <td>${o.laundryStatus === 'Pickup Requested'
            ? `<a class="btn btn-sm btn-primary" href="#/stops/collect/${o.id}">Collect</a>`
            : `<a class="btn btn-sm btn-primary" href="#/stops/handover/${o.id}">Deliver</a>`}</td>
        </tr>`).join('') || `<tr><td colspan="6"><div class="empty">No assigned stops</div></td></tr>`}</tbody>
      </table></div></div>`
  }

  const unassigned = state.orders.filter((o) => o.laundryStatus === 'Pickup Requested' && !o.assignedDeliveryId).length
  const ready = state.orders.filter((o) => o.laundryStatus === 'Ready').length
  const processing = state.orders.filter((o) => !['Delivered', 'Pickup Requested', 'Ready'].includes(o.laundryStatus)).length
  const outstanding = state.orders.reduce((s, o) => s + orderDue(o), 0)
  const stageCounts = {}
  state.orders.forEach((o) => { stageCounts[o.laundryStatus] = (stageCounts[o.laundryStatus] || 0) + 1 })
  const chart = Object.entries(stageCounts).slice(0, 6)
  const maxC = Math.max(1, ...chart.map(([, v]) => v))
  const outstandingCustomers = state.customers
    .map((c) => ({ ...c, due: customerOutstandingDue(state.orders, c.id) }))
    .filter((c) => c.due > 0).sort((a, b) => b.due - a.due).slice(0, 5)
  const recent = [...state.orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 8)
  const actions = (role === ROLES.MANAGER || role === ROLES.ADMIN)
    ? `<a class="btn btn-primary" href="#/orders/new-counter">Counter Order</a>
       <a class="btn btn-secondary" href="#/orders/pickup-request">Pickup Request</a>
       <a class="btn btn-secondary" href="#/customers/new">Add Customer</a>`
    : ''

  return `${pageHead('Laundry overview', 'Operations dashboard', actions)}
    <div class="kpi-grid">
      ${kpi('Unassigned pickups', unassigned, 'Awaiting driver', unassigned ? 'warn' : '')}
      ${kpi('In processing', processing)}
      ${kpi('Ready orders', ready, '', ready ? 'warn' : '')}
      ${kpi('Outstanding dues', m(outstanding), '', outstanding ? 'danger' : 'ok')}
      ${kpi('Customers', state.customers.length)}
      ${kpi('Open orders', state.orders.filter((o) => o.laundryStatus !== 'Delivered').length)}
    </div>
    <div class="grid-2">
      <div class="panel"><div class="panel-h"><h3>Stage breakdown</h3></div><div class="panel-b">
        <div class="chart-bars">${chart.map(([name, val]) => `
          <div class="bar-col"><div class="fill" style="height:${(val / maxC) * 100}%"></div><label>${esc(name.split(' ')[0])}</label></div>`).join('')}
        </div>
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Outstanding customers</h3><a class="btn btn-sm btn-ghost" href="#/customers">View all</a></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Customer</th><th>Building</th><th>Due</th></tr></thead>
          <tbody>${outstandingCustomers.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.building)}</td><td>${m(c.due)}</td></tr>`).join('') || `<tr><td colspan="3"><div class="empty">None</div></td></tr>`}</tbody>
        </table></div>
      </div>
    </div>
    <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Recent orders</h3><a class="btn btn-sm btn-ghost" href="#/orders">Open list</a></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Channel</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
        <tbody>${recent.map((o) => `<tr style="cursor:pointer" data-nav="#/orders/${o.id}">
          <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${esc(o.channel)}</td>
          <td>${badge(o.laundryStatus)}</td><td>${badge(o.paymentStatus)}</td><td>${m(o.total)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`
}

export function viewCustomerHome(state) {
  const cid = state.session.customerId
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const mine = state.orders.filter((o) => o.customerId === cid)
  const active = mine.filter((o) => o.laundryStatus !== 'Delivered')
  const due = mine.reduce((s, o) => s + orderDue(o), 0)
  const credit = customerAvailableCredit(state.creditLedger, cid)
  const latest = [...mine].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0]
  return `${pageHead('Customer portal', `Hello, ${esc(state.session.name.split(' ')[0])}`,
    `<a class="btn btn-primary" href="#/orders/pickup-request">Request Pickup</a>`)}
    <div class="kpi-grid">
      ${kpi('Active orders', active.length, '', active.length ? 'warn' : '')}
      ${kpi('Total orders', mine.length)}
      ${kpi('Amount due', m(due), '', due ? 'danger' : 'ok')}
      ${kpi('Available credit', m(credit), '', 'ok')}
    </div>
    ${latest ? `<div class="panel" style="margin-bottom:14px"><div class="panel-h"><h3>Latest order</h3></div>
      <div class="panel-b" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div><div style="font-weight:700">${esc(latest.orderNumber)}</div>
        <div style="color:var(--g360-muted);font-size:13px">${new Date(latest.createdAt).toLocaleString()}</div></div>
        <div style="display:flex;gap:8px;align-items:center">
          ${badge(latest.laundryStatus)} ${badge(latest.paymentStatus)}
          <a class="btn btn-sm btn-secondary" href="#/orders/${latest.id}">View</a>
        </div>
      </div></div>` : ''}
    <div class="panel"><div class="panel-h"><h3>My active orders</h3></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Order</th><th>Status</th><th>Payment</th><th>Due</th><th></th></tr></thead>
        <tbody>${active.map((o) => `<tr>
          <td>${esc(o.orderNumber)}</td><td>${badge(o.laundryStatus)}</td><td>${badge(o.paymentStatus)}</td>
          <td>${m(orderDue(o))}</td><td><a class="btn btn-sm btn-secondary" href="#/orders/${o.id}">Open</a></td>
        </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No active orders</div></td></tr>`}</tbody>
      </table></div>
    </div>`
}

export function viewOrders(state, filters = {}) {
  const isCustomer = state.session.role === ROLES.CUSTOMER
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  let list = state.orders
  if (isCustomer) list = list.filter((o) => o.customerId === state.session.customerId)
  if (filters.q) {
    const s = filters.q.toLowerCase()
    list = list.filter((o) => o.orderNumber.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s))
  }
  if (filters.channel) list = list.filter((o) => o.channel === filters.channel)
  if (filters.stage) list = list.filter((o) => o.laundryStatus === filters.stage)
  if (filters.pay) list = list.filter((o) => o.paymentStatus === filters.pay)
  list = [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const stages = [...new Set(state.orders.map((o) => o.laundryStatus))]
  const actions = !isCustomer
    ? `<a class="btn btn-primary" href="#/orders/new-counter">Counter Order</a>
       <a class="btn btn-secondary" href="#/orders/pickup-request">Pickup Request</a>`
    : ''
  return `${pageHead('Orders', isCustomer ? 'My Orders' : 'Orders', actions)}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead>
        <tr><th>Order</th><th>Customer</th><th>Created</th><th>Channel</th><th>Laundry</th><th>Payment</th><th>Total</th><th>Due</th><th>Driver</th><th></th></tr>
        <tr class="filter-row">
          <th colspan="2"><input id="f-q" placeholder="Search order / customer…" value="${esc(filters.q || '')}" /></th>
          <th></th>
          <th><select id="f-channel"><option value="">All</option>
            <option value="counter" ${filters.channel === 'counter' ? 'selected' : ''}>Counter</option>
            <option value="pickup" ${filters.channel === 'pickup' ? 'selected' : ''}>Pickup</option></select></th>
          <th><select id="f-stage"><option value="">All</option>${stages.map((s) => `<option ${filters.stage === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></th>
          <th><select id="f-pay"><option value="">All</option>
            ${['Unpaid', 'Partially Paid', 'Paid'].map((p) => `<option ${filters.pay === p ? 'selected' : ''}>${p}</option>`).join('')}</select></th>
          <th colspan="4"></th>
        </tr>
      </thead>
      <tbody>${list.map((o) => {
        const driver = state.staff.find((s) => s.id === o.assignedDeliveryId)
        return `<tr>
          <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td>
          <td>${esc(o.channel)}</td><td>${badge(o.laundryStatus)}</td><td>${badge(o.paymentStatus)}</td>
          <td>${m(o.total)}</td><td>${m(orderDue(o))}</td><td>${esc(driver?.name || '—')}</td>
          <td><a class="btn btn-sm btn-secondary" href="#/orders/${o.id}">Open</a></td>
        </tr>`
      }).join('') || `<tr><td colspan="10"><div class="empty">No matching orders</div></td></tr>`}</tbody>
    </table></div>${tableFoot(list.length, list.length)}</div>`
}

export function viewOrderDetail(state, id) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  if (state.session.role === ROLES.CUSTOMER && order.customerId !== state.session.customerId) {
    return `<div class="alert">You cannot access another customer's order.</div>`
  }
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const due = orderDue(order)
  const credit = customerAvailableCredit(state.creditLedger, order.customerId)
  const next = permittedNextStages(order, state.settings.workflowMode)
  const canOps = state.session.role === ROLES.ADMIN || state.session.role === ROLES.MANAGER
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const customer = state.customers.find((c) => c.id === order.customerId)
  const waText = encodeURIComponent(`Hello ${order.customerName}, order ${order.orderNumber} is ${order.laundryStatus}. Total ${m(order.total)}, due ${m(due)}. — ${state.business.name}`)
  const waLink = customer?.mobile ? `https://wa.me/${customer.mobile.replace(/\D/g, '')}?text=${waText}` : null

  return `${pageHead('Order detail', esc(order.orderNumber), `
      <a class="btn btn-secondary" href="#/print/${order.id}?type=receipt">Receipt</a>
      <a class="btn btn-secondary" href="#/print/${order.id}?type=tags">Tags</a>
      ${waLink ? `<a class="btn btn-secondary" href="${waLink}" target="_blank" rel="noreferrer">WhatsApp</a>`
        : `<button class="btn btn-secondary" data-copy-wa="${waText}">Copy WhatsApp</button>`}
    `)}
    <div class="grid-2">
      <div class="panel"><div class="panel-h"><h3>Summary</h3></div><div class="panel-b" style="display:grid;gap:8px">
        <div><strong>${esc(order.customerName)}</strong> · ${esc(order.customerCode)}</div>
        <div style="color:var(--g360-muted)">${esc(order.addressSnapshot)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${badge(order.channel, 'info')} ${badge(order.laundryStatus)} ${badge(order.paymentStatus)}</div>
        <div>Driver: ${esc(driver?.name || '—')}</div>
        ${order.preferredTime ? `<div>Preferred: ${esc(order.preferredTime)}</div>` : ''}
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Totals</h3></div><div class="panel-b">
        <div class="totals-box" style="width:100%">
          <div class="line"><span>Subtotal</span><span>${m(order.subtotal)}</span></div>
          <div class="line"><span>Discount</span><span>-${m(order.discountAmount)}</span></div>
          <div class="line total"><span>Total</span><span>${m(order.total)}</span></div>
          <div class="line"><span>Paid</span><span>${m((order.payments || []).reduce((s, p) => s + p.amount, 0))}</span></div>
          <div class="line"><span>Credit applied</span><span>${m(order.creditApplied)}</span></div>
          <div class="line total"><span>Due</span><span>${m(due)}</span></div>
        </div>
        ${canOps ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" data-action="pay" data-id="${order.id}" data-due="${due}">Record payment</button>
          ${credit > 0 && due > 0 ? `<button class="btn btn-secondary btn-sm" data-action="apply-credit" data-id="${order.id}" data-amt="${Math.min(credit, due)}">Apply credit (${m(Math.min(credit, due))})</button>` : ''}
          ${order.channel === 'counter' && order.laundryStatus === 'Ready' ? `<button class="btn btn-secondary btn-sm" data-action="stage" data-id="${order.id}" data-stage="Delivered">Hand to customer</button>` : ''}
        </div>` : ''}
      </div></div>
    </div>
    <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Line items</h3></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Garment</th><th>Service</th><th>Qty</th><th>Unit</th><th>Line</th></tr></thead>
        <tbody>${(order.items || []).map((it) => `<tr>
          <td>${esc(it.garmentName)}</td><td>${esc(it.serviceName)}</td><td>${it.quantity}</td>
          <td>${m(it.unitRate)}</td><td>${m(it.lineTotal)}</td>
        </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No garments captured yet</div></td></tr>`}</tbody>
      </table></div>
    </div>
    ${canOps && next.length ? `<div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Progress stage</h3></div>
      <div class="panel-b"><div class="flow-chips">${next.map((s, i) =>
        `<button type="button" class="flow-chip next ${i === 0 ? 'current' : ''}" data-action="stage" data-id="${order.id}" data-stage="${esc(s)}">→ ${esc(s)}</button>`
      ).join('')}</div>
      <p style="margin:10px 0 0;font-size:12px;color:var(--g360-muted)">Mode: ${esc(state.settings.workflowMode)}. Skipped milestones are not logged as completed.</p>
      </div></div>` : ''}
    <div class="grid-2" style="margin-top:14px">
      <div class="panel"><div class="panel-h"><h3>Timeline</h3></div><div class="panel-b">
        <ul class="timeline">${[...(order.events || [])].reverse().map((e) => `<li>
          <div class="what">${esc(e.from ? `${e.from} → ${e.to}` : e.to)}</div>
          <div class="who">${esc(e.actorName)}${e.note ? ` · ${esc(e.note)}` : ''}</div>
          <div class="when">${new Date(e.at).toLocaleString()}</div>
        </li>`).join('')}</ul>
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Payments</h3></div><div class="panel-b">
        ${(order.payments || []).length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>When</th><th>Method</th><th>Context</th><th>Amount</th></tr></thead>
          <tbody>${order.payments.map((p) => `<tr>
            <td>${new Date(p.at).toLocaleString()}</td><td>${esc(p.method)}</td><td>${esc(p.context)}</td><td>${m(p.amount)}</td>
          </tr>`).join('')}</tbody></table></div>` : `<div class="empty">No payments yet</div>`}
      </div></div>
    </div>`
}

export function viewCounterOrder(state, qty = {}) {
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = new Date().toISOString().slice(0, 10)
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const lines = []
  garments.forEach((g) => {
    services.forEach((s) => {
      const k = `${g.id}|${s.id}`
      const q = qty[k] || 0
      if (q > 0) {
        const rate = getEffectiveRate(state.rates, g.id, s.id, asOf)
        lines.push({ garmentId: g.id, serviceId: s.id, quantity: q, lineTotal: (rate?.amount || 0) * q })
      }
    })
  })
  const totals = calcOrderTotals({ lines, discount: null })

  return `${pageHead('New', 'Counter Order')}
    <div class="panel"><div class="panel-b">
      <div class="form-grid">
        <div class="field span-2"><label>Customer <span class="req">*</span></label>
          <select id="co-customer"><option value="">Select customer…</option>
            ${state.customers.map((c) => `<option value="${c.id}">${esc(c.code)} — ${esc(c.name)}</option>`).join('')}
          </select></div>
        <div class="field"><label>Discount</label>
          <select id="co-discount"><option value="">None</option>
            ${state.discounts.filter((d) => d.active).map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
          </select></div>
      </div>
      <div class="section-bar">Service-first garment matrix</div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Garment</th>${services.map((s) => `<th>${esc(s.name)}</th>`).join('')}</tr></thead>
        <tbody>${garments.map((g) => `<tr>
          <td><strong>${esc(g.name)}</strong></td>
          ${services.map((s) => {
            const rate = getEffectiveRate(state.rates, g.id, s.id, asOf)
            const k = `${g.id}|${s.id}`
            return `<td><div style="font-size:11px;color:var(--g360-faint)">${rate ? m(rate.amount) : '—'}</div>${qtyCtrl(k, qty[k] || 0)}</td>`
          }).join('')}
        </tr>`).join('')}</tbody>
      </table></div>
      <div class="section-bar">Optional payment</div>
      <div class="form-grid">
        <div class="field"><label>Amount now</label><input id="co-pay" type="number" min="0" step="0.01" /></div>
        <div class="field"><label>Method</label><select id="co-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
        <div class="totals-box">
          <div class="line"><span>Subtotal</span><span id="co-sub">${m(totals.subtotal)}</span></div>
          <div class="line total"><span>Total</span><span id="co-total">${m(totals.total)}</span></div>
          <div class="line"><span>Pieces</span><span id="co-pieces">${totals.pieceCount}</span></div>
        </div>
      </div>
    </div></div>
    <button class="btn-fab" id="co-submit"><span>Create order<small>Starts at Received</small></span></button>`
}

export function viewPickupRequest(state) {
  const isCustomer = state.session.role === ROLES.CUSTOMER
  const drivers = state.staff.filter((s) => s.role === 'delivery' && s.enabled)
  return `${pageHead('New', 'Pickup Request')}
    <div class="panel"><div class="panel-b">
      <div class="form-grid">
        ${!isCustomer ? `<div class="field span-2"><label>Customer <span class="req">*</span></label>
          <select id="pr-customer"><option value="">Select…</option>
            ${state.customers.map((c) => `<option value="${c.id}" data-addr="${esc(`${c.building}, Door ${c.door}, ${c.area}`)}">${esc(c.code)} — ${esc(c.name)}</option>`).join('')}
          </select></div>` : `<input type="hidden" id="pr-customer" value="${state.session.customerId}" />`}
        <div class="field"><label>Preferred time</label><input id="pr-time" value="17:00–19:00" /></div>
        <div class="field span-2"><label>Building / Door</label><input id="pr-addr" readonly value="${isCustomer ? esc((() => { const c = state.customers.find((x) => x.id === state.session.customerId); return c ? `${c.building}, Door ${c.door}, ${c.area}` : '' })()) : ''}" placeholder="Select customer" /></div>
        <div class="field"><label>Landmark</label><input id="pr-landmark" /></div>
        <div class="field span-2"><label>Instructions</label><textarea id="pr-notes"></textarea></div>
        ${!isCustomer ? `<div class="field"><label>Assign delivery (optional)</label>
          <select id="pr-driver"><option value="">Unassigned</option>
            ${drivers.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
          </select></div>` : ''}
      </div>
    </div></div>
    <button class="btn-fab" id="pr-submit"><span>Save request<small>Status: Pickup Requested</small></span></button>`
}

export function viewCustomers(state, ui = {}) {
  const isAdmin = state.session.role === ROLES.ADMIN
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  let list = state.customers
  if (ui.q) {
    const s = ui.q.toLowerCase()
    list = list.filter((c) => c.name.toLowerCase().includes(s) || c.mobile.includes(s) || c.code.toLowerCase().includes(s))
  }
  if (ui.building) list = list.filter((c) => c.building === ui.building)
  const buildings = [...new Set(state.customers.map((c) => c.building))]
  return `${pageHead('Masters', 'Customers', `<button class="btn btn-primary" data-action="customer-new">Add Customer</button>`)}
    <div class="panel">
      <div class="panel-h">
        <input class="input" id="cu-q" style="max-width:240px" placeholder="Search name / mobile / code" value="${esc(ui.q || '')}" />
        <select class="select" id="cu-building" style="width:160px"><option value="">All buildings</option>
          ${buildings.map((b) => `<option ${ui.building === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Code</th><th>Name</th><th>Mobile</th><th>Building</th><th>Door</th><th>Access</th><th>Due</th><th>Credit</th><th></th></tr></thead>
        <tbody>${list.map((c) => `<tr>
          <td>${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc(c.mobile)}</td><td>${esc(c.building)}</td><td>${esc(c.door)}</td>
          <td>${badge(c.accessEnabled ? 'Enabled' : 'Disabled', c.accessEnabled ? 'ok' : 'danger')}</td>
          <td>${m(customerOutstandingDue(state.orders, c.id))}</td>
          <td>${m(customerAvailableCredit(state.creditLedger, c.id))}</td>
          <td class="row-actions">
            <button class="btn btn-sm btn-secondary" data-action="customer-edit" data-id="${c.id}">Edit</button>
            ${isAdmin ? `<button class="btn btn-sm btn-ghost" data-action="customer-pin" data-id="${c.id}">Reset PIN</button>` : ''}
          </td>
        </tr>`).join('')}</tbody>
      </table></div>${tableFoot(list.length, state.customers.length)}
    </div>`
}

export function viewStaff(state) {
  return `${pageHead('Admin', 'Staff', `<button class="btn btn-primary" data-action="staff-new">Add staff</button>`)}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Login</th><th>Mobile</th><th>Role</th><th>Status</th><th></th></tr></thead>
      <tbody>${state.staff.map((s) => `<tr>
        <td>${esc(s.name)}</td><td>${esc(s.login)}</td><td>${esc(s.mobile)}</td>
        <td>${badge(s.role, 'info')}</td>
        <td>${badge(s.enabled ? 'Enabled' : 'Disabled', s.enabled ? 'ok' : 'danger')}</td>
        <td><button class="btn btn-sm btn-secondary" data-action="staff-edit" data-id="${s.id}">Edit</button></td>
      </tr>`).join('')}</tbody>
    </table></div>${tableFoot(state.staff.length, state.staff.length)}</div>`
}

export function viewProcessing(state, filter = '') {
  const stages = getStages(state.settings.workflowMode).filter((s) => !['Pickup Requested', 'Delivered'].includes(s))
  let orders = state.orders.filter((o) => o.laundryStatus !== 'Delivered' && o.laundryStatus !== 'Pickup Requested')
  if (filter) orders = orders.filter((o) => o.laundryStatus === filter)
  const grouped = {}
  stages.forEach((s) => { grouped[s] = [] })
  orders.forEach((o) => { if (!grouped[o.laundryStatus]) grouped[o.laundryStatus] = []; grouped[o.laundryStatus].push(o) })

  return `${pageHead('Operations', 'Processing board', `
      <div class="seg">
        <button type="button" class="${!filter ? 'active' : ''}" data-proc-filter="">All</button>
        ${stages.map((s) => `<button type="button" class="${filter === s ? 'active' : ''}" data-proc-filter="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>`)}
    <div class="board-grid">${Object.entries(grouped).map(([stage, list]) => `
      <div class="panel"><div class="panel-h"><h3>${esc(stage)} (${list.length})</h3></div>
        <div class="panel-b" style="display:grid;gap:8px">
          ${list.map((o) => `<button type="button" class="board-card" data-action="proc-open" data-id="${o.id}">
            <div style="font-weight:700">${esc(o.orderNumber)}</div>
            <div style="font-size:12px;color:var(--g360-muted)">${esc(o.customerName)}</div>
            <div style="margin-top:6px">${badge(o.channel, 'info')}</div>
          </button>`).join('') || `<div class="empty">None</div>`}
        </div>
      </div>`).join('')}
    </div>`
}

export function viewAssignments(state, tab = 'pickup', selected = []) {
  const drivers = state.staff.filter((s) => s.role === 'delivery' && s.enabled)
  const pickups = state.orders.filter((o) => o.laundryStatus === 'Pickup Requested')
    .sort((a, b) => (a.addressSnapshot || '').localeCompare(b.addressSnapshot || ''))
  const ready = state.orders.filter((o) => o.channel === 'pickup' && ['Ready', 'Out for Delivery'].includes(o.laundryStatus))

  return `${pageHead('Operations', 'Stops / Assignments')}
    <div class="tabs">
      <button type="button" class="tab ${tab === 'pickup' ? 'active' : ''}" data-asg-tab="pickup">Pickup assignment</button>
      <button type="button" class="tab ${tab === 'delivery' ? 'active' : ''}" data-asg-tab="delivery">Delivery assignment</button>
    </div>
    ${tab === 'pickup' ? `<div class="panel">
      <div class="panel-h">
        <button class="btn btn-sm btn-secondary" data-action="select-all-pickups">Select all visible</button>
        <select class="select" id="asg-driver" style="width:180px">${drivers.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>
        <button class="btn btn-primary btn-sm" data-action="assign-pickups">Assign selected (${selected.length})</button>
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th></th><th>Order</th><th>Customer</th><th>Address</th><th>Time</th><th>Assigned</th></tr></thead>
        <tbody>${pickups.map((o) => {
          const d = state.staff.find((s) => s.id === o.assignedDeliveryId)
          return `<tr>
            <td><input type="checkbox" data-pickup-id="${o.id}" ${selected.includes(o.id) ? 'checked' : ''} /></td>
            <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${esc(o.addressSnapshot)}</td>
            <td>${esc(o.preferredTime || '—')}</td>
            <td>${d ? esc(d.name) : badge('Unassigned', 'warn')}</td>
          </tr>`
        }).join('') || `<tr><td colspan="6"><div class="empty">No pickup requests</div></td></tr>`}</tbody>
      </table></div>
    </div>` : `<div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Assigned</th><th>Assign</th></tr></thead>
      <tbody>${ready.map((o) => `<tr>
        <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${badge(o.laundryStatus)}</td>
        <td>${esc(state.staff.find((s) => s.id === o.assignedDeliveryId)?.name || '—')}</td>
        <td><select class="select" style="width:160px" data-action="assign-delivery" data-id="${o.id}">
          <option value="">Select driver</option>
          ${drivers.map((d) => `<option value="${d.id}" ${o.assignedDeliveryId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
        </select></td>
      </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No ready pickup orders</div></td></tr>`}</tbody>
    </table></div></div>`}`
}

export function viewStops(state, mode) {
  const uid = state.session.id
  let list = state.orders.filter((o) => o.assignedDeliveryId === uid)
  list = mode === 'pickup'
    ? list.filter((o) => o.laundryStatus === 'Pickup Requested')
    : list.filter((o) => ['Ready', 'Out for Delivery'].includes(o.laundryStatus))
  list = [...list].sort((a, b) => (a.addressSnapshot || '').localeCompare(b.addressSnapshot || ''))
  return `${pageHead('Delivery stops', mode === 'pickup' ? 'Pickup stops' : 'Delivery stops')}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Time</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map((o) => `<tr>
        <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${esc(o.addressSnapshot)}</td>
        <td>${esc(o.preferredTime || '—')}</td><td>${badge(o.laundryStatus)}</td>
        <td>${mode === 'pickup'
          ? `<a class="btn btn-sm btn-primary" href="#/stops/collect/${o.id}">Collect</a>`
          : `<a class="btn btn-sm btn-primary" href="#/stops/handover/${o.id}">Deliver</a>`}</td>
      </tr>`).join('') || `<tr><td colspan="6"><div class="empty">No assigned stops</div></td></tr>`}</tbody>
    </table></div>${tableFoot(list.length, list.length)}</div>`
}

export function viewCollect(state, id, qty = {}) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty">Stop not found</div>`
  if (order.assignedDeliveryId !== state.session.id) return `<div class="alert">Not assigned to you</div>`
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = new Date().toISOString().slice(0, 10)
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const lines = []
  garments.forEach((g) => services.forEach((s) => {
    const k = `${g.id}|${s.id}`
    const q = qty[k] || 0
    if (q > 0) {
      const rate = getEffectiveRate(state.rates, g.id, s.id, asOf)
      lines.push({ quantity: q, lineTotal: (rate?.amount || 0) * q })
    }
  }))
  const totals = calcOrderTotals({ lines, discount: null })
  return `${pageHead('Doorstep collection', esc(order.customerName))}
    <div class="alert info">${esc(order.orderNumber)} · ${esc(order.addressSnapshot)} · Rates are read-only</div>
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Garment</th>${services.map((s) => `<th>${esc(s.name)}</th>`).join('')}</tr></thead>
      <tbody>${garments.map((g) => `<tr><td>${esc(g.name)}</td>${services.map((s) => {
        const rate = getEffectiveRate(state.rates, g.id, s.id, asOf)
        const k = `${g.id}|${s.id}`
        return `<td><div style="font-size:11px;color:var(--g360-faint)">${rate ? m(rate.amount) : '—'}</div>${qtyCtrl(k, qty[k] || 0)}</td>`
      }).join('')}</tr>`).join('')}</tbody>
    </table></div>
    <div class="panel-b"><div class="form-grid">
      <div class="field"><label>Doorstep payment</label><input id="col-pay" type="number" min="0" step="0.01" /></div>
      <div class="field"><label>Method</label><select id="col-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
      <div class="totals-box"><div class="line"><span>Preview total</span><span>${m(totals.total)}</span></div>
        <div class="line"><span>Pieces</span><span>${totals.pieceCount}</span></div></div>
    </div></div></div>
    <button class="btn-fab" id="col-submit" data-id="${order.id}"><span>Save + Collect<small>Creates piece tags</small></span></button>`
}

export function viewHandover(state, id) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty">Order not found</div>`
  const due = orderDue(order)
  const m = (n) => money(n, state.business.currency)
  return `${pageHead('Handover', `Deliver ${esc(order.orderNumber)}`)}
    <div class="panel"><div class="panel-b" style="display:grid;gap:12px">
      <div><strong>${esc(order.customerName)}</strong><div style="color:var(--g360-muted)">${esc(order.addressSnapshot)}</div></div>
      <div style="display:flex;gap:8px">${badge(order.laundryStatus)} ${badge(order.paymentStatus)}</div>
      <div class="totals-box" style="max-width:280px"><div class="line total"><span>Amount due</span><span>${m(due)}</span></div></div>
      <div class="form-grid" style="grid-template-columns:1fr 1fr">
        <div class="field"><label>Collected now (0 allowed)</label><input id="ho-pay" type="number" min="0" step="0.01" placeholder="0" /></div>
        <div class="field"><label>Method</label><select id="ho-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
      </div>
      <div class="alert warn">Confirming marks laundry Delivered even if a balance remains due.</div>
      <button class="btn btn-primary btn-lg" id="ho-submit" data-id="${order.id}">Confirm Handover</button>
    </div></div>`
}

export function viewReports(state, ui = {}) {
  const role = state.session.role
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const preset = ui.preset || 'This Month'
  const grouping = ui.grouping || 'Day'
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  let scoped = state.orders
  if (role === ROLES.DELIVERY) scoped = scoped.filter((o) => o.assignedDeliveryId === state.session.id)
  if (role === ROLES.CUSTOMER) scoped = scoped.filter((o) => o.customerId === state.session.customerId)
  const period = scoped.filter((o) => new Date(o.createdAt) >= start)
  const currentDue = scoped.reduce((s, o) => s + orderDue(o), 0)
  const buckets = {}
  period.forEach((o) => {
    const k = o.createdAt.slice(0, 10)
    if (!buckets[k]) buckets[k] = { sales: 0, orders: 0 }
    buckets[k].sales += o.total
    buckets[k].orders += 1
  })
  const entries = Object.entries(buckets).sort((a, b) => a[0].localeCompare(b[0]))
  const maxSales = Math.max(1, ...entries.map(([, v]) => v.sales))

  return `${pageHead('Reports', role === ROLES.DELIVERY ? 'My activity' : role === ROLES.CUSTOMER ? 'My orders & balance' : 'Business reports',
    `<button class="btn btn-secondary" data-action="export" data-fmt="Excel">Export Excel</button>
     <button class="btn btn-secondary" data-action="export" data-fmt="PDF">Export PDF</button>`)}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b" style="display:flex;gap:10px;flex-wrap:wrap">
      <select class="select" id="rpt-preset" style="width:160px">${['Today','Yesterday','This Week','Last Week','This Month','Last Month','This Year','Last Year','Custom'].map((p) => `<option ${preset===p?'selected':''}>${p}</option>`).join('')}</select>
      <select class="select" id="rpt-group" style="width:120px">${['Day','Week','Month','Year'].map((g) => `<option ${grouping===g?'selected':''}>${g}</option>`).join('')}</select>
    </div></div>
    <div class="kpi-grid">
      ${kpi('Period sales', m(period.reduce((s, o) => s + o.total, 0)), 'Activity in range')}
      ${kpi('Period orders', period.length, 'Created in range')}
      ${kpi('Current due', m(currentDue), 'Not affected by date filter', 'danger')}
    </div>
    <div class="grid-2">
      <div class="panel"><div class="panel-h"><h3>Sales by ${esc(grouping.toLowerCase())}</h3></div><div class="panel-b">
        <div class="chart-bars">${entries.map(([k, v]) => `
          <div class="bar-col"><div class="fill" style="height:${(v.sales / maxSales) * 100}%"></div><label>${esc(k.slice(5))}</label></div>`).join('') || `<div class="empty">No period activity</div>`}
        </div>
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Period table</h3></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Bucket</th><th>Orders</th><th>Sales</th></tr></thead>
          <tbody>${entries.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.orders}</td><td>${m(v.sales)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`
}

export function viewNotifications(state) {
  const session = state.session
  const list = state.notifications
    .filter((n) => {
      if (session.role === ROLES.CUSTOMER || session.role === ROLES.DELIVERY) return n.recipientId === session.id
      return n.recipientId === session.id || n.recipientId === 'u-manager' || n.recipientId === 'u-admin'
    })
    .sort((a, b) => (a.at < b.at ? 1 : -1))
  return `${pageHead('Inbox', 'Notifications')}
    <div class="panel"><div class="panel-b" style="display:grid;gap:8px">
      ${list.map((n) => `<button type="button" data-action="notif" data-id="${n.id}" data-order="${n.relatedOrderId || ''}"
        style="text-align:left;padding:12px;border-radius:8px;border:1px solid var(--g360-stroke);background:${n.read ? 'var(--g360-panel)' : 'var(--g360-green-soft)'}">
        <div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(n.title)}</strong>${badge(n.category, n.read ? 'muted' : 'ok')}</div>
        <div style="font-size:13px;color:var(--g360-muted);margin-top:4px">${esc(n.body)}</div>
        <div style="font-size:11px;color:var(--g360-faint);margin-top:4px">${new Date(n.at).toLocaleString()}</div>
      </button>`).join('') || `<div class="empty">No notifications</div>`}
    </div></div>`
}

export function viewAccount(state) {
  const isCustomer = state.session.role === ROLES.CUSTOMER
  const m = (n) => money(n, state.business.currency)
  const credit = isCustomer ? customerAvailableCredit(state.creditLedger, state.session.customerId) : 0
  const due = isCustomer ? customerOutstandingDue(state.orders, state.session.customerId) : 0
  const ledger = isCustomer
    ? state.creditLedger.filter((e) => e.customerId === state.session.customerId).sort((a, b) => (a.at < b.at ? 1 : -1))
    : []
  return `${pageHead('Account', 'Profile & theme')}
    <div class="grid-2">
      <div class="panel"><div class="panel-h"><h3>Profile</h3></div><div class="panel-b" style="display:grid;gap:8px">
        <div><strong>${esc(state.session.name)}</strong></div>
        <div style="color:var(--g360-muted)">Role: ${esc(state.session.role)}</div>
        ${state.session.login ? `<div>Login: ${esc(state.session.login)}</div>` : ''}
        <button class="btn btn-secondary" style="width:fit-content;margin-top:8px" data-action="logout">Logout</button>
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Theme</h3></div><div class="panel-b">
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="field"><label>Appearance</label>
            <select id="th-theme">
              <option value="graphite" ${state.theme==='graphite'?'selected':''}>Graphite</option>
              <option value="light" ${state.theme==='light'?'selected':''}>Light</option>
              <option value="system" ${state.theme==='system'?'selected':''}>System</option>
            </select></div>
          <div class="field"><label>Accent colour</label>
            <input type="color" id="th-accent" value="${esc(state.accent || '#1f9d57')}" style="height:38px;padding:4px" /></div>
        </div>
        <button class="btn btn-primary" style="margin-top:12px" data-action="save-theme">Save theme</button>
        <p style="font-size:12px;color:var(--g360-muted)">Preference is per browser and does not change business data.</p>
      </div></div>
    </div>
    ${isCustomer ? `<div class="kpi-grid" style="margin-top:14px">${kpi('Amount due', m(due), '', due ? 'danger' : 'ok')}${kpi('Available credit', m(credit), '', 'ok')}</div>
      <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Credit ledger</h3></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Date</th><th>Direction</th><th>Amount</th><th>Reference</th><th>Balance</th></tr></thead>
          <tbody>${ledger.map((e) => `<tr>
            <td>${new Date(e.at).toLocaleString()}</td><td>${esc(e.direction)}</td><td>${m(e.amount)}</td>
            <td>${esc(e.reference)}</td><td>${m(e.balanceAfter)}</td>
          </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No ledger entries</div></td></tr>`}</tbody>
        </table></div></div>` : ''}
    ${(state.session.role === ROLES.ADMIN || state.session.role === ROLES.MANAGER) ? `
      <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Customer-level payment (oldest dues first)</h3></div>
        <div class="panel-b"><div class="form-grid">
          <div class="field"><label>Customer</label><select id="cp-customer">${state.customers.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
          <div class="field"><label>Amount</label><input id="cp-amt" type="number" /></div>
          <div class="field"><label>Method</label><select id="cp-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
          <div style="display:flex;align-items:end"><button class="btn btn-primary" data-action="customer-pay">Apply payment</button></div>
        </div></div></div>` : ''}`
}

export function viewSetupBusiness(state) {
  const b = state.business
  return `${pageHead('Setup', 'Business settings')}
    <div class="panel"><div class="panel-b"><div class="form-grid">
      <div class="field span-2"><label>Organization name</label><input id="biz-name" value="${esc(b.name)}" /></div>
      <div class="field"><label>Phone</label><input id="biz-phone" value="${esc(b.phone)}" /></div>
      <div class="field span-3"><label>Billing address</label><textarea id="biz-address">${esc(b.address)}</textarea></div>
      <div class="field"><label>Currency</label><input id="biz-currency" value="${esc(b.currency)}" /></div>
      <div class="field span-2"><label>Receipt identity</label><input id="biz-receipt" value="${esc(b.receiptIdentity)}" /></div>
    </div>
    <button class="btn btn-primary" style="margin-top:16px" data-action="save-business">Save</button>
    </div></div>`
}

export function viewSetupCatalog(state, tab = 'garments') {
  const list = tab === 'garments' ? state.garments : state.services
  return `${pageHead('Setup', 'Catalogue', `<button class="btn btn-primary" data-action="catalog-add">Add ${tab === 'garments' ? 'garment' : 'service'}</button>`)}
    <div class="tabs">
      <button type="button" class="tab ${tab==='garments'?'active':''}" data-cat-tab="garments">Garments</button>
      <button type="button" class="tab ${tab==='services'?'active':''}" data-cat-tab="services">Services</button>
    </div>
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map((item) => `<tr>
        <td>${esc(item.name)}</td>
        <td>${badge(item.active ? 'Active' : 'Inactive', item.active ? 'ok' : 'muted')}</td>
        <td class="row-actions">
          <button class="btn btn-sm btn-ghost" data-action="catalog-toggle" data-tab="${tab}" data-id="${item.id}">${item.active ? 'Deactivate' : 'Activate'}</button>
        </td>
      </tr>`).join('')}</tbody>
    </table></div></div>`
}

export function viewSetupRates(state) {
  return `${pageHead('Setup', 'Rates')}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Garment</th><th>Service</th><th>Amount</th><th>Currency</th><th>Effective</th><th></th></tr></thead>
      <tbody>${state.rates.map((r) => {
        const g = state.garments.find((x) => x.id === r.garmentId)?.name
        const s = state.services.find((x) => x.id === r.serviceId)?.name
        return `<tr>
          <td>${esc(g)}</td><td>${esc(s)}</td>
          <td><input class="input" style="width:100px;height:32px" data-rate-amt="${r.id}" value="${r.amount}" /></td>
          <td>${esc(r.currency)}</td><td>${esc(r.effectiveDate)}</td>
          <td><button class="btn btn-sm btn-primary" data-action="rate-save" data-id="${r.id}">Save</button></td>
        </tr>`
      }).join('')}</tbody>
    </table></div></div>`
}

export function viewSetupDiscounts(state) {
  return `${pageHead('Setup', 'Discounts', `<button class="btn btn-primary" data-action="discount-add">Add discount</button>`)}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Type</th><th>Value</th><th>Status</th><th></th></tr></thead>
      <tbody>${state.discounts.map((d) => `<tr>
        <td>${esc(d.name)}</td><td>${esc(d.type)}</td><td>${d.value}${d.type==='percentage'?'%':''}</td>
        <td>${badge(d.active ? 'Active' : 'Inactive', d.active ? 'ok' : 'muted')}</td>
        <td><button class="btn btn-sm btn-ghost" data-action="discount-toggle" data-id="${d.id}">${d.active?'Deactivate':'Activate'}</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`
}

export function viewSetupWorkflow(state) {
  return `${pageHead('Setup', 'Workflow settings')}
    <div class="panel"><div class="panel-b" style="display:grid;gap:14px;max-width:480px">
      <div class="field"><label>Workflow mode</label>
        <select id="wf-mode">
          <option value="quick" ${state.settings.workflowMode==='quick'?'selected':''}>Quick</option>
          <option value="detailed" ${state.settings.workflowMode==='detailed'?'selected':''}>Detailed</option>
        </select></div>
      <div class="field"><label>Confirm stage change</label>
        <select id="wf-confirm">
          <option value="0" ${!state.settings.confirmStageChange?'selected':''}>OFF (default)</option>
          <option value="1" ${state.settings.confirmStageChange?'selected':''}>ON</option>
        </select></div>
      <button class="btn btn-primary" data-action="save-workflow">Save</button>
    </div></div>`
}

export function viewSetupSystem() {
  return `${pageHead('Setup', 'System reset')}
    <div class="panel"><div class="panel-b">
      <div class="alert warn">Clears operational demo records (orders, payments, credit ledger, notifications). Retains staff, customers/login codes, settings, catalogue, rates and discounts.</div>
      <div class="field" style="max-width:320px"><label>Type RESET to confirm</label><input id="reset-text" placeholder="RESET" /></div>
      <button class="btn btn-danger" style="margin-top:12px" data-action="reset-demo">Reset demo data</button>
    </div></div>`
}

export function viewReceipts(state) {
  const mine = state.orders.filter((o) => o.customerId === state.session.customerId && o.items?.length)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const m = (n) => money(n, state.business.currency)
  return `${pageHead('Customer', 'Receipts')}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th></th></tr></thead>
      <tbody>${mine.map((o) => `<tr>
        <td>${esc(o.orderNumber)}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td>
        <td>${badge(o.laundryStatus)}</td><td>${m(o.total)}</td>
        <td><a class="btn btn-sm btn-secondary" href="#/print/${o.id}?type=receipt">Receipt</a></td>
      </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No receipts yet</div></td></tr>`}</tbody>
    </table></div></div>`
}

export function viewPrint(state, id, type = 'receipt') {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty">Order not found</div>`
  if (state.session.role === ROLES.CUSTOMER && order.customerId !== state.session.customerId) {
    return `<div class="alert">Access denied</div>`
  }
  const m = (n) => money(n, state.business.currency)
  const due = orderDue(order)
  if (type === 'tags') {
    return `${pageHead('Print', 'Garment tags', `<button class="btn btn-primary" onclick="window.print()">Print</button>`)}
      <div class="panel"><div class="panel-b" style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">
        ${(order.tags || []).map((t) => `<div class="print-sheet" style="padding:12px">
          <div style="font-weight:700">${esc(order.orderNumber)}</div>
          <div>${esc(t.customerCode)}</div>
          <div>Piece ${t.pieceNumber}</div>
          <div style="font-family:monospace;margin-top:8px">${esc(t.tagId)}</div>
          <div style="font-size:11px;margin-top:8px">QR: ${esc(t.tagId)}</div>
        </div>`).join('') || `<div class="empty">No tags</div>`}
      </div></div>`
  }
  return `${pageHead('Print', 'Receipt', `<button class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>`)}
    <div class="print-sheet">
      <h2 style="margin:0 0 4px">${esc(state.business.receiptIdentity || state.business.name)}</h2>
      <div style="font-size:12px;color:#666">${esc(state.business.address)} · ${esc(state.business.phone)}</div>
      <hr />
      <div><strong>${esc(order.orderNumber)}</strong> · ${esc(order.customerName)} (${esc(order.customerCode)})</div>
      <div style="font-size:12px;color:#666">${esc(order.addressSnapshot)}</div>
      <table style="width:100%;margin-top:12px;border-collapse:collapse;font-size:13px">
        <thead><tr><th align="left">Item</th><th>Qty</th><th align="right">Amount</th></tr></thead>
        <tbody>${(order.items || []).map((it) => `<tr>
          <td>${esc(it.garmentName)} / ${esc(it.serviceName)}</td><td align="center">${it.quantity}</td><td align="right">${m(it.lineTotal)}</td>
        </tr>`).join('')}</tbody>
      </table>
      <div style="margin-top:12px;text-align:right">
        <div>Subtotal: ${m(order.subtotal)}</div>
        <div>Discount: -${m(order.discountAmount)}</div>
        <div><strong>Total: ${m(order.total)}</strong></div>
        <div>Paid: ${m((order.payments || []).reduce((s, p) => s + p.amount, 0))}</div>
        <div>Due: ${m(due)}</div>
      </div>
      <div style="margin-top:16px;font-family:monospace;font-size:12px">Order QR: ${esc(order.orderNumber)}</div>
    </div>`
}
