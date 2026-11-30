function viewLogin(state, error = '') {
  return `<div class="login-page">
    <form class="login-card" id="login-form">
      <div style="display:flex;align-items:center;gap:10px">
        <div class="mark" style="width:36px;height:36px;border-radius:9px;background:linear-gradient(135deg,#2ecc71,#1f9d57);display:grid;place-items:center;color:#fff;font-weight:800">L</div>
        <strong style="color:var(--g360-green)">${esc(state.business.name)}</strong>
      </div>
      <h1>Sign in</h1>
      <p class="lead">Use your login or mobile and six-digit PIN. Role is resolved from your account.</p>
      ${error ? `<div class="alert">${esc(error)}</div>` : ''}
      <div class="demo-role-logins" role="group" aria-label="Quick role logins">
        <button type="button" class="demo-role-btn" data-action="demo-login" data-login="admin" data-pin="111111">
          <strong>Admin</strong><span>admin · 111111</span>
        </button>
        <button type="button" class="demo-role-btn" data-action="demo-login" data-login="manager" data-pin="222222">
          <strong>Manager</strong><span>manager · 222222</span>
        </button>
        <button type="button" class="demo-role-btn" data-action="demo-login" data-login="driver" data-pin="333333">
          <strong>Delivery man</strong><span>driver · 333333</span>
        </button>
      </div>
      <div style="display:grid;gap:12px">
        <div class="field"><label>Login / Mobile <span class="req">*</span></label>
          <input name="identifier" value="manager" autocomplete="username" required /></div>
        <div class="field"><label>PIN <span class="req">*</span></label>
          <div style="position:relative">
            <input name="pin" type="password" inputmode="numeric" maxlength="6" value="222222" style="padding-right:40px" required />
            <button type="button" class="icon-btn" id="toggle-pin" style="position:absolute;right:4px;top:1px">👁</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">${ctrlSShortcutHtml()}<button class="btn btn-primary btn-lg" type="submit" data-ctrl-s>Sign in</button></div>
      </div>
      <div class="demo-hints">
        <strong style="color:var(--g360-ink)">Demo logins</strong>
        <div>admin / <code>111111</code></div>
        <div>manager / <code>222222</code></div>
        <div>driver / <code>333333</code> (delivery man)</div>
        <div>+971501234567 / <code>444444</code> (customer)</div>
      </div>
    </form>
  </div>`
}

function viewDashboard(state) {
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
          <td>${esc(o.orderNumber)}</td><td>${esc(o.customerName)}</td><td>${esc(channelLabel(o.channel))}</td>
          <td>${badge(o.laundryStatus)}</td><td>${badge(o.paymentStatus)}</td><td>${m(o.total)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`
}

function viewCustomerHome(state) {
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

function viewOrders(state, filters = {}, viewMode = 'standard') {
  const isCustomer = state.session.role === ROLES.CUSTOMER
  const canAdvance = state.session.role === ROLES.ADMIN || state.session.role === ROLES.MANAGER
  const mode = state.settings.workflowMode
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const isProgress = viewMode === 'progress'
  const isModern = viewMode === 'modern'
  let list = state.orders
  if (isCustomer) list = list.filter((o) => o.customerId === state.session.customerId)
  if (filters.orderNo) {
    const s = filters.orderNo.toLowerCase()
    list = list.filter((o) => o.orderNumber.toLowerCase().includes(s))
  }
  if (filters.customer) {
    const s = filters.customer.toLowerCase()
    list = list.filter((o) => o.customerName.toLowerCase().includes(s) || o.customerCode.toLowerCase().includes(s))
  }
  if (filters.date) {
    list = list.filter((o) => (o.createdAt || '').slice(0, 10) === filters.date)
  }
  if (filters.channel) list = list.filter((o) => o.channel === filters.channel)
  if (filters.stage) list = list.filter((o) => o.laundryStatus === filters.stage)
  if (filters.pay) list = list.filter((o) => o.paymentStatus === filters.pay)
  list = [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const stages = [...new Set(state.orders.map((o) => o.laundryStatus))]
  const fab = !isCustomer
    ? `<a class="btn-fab btn-fab-plus" href="#/orders/new-counter" title="Counter Order" aria-label="New counter order"><span class="fab-plus">+</span></a>`
    : ''
  const colSpan = 9
  const viewToggle = `<div class="ord-view-toggle" role="group" aria-label="Orders table view">
      <button type="button" class="ord-view-btn ${viewMode === 'standard' ? 'active' : ''}" data-action="orders-view" data-mode="standard">Standard</button>
      <button type="button" class="ord-view-btn ${isProgress ? 'active' : ''}" data-action="orders-view" data-mode="progress">Progress</button>
      <button type="button" class="ord-view-btn ${isModern ? 'active' : ''}" data-action="orders-view" data-mode="modern">Modern</button>
    </div>`
  const filterFields = `
      <input id="f-order" type="text" placeholder="Search order no…" value="${esc(filters.orderNo || '')}" />
      <input id="f-date" type="date" value="${esc(filters.date || '')}" />
      <input id="f-customer" type="text" placeholder="Search customer…" value="${esc(filters.customer || '')}" />
      <select id="f-channel">
        <option value="">All channels</option>
        <option value="counter" ${filters.channel === 'counter' ? 'selected' : ''}>Counter</option>
        <option value="pickup" ${filters.channel === 'pickup' ? 'selected' : ''}>Pickup</option>
      </select>
      <select id="f-pay">
        <option value="">All payments</option>
        ${['Unpaid', 'Partially Paid', 'Paid'].map((p) => `<option ${filters.pay === p ? 'selected' : ''}>${p}</option>`).join('')}
      </select>
      <select id="f-stage">
        <option value="">All stages</option>
        ${stages.map((s) => `<option ${filters.stage === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
      </select>`

  if (isModern) {
    return `${pageHead('Orders', isCustomer ? 'My Orders' : 'Orders', viewToggle)}
      ${fab}
      <div class="panel modern-orders-panel">
        <div class="modern-filters">${filterFields}</div>
        <div class="modern-orders-list">
          ${list.map((o) => orderModernCardHtml(o, mode, { canAdvance, openDrawer: canAdvance, moneyFn: m })).join('')
            || `<div class="empty">No matching orders</div>`}
        </div>
        ${tableFoot(list.length, list.length)}
      </div>`
  }

  const progressCol = isProgress ? 'Progress (click to view)' : 'Actions — stage flow'
  return `${pageHead('Orders', isCustomer ? 'My Orders' : 'Orders', viewToggle)}
    ${fab}
    <div class="panel">
      <div class="table-wrap"><table class="data-table orders-flow-table ${isProgress ? 'orders-progress-table' : ''}">
      <thead>
        <tr>
          <th>Order</th><th>Created</th><th>Customer</th><th>Channel</th><th>Payment</th>
          <th>${esc(progressCol)}</th>
          <th>Total</th><th>Due</th><th></th>
        </tr>
        <tr class="filter-row">
          <th><input id="f-order" type="text" placeholder="Search order no…" value="${esc(filters.orderNo || '')}" /></th>
          <th><input id="f-date" type="date" value="${esc(filters.date || '')}" /></th>
          <th><input id="f-customer" type="text" placeholder="Search customer…" value="${esc(filters.customer || '')}" /></th>
          <th><select id="f-channel">
            <option value="">All</option>
            <option value="counter" ${filters.channel === 'counter' ? 'selected' : ''}>Counter</option>
            <option value="pickup" ${filters.channel === 'pickup' ? 'selected' : ''}>Pickup</option>
          </select></th>
          <th><select id="f-pay">
            <option value="">All</option>
            ${['Unpaid', 'Partially Paid', 'Paid'].map((p) => `<option ${filters.pay === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select></th>
          <th><select id="f-stage">
            <option value="">All stages</option>
            ${stages.map((s) => `<option ${filters.stage === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
          </select></th>
          <th><input id="f-total" type="text" placeholder="—" disabled /></th>
          <th><input id="f-due" type="text" placeholder="—" disabled /></th>
          <th></th>
        </tr>
      </thead>
      <tbody>${list.map((o) => {
        const mid = isProgress
          ? `<td class="td-progress">${orderProgressCellHtml(o, mode)}</td>`
          : `<td class="td-flow">${orderFlowHtml(o, mode, { canAdvance, openDrawer: canAdvance })}</td>`
        return `<tr>
          <td><a href="#/orders/${o.id}" style="font-weight:600;color:var(--g360-green)">${esc(o.orderNumber)}</a></td>
          <td>${new Date(o.createdAt).toLocaleDateString()}</td>
          <td>${esc(o.customerName)}</td>
          <td>${badge(channelLabel(o.channel), 'info')}</td>
          <td>${badge(o.paymentStatus)}</td>
          ${mid}
          <td>${m(o.total)}</td>
          <td>${m(orderDue(o))}</td>
          <td><a class="btn btn-sm btn-secondary" href="#/orders/${o.id}">Open</a></td>
        </tr>`
      }).join('') || `<tr><td colspan="${colSpan}"><div class="empty">No matching orders</div></td></tr>`}</tbody>
    </table></div>${tableFoot(list.length, list.length)}</div>`
}

function viewPickupAssignPage(state, id) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  const customer = state.customers.find((c) => c.id === order.customerId)
  const drivers = state.staff.filter((s) => s.role === 'delivery' && s.enabled)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const reqEv = (order.events || []).filter((e) => e.to === 'Pickup Requested').slice(-1)[0]
  const requestedAt = reqEv?.at || order.createdAt

  return `${pageHead('Pickup', 'Pickup assignment')}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Requested date</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(new Date(requestedAt).toLocaleString())}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status <span class="req">*</span></label>
          <select id="pa-status" class="g360-meta-input">
            <option value="Pickup Requested" selected>Requested</option>
          </select>
        </div>
      </div>
    </div></div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer details</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Building</label><div>${esc(customer?.building || '—')}</div></div>
          <div class="detail-item"><label>Door</label><div>${esc(customer?.door || '—')}</div></div>
          <div class="detail-item"><label>Preferred time</label><div>${esc(order.preferredTime || '—')}</div></div>
          <div class="detail-item"><label>Landmark</label><div>${esc(order.landmark || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
          <div class="detail-item span-2"><label>Instructions</label><div>${esc(order.notes || '—')}</div></div>
          <div class="detail-item"><label>Requested by</label><div>${esc(reqEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Channel</label><div>${badge(channelLabel('pickup'), 'info')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Assign pickup person</h3>
        ${driver ? badge(driver.name, 'ok') : badge('Not assigned', 'warn')}
      </div>
      <div class="panel-b">
        <div class="form-grid" style="grid-template-columns:2fr 1fr;align-items:end">
          <div class="field"><label>Delivery person <span class="req">*</span></label>
            <select id="pa-driver">
              <option value="">Select delivery person…</option>
              ${drivers.map((d) => `<option value="${d.id}" ${order.assignedDeliveryId === d.id ? 'selected' : ''}>${esc(d.name)} · ${esc(d.mobile || '')}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Current</label>
            <input class="input-ro" value="${esc(driver?.name || 'Not assigned')}" readonly tabindex="-1" /></div>
        </div>
        <p style="margin:10px 0 0;font-size:12px;color:var(--g360-muted)">Assign a delivery person before doorstep collection. Garments and process are captured when they collect.</p>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h3>Garments &amp; process</h3></div>
      <div class="table-wrap"><table class="data-table line-grid line-grid-simple" style="min-width:0">
        <thead><tr><th>Garment</th><th>Process</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>
          <tr><td colspan="5"><div class="empty">No garments yet — captured at collection by the assigned person.</div></td></tr>
        </tbody>
      </table></div>
    </div>
    ${orderPaymentPanelHtml(order, state.business.currency, {
      collectBtn: true,
      contextHint: 'Advance payment can be taken at Requested; garments are priced at collection',
    })}
    <button type="button" class="btn-fab" id="pa-save" data-id="${order.id}" data-ctrl-s><span>Submit${ctrlSShortcutHtml()}<small>Click to confirm</small></span></button>`
}

function viewPickupCollectPage(state, id, lines = []) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const reqEv = (order.events || []).filter((e) => e.to === 'Pickup Requested').slice(-1)[0]
  const colEv = (order.events || []).filter((e) => e.to === 'Collected').slice(-1)[0]
  // Collected already updated or status passed → report only; otherwise capture form
  const collectDone = stageReached(order, 'Collected')
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = new Date().toISOString().slice(0, 10)
  const cur = state.business.currency
  const m = (n) => money(n, cur)

  const customerBlock = `
    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer &amp; request details</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Building</label><div>${esc(customer?.building || '—')}</div></div>
          <div class="detail-item"><label>Door</label><div>${esc(customer?.door || '—')}</div></div>
          <div class="detail-item"><label>Preferred time</label><div>${esc(order.preferredTime || '—')}</div></div>
          <div class="detail-item"><label>Landmark</label><div>${esc(order.landmark || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
          <div class="detail-item span-2"><label>Instructions</label><div>${esc(order.notes || '—')}</div></div>
          <div class="detail-item"><label>Requested by</label><div>${esc(reqEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Requested at</label><div>${esc(new Date(reqEv?.at || order.createdAt).toLocaleString())}</div></div>
          ${collectDone ? `
          <div class="detail-item"><label>Collected by</label><div>${esc(colEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Collected at</label><div>${esc(colEv?.at ? new Date(colEv.at).toLocaleString() : '—')}</div></div>` : ''}
        </div>
      </div>
    </div>`

  if (collectDone) {
    const items = order.items || []
    const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
    const sumAmount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
    return `${pageHead('Pickup', 'Collected — collection report')}
      <div class="panel" style="margin-bottom:14px"><div class="panel-b">
        <div class="g360-meta-row" style="margin:0">
          <div class="field"><label>Order no.</label>
            <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
          <div class="field"><label>Status</label>
            <input class="g360-meta-input g360-meta-ro" value="Collected" readonly tabindex="-1" /></div>
          <div class="field"><label>Assigned</label>
            <input class="g360-meta-input g360-meta-ro" value="${esc(driver?.name || 'Not assigned')}" readonly tabindex="-1" /></div>
        </div>
      </div></div>
      ${customerBlock}
      <div class="panel">
        <div class="panel-h"><h3>Collected items</h3>${badge('Verified', 'ok')}</div>
        <div class="panel-b">
          <div class="line-grid-wrap"><table class="line-grid line-grid-simple">
            <thead><tr><th>Garment</th><th>Process</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
            <tbody>
              ${items.length
                ? items.map((it) => `<tr>
                    <td>${esc(it.garmentName)}</td>
                    <td>${esc(it.serviceName)}</td>
                    <td class="col-qty">${it.quantity}</td>
                    <td class="col-num">${m(it.unitRate)}</td>
                    <td class="col-num">${m(it.lineTotal)}</td>
                  </tr>`).join('')
                : `<tr><td colspan="5"><div class="empty">No collected items.</div></td></tr>`}
            </tbody>
          </table></div>
          <div class="line-grid-foot">
            <div class="line-grid-totals">
              <div class="tot-field"><label>Amount</label><input class="ro" value="${sumAmount.toFixed(2)}" readonly tabindex="-1" /></div>
              <div class="tot-field"><label>Pieces</label><input class="ro" value="${pieces}" readonly tabindex="-1" /></div>
            </div>
          </div>
        </div>
      </div>
      ${orderPaymentPanelHtml(order, cur, {
        collectBtn: true,
        contextHint: 'Collect payment after collection or at any later stage',
      })}`
  }

  const rows = lines.length
    ? lines
    : (order.items || []).length
      ? order.items.map((it, i) => ({ id: `pc${i}`, garmentId: it.garmentId, serviceId: it.serviceId, qty: it.quantity }))
      : [{ id: 'pc0', garmentId: '', serviceId: '', qty: 1 }]

  const computed = rows.map((row) => {
    const rateRow = (row.garmentId && row.serviceId)
      ? getEffectiveRate(state.rates, row.garmentId, row.serviceId, asOf)
      : null
    const rate = rateRow ? Number(rateRow.amount) : 0
    const qty = Math.max(0, Number(row.qty) || 0)
    return { qty, rate, amount: qty * rate }
  })
  const sumAmount = computed.reduce((s, c) => s + c.amount, 0)
  const pieces = computed.reduce((s, c) => s + c.qty, 0)

  return `${pageHead('Pickup', 'Collected — capture items')}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status <span class="req">*</span></label>
          <select id="pc-status" class="g360-meta-input">
            <option value="${esc(order.laundryStatus)}">${esc(stageShortLabel(order.laundryStatus))}</option>
            <option value="Collected" selected>Collected</option>
          </select>
        </div>
        <div class="field"><label>Assigned</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(driver?.name || 'Not assigned')}" readonly tabindex="-1" /></div>
      </div>
    </div></div>

    ${customerBlock}

    <div class="panel">
      <div class="panel-h"><h3>Garments &amp; process</h3></div>
      <div class="panel-b">
        <div class="line-grid-wrap"><table class="line-grid line-grid-simple" id="pc-line-grid">
          <thead>
            <tr>
              <th>Garment</th>
              <th>Process</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((row, idx) => {
              const c = computed[idx]
              const gName = garments.find((g) => g.id === row.garmentId)?.name || ''
              return `<tr>
                <td class="col-code">
                  <div class="search-combo" data-kind="pc-garment" data-idx="${idx}">
                    <input type="hidden" class="pc-garment" data-idx="${idx}" value="${esc(row.garmentId || '')}" />
                    <input type="text" class="pc-garment-search search-combo-input" data-idx="${idx}" placeholder="Select garment…" autocomplete="off" value="${esc(gName)}" />
                    <span class="combo-chevron" aria-hidden="true">▾</span>
                    <div class="search-combo-dd" hidden></div>
                  </div>
                </td>
                <td class="col-dept"><select class="pc-service" data-idx="${idx}">
                  <option value="">Select process…</option>
                  ${services.map((s) => `<option value="${s.id}" ${row.serviceId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                </select></td>
                <td class="col-qty"><input class="pc-qty" data-idx="${idx}" type="number" min="0" step="1" value="${c.qty}" /></td>
                <td class="col-num"><input class="ro" data-pc-rate value="${c.rate.toFixed(2)}" readonly tabindex="-1" /></td>
                <td class="col-num"><input class="ro" data-pc-amount value="${c.amount.toFixed(2)}" readonly tabindex="-1" /></td>
                <td class="col-del"><button type="button" class="del-btn" data-action="pc-del-line" data-idx="${idx}" title="Remove">×</button></td>
              </tr>`
            }).join('')}
          </tbody>
        </table></div>
        <div class="line-grid-foot">
          <div class="line-grid-totals">
            <div class="tot-field"><label>Amount</label><input id="pc-sum-amount" class="ro" value="${sumAmount.toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Pieces</label><input id="pc-sum-pieces" class="ro" value="${pieces}" readonly tabindex="-1" /></div>
          </div>
          <button type="button" class="line-grid-add" data-action="pc-add-line">+ Add New Row</button>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-top:14px">
      <div class="section-bar">Optional payment</div>
      <div class="form-grid">
        <div class="field"><label>Amount now</label><input id="pc-pay" type="number" min="0" step="0.01" /></div>
        <div class="field"><label>Method</label><select id="pc-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
      </div>
    </div>
    <button type="button" class="btn-fab" id="pc-save" data-id="${order.id}" data-ctrl-s><span>Submit${ctrlSShortcutHtml()}<small>Save collected items</small></span></button>`
}

function viewPickupReceivePage(state, id) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const colEv = (order.events || []).filter((e) => e.to === 'Collected').slice(-1)[0]
  const recvEv = (order.events || []).filter((e) => e.to === 'Received').slice(-1)[0]
  // Received updated or status passed → report only; otherwise capture / verify form
  const alreadyReceived = stageReached(order, 'Received')
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const items = order.items || []
  const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const sumAmount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
  const title = alreadyReceived ? 'Received — intake report' : 'Received — verify captured items'

  return `${pageHead('Pickup', title)}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status${alreadyReceived ? '' : ' <span class="req">*</span>'}</label>
          ${alreadyReceived
            ? `<input class="g360-meta-input g360-meta-ro" value="Received" readonly tabindex="-1" />`
            : `<select id="prcv-status" class="g360-meta-input">
                <option value="${esc(order.laundryStatus)}">${esc(order.laundryStatus)}</option>
                <option value="Received" selected>Received</option>
              </select>`}
        </div>
        <div class="field"><label>Assigned</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(driver?.name || 'Not assigned')}" readonly tabindex="-1" /></div>
      </div>
    </div></div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer &amp; collection</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Collected by</label><div>${esc(colEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Collected at</label><div>${esc(colEv?.at ? new Date(colEv.at).toLocaleString() : '—')}</div></div>
          ${alreadyReceived ? `
          <div class="detail-item"><label>Received by</label><div>${esc(recvEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received at</label><div>${esc(recvEv?.at ? new Date(recvEv.at).toLocaleString() : '—')}</div></div>` : ''}
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Verify captured items</h3>
        ${alreadyReceived ? badge('Verified', 'ok') : badge('Pending receive', 'warn')}
      </div>
      <div class="panel-b">
        <div class="line-grid-wrap"><table class="line-grid line-grid-simple">
          <thead>
            <tr>
              <th>Garment</th>
              <th>Process</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${items.length
              ? items.map((it) => `<tr>
                  <td>${esc(it.garmentName)}</td>
                  <td>${esc(it.serviceName)}</td>
                  <td class="col-qty">${it.quantity}</td>
                  <td class="col-num">${m(it.unitRate)}</td>
                  <td class="col-num">${m(it.lineTotal)}</td>
                </tr>`).join('')
              : `<tr><td colspan="5"><div class="empty">No collected items — capture garments on Collected first.</div></td></tr>`}
          </tbody>
        </table></div>
        <div class="line-grid-foot">
          <div class="line-grid-totals">
            <div class="tot-field"><label>Amount</label><input class="ro" value="${sumAmount.toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Pieces</label><input class="ro" value="${pieces}" readonly tabindex="-1" /></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h3>Remark</h3></div>
      <div class="panel-b">
        ${alreadyReceived
          ? `<div class="detail-item"><label>Receive remark</label><div>${esc(recvEv?.note || '—')}</div></div>`
          : `<div class="field"><label>Remark</label>
              <textarea id="prcv-remark" rows="3" placeholder="Optional note when marking received…"></textarea></div>`}
      </div>
    </div>
    ${orderPaymentPanelHtml(order, cur, {
      payId: 'prcv-pay', methodId: 'prcv-method',
      collectBtn: alreadyReceived,
      contextHint: 'Collect payment at Received or any later stage',
    })}
    ${alreadyReceived
      ? ''
      : `<button type="button" class="btn-fab" id="prcv-save" data-id="${order.id}" data-ctrl-s ${items.length ? '' : 'disabled'}><span>Submit${ctrlSShortcutHtml()}<small>Mark Received</small></span></button>`}`
}

/** Payment block — collect at any laundry stage when there is a due (or allow advance pay) */
function orderPaymentPanelHtml(order, currency, {
  payId = 'stg-pay',
  methodId = 'stg-method',
  collectBtn = false,
  contextHint = 'Payment can be collected at any stage',
} = {}) {
  const m = (n) => money(n, currency)
  const due = orderDue(order)
  const paid = (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  if (due <= 0.001 && !collectBtn) {
    return `<div class="panel" style="margin-top:14px">
      <div class="panel-h"><h3>Payment</h3>${badge('Paid', 'ok')}</div>
      <div class="panel-b"><div class="detail-grid">
        <div class="detail-item"><label>Paid</label><div>${m(paid)}</div></div>
        <div class="detail-item"><label>Due</label><div>${m(0)}</div></div>
      </div>
      <p style="margin:8px 0 0;font-size:12px;color:var(--g360-muted)">${esc(contextHint)}</p>
      </div></div>`
  }
  return `<div class="panel" style="margin-top:14px">
    <div class="panel-h"><h3>Collect payment</h3>${badge(order.paymentStatus || 'Unpaid')}</div>
    <div class="panel-b">
      <div class="detail-grid" style="margin-bottom:12px">
        <div class="detail-item"><label>Order total</label><div>${m(order.total)}</div></div>
        <div class="detail-item"><label>Paid so far</label><div>${m(paid)}</div></div>
        <div class="detail-item"><label>Amount due</label><div><strong>${m(due)}</strong></div></div>
      </div>
      ${collectBtn
        ? `<button type="button" class="btn btn-primary" data-action="pay" data-id="${order.id}" data-due="${due}">Collect payment</button>
           <p style="margin:8px 0 0;font-size:12px;color:var(--g360-muted)">${esc(contextHint)}</p>`
        : `<div class="form-grid" style="grid-template-columns:1fr 1fr">
            <div class="field"><label>Amount now</label>
              <input id="${payId}" type="number" min="0" step="0.01" placeholder="${due.toFixed(2)}" /></div>
            <div class="field"><label>Method</label>
              <select id="${methodId}">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
          </div>
          <p style="margin:8px 0 0;font-size:12px;color:var(--g360-muted)">${esc(contextHint)} · leave blank to skip</p>`}
    </div>
  </div>`
}

/** Shared intake-style UI to update In Progress / Out for Delivery and move to next */
function viewStageMovePage(state, id, kind) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const recvEv = (order.events || []).filter((e) => e.to === 'Received').slice(-1)[0]
  const progEv = (order.events || []).filter((e) => e.to === 'In Progress').slice(-1)[0]
  const readyEv = (order.events || []).filter((e) => e.to === 'Ready').slice(-1)[0]
  const outEv = (order.events || []).filter((e) => e.to === 'Out for Delivery').slice(-1)[0]
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const items = order.items || []
  const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const sumAmount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
  const status = order.laundryStatus

  const isProgress = kind === 'progress'
  const stageLabel = isProgress ? 'In Progress' : 'Out for Del.'
  let targetStage = null
  let reportOnly = false
  let submitLabel = 'Move to next'

  if (isProgress) {
    // Dropdown only: In Progress | Out for Delivery
    if (status === 'Received' || status === 'In Progress') {
      targetStage = status === 'In Progress' ? 'Out for Delivery' : 'In Progress'
      submitLabel = status === 'In Progress' ? 'Mark Out for Delivery' : 'Mark In Progress'
    } else if (stageReached(order, 'Out for Delivery') || ['Ready', 'Out for Delivery', 'Delivered'].includes(status)) {
      reportOnly = true
    } else {
      targetStage = 'In Progress'
      submitLabel = 'Mark In Progress'
    }
  } else {
    if (status === 'Ready') {
      targetStage = order.channel === 'pickup' ? 'Out for Delivery' : 'Delivered'
      submitLabel = order.channel === 'pickup' ? 'Mark Out for Delivery' : 'Mark Delivered'
    } else if (status === 'Out for Delivery') {
      targetStage = 'Delivered'
      submitLabel = 'Mark Delivered'
    } else if (stageReached(order, 'Out for Delivery') || status === 'Delivered') {
      reportOnly = true
    } else if (canSkipTo(order, state.settings.workflowMode, 'Out for Delivery')) {
      targetStage = 'Out for Delivery'
      submitLabel = 'Mark Out for Delivery'
    } else if (canSkipTo(order, state.settings.workflowMode, 'Delivered')) {
      targetStage = 'Delivered'
      submitLabel = 'Mark Delivered'
    } else {
      reportOnly = true
    }
  }

  const title = reportOnly
    ? `${stageLabel} — report`
    : `${stageLabel} — update & move next`
  const stageEv = isProgress ? (progEv || readyEv) : (outEv || readyEv)
  const selectId = isProgress ? 'pstg-status' : 'ostg-status'
  const remarkId = isProgress ? 'pstg-remark' : 'ostg-remark'
  const saveId = isProgress ? 'pstg-save' : 'ostg-save'

  const statusField = reportOnly
    ? `<input class="g360-meta-input g360-meta-ro" value="${esc(stageShortLabel(isProgress ? (stageReached(order, 'Out for Delivery') ? 'Out for Delivery' : 'In Progress') : (status === 'Delivered' ? 'Delivered' : 'Out for Delivery')))}" readonly tabindex="-1" />`
    : isProgress
      ? `<select id="${selectId}" class="g360-meta-input">
          <option value="In Progress" ${targetStage === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Out for Delivery" ${targetStage === 'Out for Delivery' ? 'selected' : ''}>Out for Delivery</option>
        </select>`
      : `<select id="${selectId}" class="g360-meta-input">
          <option value="${esc(status)}">${esc(stageShortLabel(status))}</option>
          ${targetStage && targetStage !== status
            ? `<option value="${esc(targetStage)}" selected>${esc(stageShortLabel(targetStage))}</option>`
            : ''}
          ${status === 'Ready' && order.channel === 'pickup'
            ? `<option value="Delivered">Delivered</option>`
            : ''}
        </select>`

  return `${pageHead('Order', title)}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status${reportOnly ? '' : ' <span class="req">*</span>'}</label>
          ${statusField}
        </div>
        <div class="field"><label>Assigned</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(driver?.name || 'Not assigned')}" readonly tabindex="-1" /></div>
      </div>
    </div></div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer &amp; order</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Received by</label><div>${esc(recvEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received at</label><div>${esc(recvEv?.at ? new Date(recvEv.at).toLocaleString() : '—')}</div></div>
          ${progEv ? `<div class="detail-item"><label>In progress by</label><div>${esc(progEv.actorName || '—')}</div></div>
          <div class="detail-item"><label>In progress at</label><div>${esc(progEv.at ? new Date(progEv.at).toLocaleString() : '—')}</div></div>` : ''}
          ${outEv ? `<div class="detail-item"><label>Out for Delivery by</label><div>${esc(outEv.actorName || '—')}</div></div>
          <div class="detail-item"><label>Out for Delivery at</label><div>${esc(outEv.at ? new Date(outEv.at).toLocaleString() : '—')}</div></div>` : ''}
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Captured items</h3>
        ${badge(reportOnly ? 'Verified' : 'Review', reportOnly ? 'ok' : 'warn')}
      </div>
      <div class="panel-b">
        <div class="line-grid-wrap"><table class="line-grid line-grid-simple">
          <thead>
            <tr><th>Garment</th><th>Process</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
          </thead>
          <tbody>
            ${items.length
              ? items.map((it) => `<tr>
                  <td>${esc(it.garmentName)}</td>
                  <td>${esc(it.serviceName)}</td>
                  <td class="col-qty">${it.quantity}</td>
                  <td class="col-num">${m(it.unitRate)}</td>
                  <td class="col-num">${m(it.lineTotal)}</td>
                </tr>`).join('')
              : `<tr><td colspan="5"><div class="empty">No items on this order.</div></td></tr>`}
          </tbody>
        </table></div>
        <div class="line-grid-foot">
          <div class="line-grid-totals">
            <div class="tot-field"><label>Amount</label><input class="ro" value="${sumAmount.toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Pieces</label><input class="ro" value="${pieces}" readonly tabindex="-1" /></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-h"><h3>Remark</h3></div>
      <div class="panel-b">
        ${reportOnly
          ? `<div class="detail-item"><label>Last remark</label><div>${esc(stageEv?.note || '—')}</div></div>`
          : `<div class="field"><label>Remark</label>
              <textarea id="${remarkId}" rows="3" placeholder="Optional note for this status update…"></textarea></div>`}
      </div>
    </div>
    ${orderPaymentPanelHtml(order, cur, {
      payId: isProgress ? 'pstg-pay' : 'ostg-pay',
      methodId: isProgress ? 'pstg-method' : 'ostg-method',
      collectBtn: reportOnly,
      contextHint: 'Customer can pay at In Progress, Out for Delivery, or any other stage',
    })}
    ${reportOnly
      ? ''
      : `<button type="button" class="btn-fab" id="${saveId}" data-id="${order.id}" data-target="${esc(targetStage || '')}" data-ctrl-s title="${esc(submitLabel)}">
          <span>Submit${ctrlSShortcutHtml()}</span></button>`}`
}

function viewInProgressPage(state, id) {
  return viewStageMovePage(state, id, 'progress')
}

function viewOutForDeliveryPage(state, id) {
  return viewStageMovePage(state, id, 'dispatch')
}

function viewDeliveredPage(state, id) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  if (!stageReached(order, 'Delivered') && order.laundryStatus !== 'Delivered') {
    return `<div class="empty"><strong>Order is not delivered yet</strong></div>`
  }
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const delEv = (order.events || []).filter((e) => e.to === 'Delivered').slice(-1)[0]
  const outEv = (order.events || []).filter((e) => e.to === 'Out for Delivery').slice(-1)[0]
  const recvEv = (order.events || []).filter((e) => e.to === 'Received').slice(-1)[0]
  const colEv = (order.events || []).filter((e) => e.to === 'Collected').slice(-1)[0]
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const items = order.items || []
  const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const paid = (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const due = orderDue(order)
  const fmt = (at) => (at ? new Date(at).toLocaleString() : '—')

  return `${pageHead('Order', 'Delivered — delivery report', `
      <button type="button" class="btn btn-primary" data-action="invoice-doc" data-id="${order.id}">Download invoice</button>
    `)}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status</label>
          <input class="g360-meta-input g360-meta-ro" value="Delivered" readonly tabindex="-1" /></div>
        <div class="field"><label>Channel</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(channelLabel(order.channel))}" readonly tabindex="-1" /></div>
      </div>
    </div></div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer</h3>${badge('Delivered', 'ok')}</div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Delivery details &amp; time</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Delivered by</label><div>${esc(delEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Delivered at</label><div>${esc(fmt(delEv?.at))}</div></div>
          <div class="detail-item"><label>Assigned driver</label><div>${esc(driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Driver mobile</label><div>${esc(driver?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Out for Delivery at</label><div>${esc(fmt(outEv?.at))}</div></div>
          <div class="detail-item"><label>Out for Delivery by</label><div>${esc(outEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received at shop</label><div>${esc(fmt(recvEv?.at))}</div></div>
          <div class="detail-item"><label>Collected at</label><div>${esc(fmt(colEv?.at))}</div></div>
          <div class="detail-item span-2"><label>Delivery note</label><div>${esc(delEv?.note || '—')}</div></div>
          <div class="detail-item"><label>Order created</label><div>${esc(fmt(order.createdAt))}</div></div>
          <div class="detail-item"><label>Payment status</label><div>${badge(order.paymentStatus)}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Delivered items</h3>${badge(`${pieces} pcs`, 'ok')}</div>
      <div class="panel-b">
        <div class="line-grid-wrap"><table class="line-grid line-grid-simple">
          <thead>
            <tr><th>Garment</th><th>Process</th><th>Qty</th><th>Rate</th><th>Amount</th></tr>
          </thead>
          <tbody>
            ${items.length
              ? items.map((it) => `<tr>
                  <td>${esc(it.garmentName)}</td>
                  <td>${esc(it.serviceName)}</td>
                  <td class="col-qty">${it.quantity}</td>
                  <td class="col-num">${m(it.unitRate)}</td>
                  <td class="col-num">${m(it.lineTotal)}</td>
                </tr>`).join('')
              : `<tr><td colspan="5"><div class="empty">No items.</div></td></tr>`}
          </tbody>
        </table></div>
        <div class="line-grid-foot">
          <div class="line-grid-totals">
            <div class="tot-field"><label>Subtotal</label><input class="ro" value="${(Number(order.subtotal) || 0).toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Discount</label><input class="ro" value="${(Number(order.discountAmount) || 0).toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Total</label><input class="ro" value="${(Number(order.total) || 0).toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Paid</label><input class="ro" value="${paid.toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Due</label><input class="ro" value="${due.toFixed(2)}" readonly tabindex="-1" /></div>
            <div class="tot-field"><label>Pieces</label><input class="ro" value="${pieces}" readonly tabindex="-1" /></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Payments</h3></div>
      <div class="panel-b">
        ${(order.payments || []).length
          ? `<div class="line-grid-wrap"><table class="line-grid line-grid-simple">
              <thead><tr><th>When</th><th>Method</th><th>Context</th><th>By</th><th>Amount</th></tr></thead>
              <tbody>
                ${(order.payments || []).map((p) => `<tr>
                  <td>${esc(fmt(p.at))}</td>
                  <td>${esc(p.method || '—')}</td>
                  <td>${esc(p.context ? paymentContextLabel(p.context) : '—')}</td>
                  <td>${esc(p.actorName || '—')}</td>
                  <td class="col-num">${m(p.amount)}</td>
                </tr>`).join('')}
              </tbody>
            </table></div>`
          : `<div class="empty">No payments recorded.</div>`}
      </div>
    </div>

    ${orderPaymentPanelHtml(order, cur, {
      collectBtn: true,
      contextHint: 'Outstanding balance can still be collected after delivery',
    })}

    <div class="panel">
      <div class="panel-h"><h3>Invoice</h3></div>
      <div class="panel-b" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn btn-primary" data-action="invoice-doc" data-id="${order.id}">Download invoice</button>
        <button type="button" class="btn btn-secondary" data-action="invoice-doc" data-id="${order.id}">Open receipt / print PDF</button>
        <span style="font-size:12px;color:var(--g360-muted)">Choose Download PDF or Print in the dialog.</span>
      </div>
    </div>`
}

function viewOrderDetail(state, id, collectLines) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty"><strong>Order not found</strong></div>`
  if (state.session.role === ROLES.CUSTOMER && order.customerId !== state.session.customerId) {
    return `<div class="alert">You cannot access another customer's order.</div>`
  }
  const isOps = state.session.role === ROLES.ADMIN || state.session.role === ROLES.MANAGER
  // Requested pickup (not collected): assignment page
  if (isOps && order.channel === 'pickup' && order.laundryStatus === 'Pickup Requested') {
    return viewPickupAssignPage(state, id)
  }
  // Collected pickup: form before submit; report once Collected is saved / status passed
  if (isOps && order.channel === 'pickup' && order.laundryStatus === 'Collected') {
    return viewPickupCollectPage(state, id, collectLines)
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
      <button type="button" class="btn btn-secondary" data-action="invoice-doc" data-id="${order.id}">Invoice</button>
      <a class="btn btn-secondary" href="#/print/${order.id}?type=tags">Tags</a>
      ${waLink ? `<a class="btn btn-secondary" href="${waLink}" target="_blank" rel="noreferrer">WhatsApp</a>`
        : `<button class="btn btn-secondary" data-copy-wa="${waText}">Copy WhatsApp</button>`}
    `)}
    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Stage flow</h3><span style="font-size:12px;color:var(--g360-muted)">${esc(order.laundryStatus)} · ${esc(state.settings.workflowMode)} mode</span></div>
      <div class="panel-b" style="overflow-x:auto">${orderFlowHtml(order, state.settings.workflowMode, { canAdvance: canOps })}</div>
    </div>
    <div class="grid-2">
      <div class="panel"><div class="panel-h"><h3>Summary</h3></div><div class="panel-b" style="display:grid;gap:8px">
        <div><strong>${esc(order.customerName)}</strong> · ${esc(order.customerCode)}</div>
        <div style="color:var(--g360-muted)">${esc(order.addressSnapshot)}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${badge(channelLabel(order.channel), 'info')} ${badge(order.laundryStatus)} ${badge(order.paymentStatus)}</div>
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
            <td>${new Date(p.at).toLocaleString()}</td><td>${esc(p.method)}</td><td>${esc(paymentContextLabel(p.context))}</td><td>${m(p.amount)}</td>
          </tr>`).join('')}</tbody></table></div>` : `<div class="empty">No payments yet</div>`}
      </div></div>
    </div>`
}

function viewCounterOrder(state, lines = [], form = {}) {
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = new Date().toISOString().slice(0, 10)
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const rows = lines.length
    ? lines
    : [{ id: 'ln0', garmentId: '', serviceId: '', qty: 1, rate: 0 }]

  const computed = rows.map((row) => {
    const rateRow = (row.garmentId && row.serviceId)
      ? getEffectiveRate(state.rates, row.garmentId, row.serviceId, asOf)
      : null
    const rate = rateRow ? Number(rateRow.amount) : (Number(row.rate) || 0)
    const qty = Math.max(0, Number(row.qty) || 0)
    return { qty, rate, amount: qty * rate }
  })
  const sumAmount = computed.reduce((s, c) => s + c.amount, 0)
  const pieces = computed.reduce((s, c) => s + c.qty, 0)

  return `${pageHead('New', 'Counter Order')}
    <div class="panel"><div class="panel-b">
      <div class="g360-meta-row">
        <div class="field g360-meta-wide"><label>Customer <span class="req">*</span></label>
          ${(() => {
            const selected = state.customers.find((c) => c.id === form.customerId)
            const label = selected ? `${selected.code} — ${selected.name}` : ''
            return `<div class="customer-picker">
              <div class="customer-combo">
                <input type="hidden" id="co-customer" value="${esc(form.customerId || '')}" />
                <input type="text" id="co-customer-search" class="g360-meta-input" placeholder="Search..." autocomplete="off" value="${esc(label)}" />
                <span class="combo-chevron" aria-hidden="true">▾</span>
                <div class="customer-dropdown" id="co-customer-dd" hidden></div>
              </div>
              <button type="button" class="btn-add-customer" data-action="co-add-customer" title="Add customer">+</button>
            </div>`
          })()}
        </div>
        <div class="field"><label>Due</label>
          ${(() => {
            const due = form.customerId ? customerOutstandingDue(state.orders, form.customerId) : 0
            const show = form.customerId ? m(due) : '—'
            return `<input id="co-customer-due" class="g360-meta-input g360-meta-ro${due > 0 ? ' has-due' : ''}" value="${esc(show)}" readonly tabindex="-1" />`
          })()}
        </div>
        <div class="field"><label>Discount</label>
          <select id="co-discount" class="g360-meta-input"><option value="">None</option>
            ${state.discounts.filter((d) => d.active).map((d) => `<option value="${d.id}" ${form.discountId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
          </select></div>
      </div>

      <div style="font-weight:600;margin:8px 0 10px">Garments &amp; services</div>
      <div class="line-grid-wrap"><table class="line-grid line-grid-simple">
        <thead>
          <tr>
            <th>Garment</th>
            <th>Service</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((row, idx) => {
            const c = computed[idx]
            const gName = garments.find((g) => g.id === row.garmentId)?.name || ''
            return `<tr>
              <td class="col-code">
                <div class="search-combo" data-kind="garment" data-idx="${idx}">
                  <input type="hidden" class="co-garment" data-idx="${idx}" value="${esc(row.garmentId || '')}" />
                  <input type="text" class="co-garment-search search-combo-input" data-idx="${idx}" placeholder="Select garment…" autocomplete="off" value="${esc(gName)}" />
                  <span class="combo-chevron" aria-hidden="true">▾</span>
                  <div class="search-combo-dd" hidden></div>
                </div>
              </td>
              <td class="col-dept"><select class="co-service" data-idx="${idx}">
                <option value="">Select service…</option>
                ${services.map((s) => `<option value="${s.id}" ${row.serviceId === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
              </select></td>
              <td class="col-qty"><input class="co-qty" data-idx="${idx}" type="number" min="0" step="1" value="${c.qty}" /></td>
              <td class="col-num"><input class="ro" data-co-rate value="${c.rate.toFixed(2)}" readonly tabindex="-1" /></td>
              <td class="col-num"><input class="ro" data-co-amount value="${c.amount.toFixed(2)}" readonly tabindex="-1" /></td>
              <td class="col-del"><button type="button" class="del-btn" data-action="co-del-line" data-idx="${idx}" title="Remove">×</button></td>
            </tr>`
          }).join('')}
        </tbody>
      </table></div>
      <div class="line-grid-foot">
        <div class="line-grid-totals">
          <div class="tot-field">
            <label>Amount</label>
            <input id="co-sum-amount" class="ro" value="${sumAmount.toFixed(2)}" readonly tabindex="-1" />
          </div>
          <div class="tot-field">
            <label>Pieces</label>
            <input id="co-sum-pieces" class="ro" value="${pieces}" readonly tabindex="-1" />
          </div>
        </div>
        <button type="button" class="line-grid-add" data-action="co-add-line">+ Add New Row</button>
      </div>

      <div class="section-bar">Optional payment</div>
      <div class="form-grid">
        <div class="field"><label>Amount now</label><input id="co-pay" type="number" min="0" step="0.01" value="${esc(form.pay || '')}" /></div>
        <div class="field"><label>Method</label><select id="co-method">${PAYMENT_METHODS.map((x) => `<option ${form.method === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      </div>
    </div></div>
    <button class="btn-fab" id="co-submit" data-ctrl-s><span>Create order${ctrlSShortcutHtml()}<small>Starts at Received</small></span></button>`
}

function viewPickupRequest(state) {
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
    <button class="btn-fab" id="pr-submit" data-ctrl-s><span>Save request${ctrlSShortcutHtml()}<small>Status: Pickup Requested</small></span></button>`
}

function viewCustomers(state, filters = {}) {
  const isAdmin = state.session.role === ROLES.ADMIN
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  let list = [...state.customers]
  const includes = (val, q) => String(val || '').toLowerCase().includes(String(q || '').toLowerCase())
  if (filters.code) list = list.filter((c) => includes(c.code, filters.code))
  if (filters.name) list = list.filter((c) => includes(c.name, filters.name))
  if (filters.mobile) list = list.filter((c) => includes(c.mobile, filters.mobile))
  if (filters.area) list = list.filter((c) => includes(c.area, filters.area))
  if (filters.building) list = list.filter((c) => includes(c.building, filters.building))
  if (filters.door) list = list.filter((c) => includes(c.door, filters.door))
  if (filters.access === '1') list = list.filter((c) => c.accessEnabled)
  if (filters.access === '0') list = list.filter((c) => !c.accessEnabled)
  const colSpan = 10
  return `${pageHead('Masters', 'Customers')}
    <button type="button" class="btn-fab btn-fab-plus" data-action="customer-new" title="Add customer" aria-label="Add customer"><span class="fab-plus">+</span></button>
    <div class="panel">
      <div class="table-wrap"><table class="data-table customers-table">
        <thead>
          <tr>
            <th>Code</th>
            <th>Name</th>
            <th>Mobile</th>
            <th>Area</th>
            <th>Building</th>
            <th>Door</th>
            <th>Access</th>
            <th>Due</th>
            <th>Credit</th>
            <th class="th-actions">Actions</th>
          </tr>
          <tr class="filter-row">
            <th><input id="cu-code" type="text" placeholder="Search code…" value="${esc(filters.code || '')}" /></th>
            <th><input id="cu-name" type="text" placeholder="Search name…" value="${esc(filters.name || '')}" /></th>
            <th><input id="cu-mobile" type="text" placeholder="Search mobile…" value="${esc(filters.mobile || '')}" /></th>
            <th><input id="cu-area" type="text" placeholder="Search area…" value="${esc(filters.area || '')}" /></th>
            <th><input id="cu-building" type="text" placeholder="Search building…" value="${esc(filters.building || '')}" /></th>
            <th><input id="cu-door" type="text" placeholder="Search door…" value="${esc(filters.door || '')}" /></th>
            <th><select id="cu-access">
              <option value="">All</option>
              <option value="1" ${filters.access === '1' ? 'selected' : ''}>Enabled</option>
              <option value="0" ${filters.access === '0' ? 'selected' : ''}>Disabled</option>
            </select></th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th></th>
          </tr>
        </thead>
        <tbody>${list.map((c) => {
          const due = customerOutstandingDue(state.orders, c.id)
          return `<tr>
            <td>${esc(c.code)}</td>
            <td>${esc(c.name)}</td>
            <td>${esc(c.mobile)}</td>
            <td>${esc(c.area || '')}</td>
            <td>${esc(c.building || '')}</td>
            <td>${esc(c.door || '')}</td>
            <td>${badge(c.accessEnabled ? 'Enabled' : 'Disabled', c.accessEnabled ? 'ok' : 'danger')}</td>
            <td>${m(due)}</td>
            <td>${m(customerAvailableCredit(state.creditLedger, c.id))}</td>
            <td class="row-actions">
              <button class="btn btn-sm btn-secondary" data-action="customer-history" data-id="${c.id}">History</button>
              <button class="btn btn-sm btn-secondary" data-action="customer-edit" data-id="${c.id}">Edit</button>
              ${isAdmin ? `<button class="btn btn-sm btn-ghost" data-action="customer-pin" data-id="${c.id}">Reset PIN</button>` : ''}
            </td>
          </tr>`
        }).join('') || `<tr><td colspan="${colSpan}"><div class="empty">No matching customers</div></td></tr>`}</tbody>
      </table></div>${tableFoot(list.length, state.customers.length)}
    </div>`
}

function viewStaff(state) {
  return `${pageHead('Admin', 'Staff')}
    <button type="button" class="btn-fab btn-fab-plus" data-action="staff-new" title="Add staff" aria-label="Add staff"><span class="fab-plus">+</span></button>
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Login</th><th>Mobile</th><th>Role</th><th>Status</th><th></th></tr></thead>
      <tbody>${state.staff.map((s) => `<tr>
        <td>${esc(s.name)}</td><td>${esc(s.login)}</td><td>${esc(s.mobile)}</td>
        <td>${badge(roleLabel(s.role), 'info')}</td>
        <td>${badge(s.enabled ? 'Enabled' : 'Disabled', s.enabled ? 'ok' : 'danger')}</td>
        <td><button class="btn btn-sm btn-secondary" data-action="staff-edit" data-id="${s.id}">Edit</button></td>
      </tr>`).join('')}</tbody>
    </table></div>${tableFoot(state.staff.length, state.staff.length)}</div>`
}

function viewProcessing(state, filter = '') {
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
            <div style="margin-top:6px">${badge(channelLabel(o.channel), 'info')}</div>
          </button>`).join('') || `<div class="empty">None</div>`}
        </div>
      </div>`).join('')}
    </div>`
}

function viewAssignments(state, tab = 'pickup', selected = [], filters = {}) {
  const includes = (val, q) => String(val || '').toLowerCase().includes(String(q || '').toLowerCase())
  const custOf = (customerId) => state.customers.find((c) => c.id === customerId) || {}
  const matchCustomerFilters = (o) => {
    const c = custOf(o.customerId)
    if (filters.customer && !(includes(o.customerName, filters.customer) || includes(o.customerCode, filters.customer) || includes(c.name, filters.customer))) return false
    if (filters.mobile && !includes(c.mobile || custOf(o.customerId).mobile, filters.mobile) && !includes(c.mobile, filters.mobile)) return false
    if (filters.mobile && !includes(c.mobile, filters.mobile)) return false
    if (filters.area && !includes(c.area, filters.area)) return false
    if (filters.building && !includes(c.building, filters.building)) return false
    if (filters.door && !includes(c.door, filters.door)) return false
    if (filters.notes && !includes(c.notes, filters.notes)) return false
    return true
  }

  let pickups = state.orders
    .filter((o) => o.laundryStatus === 'Pickup Requested')
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  if (filters.date) pickups = pickups.filter((o) => (o.createdAt || '').slice(0, 10) === filters.date)
  if (filters.orderNo) pickups = pickups.filter((o) => includes(o.orderNumber, filters.orderNo))
  pickups = pickups.filter(matchCustomerFilters)
  if (filters.time) pickups = pickups.filter((o) => includes(o.preferredTime, filters.time))
  if (filters.landmark) pickups = pickups.filter((o) => includes(o.landmark, filters.landmark))
  if (filters.assign === 'unassigned') pickups = pickups.filter((o) => !o.assignedDeliveryId)
  if (filters.assign === 'assigned') pickups = pickups.filter((o) => !!o.assignedDeliveryId)

  let deliveries = state.orders
    .filter((o) => o.laundryStatus === 'Out for Delivery' || (o.laundryStatus === 'Ready' && o.channel === 'pickup'))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  if (filters.date) deliveries = deliveries.filter((o) => (o.createdAt || '').slice(0, 10) === filters.date)
  if (filters.orderNo) deliveries = deliveries.filter((o) => includes(o.orderNumber, filters.orderNo))
  deliveries = deliveries.filter(matchCustomerFilters)
  if (filters.time) deliveries = deliveries.filter((o) => includes(o.preferredTime, filters.time))
  if (filters.landmark) deliveries = deliveries.filter((o) => includes(o.landmark, filters.landmark))
  if (filters.assign === 'unassigned') deliveries = deliveries.filter((o) => !o.assignedDeliveryId)
  if (filters.assign === 'assigned') deliveries = deliveries.filter((o) => !!o.assignedDeliveryId)

  const rows = tab === 'pickup' ? pickups : deliveries
  const rowIds = rows.map((o) => o.id)
  const selectedOnPage = selected.filter((id) => rowIds.includes(id))
  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.includes(id))
  const title = tab === 'pickup' ? 'Pickup Request' : 'Delivery assignment'
  const colCount = 13
  const filterRow = `
          <tr class="filter-row">
            <th></th>
            <th><input id="asg-f-date" type="date" value="${esc(filters.date || '')}" /></th>
            <th><input id="asg-f-order" type="text" placeholder="Search order no…" value="${esc(filters.orderNo || '')}" /></th>
            <th><input id="asg-f-customer" type="text" placeholder="Search name…" value="${esc(filters.customer || '')}" /></th>
            <th><input id="asg-f-mobile" type="text" placeholder="Search mobile…" value="${esc(filters.mobile || '')}" /></th>
            <th><input id="asg-f-area" type="text" placeholder="Search area…" value="${esc(filters.area || '')}" /></th>
            <th><input id="asg-f-building" type="text" placeholder="Search building…" value="${esc(filters.building || '')}" /></th>
            <th><input id="asg-f-door" type="text" placeholder="Search door…" value="${esc(filters.door || '')}" /></th>
            <th><input id="asg-f-notes" type="text" placeholder="Search notes…" value="${esc(filters.notes || '')}" /></th>
            <th><input id="asg-f-time" type="text" placeholder="Search time…" value="${esc(filters.time || '')}" /></th>
            <th><input id="asg-f-landmark" type="text" placeholder="Search landmark…" value="${esc(filters.landmark || '')}" /></th>
            <th><select id="asg-f-assign">
              <option value="">All</option>
              <option value="unassigned" ${filters.assign === 'unassigned' ? 'selected' : ''}>Not assigned</option>
              <option value="assigned" ${filters.assign === 'assigned' ? 'selected' : ''}>Assigned</option>
            </select></th>
            <th></th>
          </tr>`
  const addFab = tab === 'pickup'
    ? `<button type="button" class="btn-fab btn-fab-plus" data-action="pickup-new" title="New pickup request" aria-label="New pickup request"><span class="fab-plus">+</span></button>`
    : ''
  const bulkBar = selectedOnPage.length
    ? `<div class="asg-bulk-bar">
        <span>${selectedOnPage.length} selected</span>
        <button type="button" class="btn btn-primary btn-sm" data-action="asg-bulk-assign">Assign agent</button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="asg-clear-selection">Clear</button>
      </div>`
    : ''

  const renderRow = (o, assignAction) => {
    const c = custOf(o.customerId)
    const d = state.staff.find((s) => s.id === o.assignedDeliveryId)
    const checked = selected.includes(o.id)
    return `<tr class="${!o.assignedDeliveryId ? 'row-highlight' : ''}${checked ? ' is-checked' : ''}">
      <td class="td-check"><input type="checkbox" data-action="asg-toggle" data-id="${o.id}" ${checked ? 'checked' : ''} /></td>
      <td>${new Date(o.createdAt).toLocaleDateString()}</td>
      <td>${esc(o.orderNumber)}</td>
      <td>${esc(o.customerName || c.name || '—')}</td>
      <td>${esc(c.mobile || '—')}</td>
      <td>${esc(c.area || '—')}</td>
      <td>${esc(c.building || '—')}</td>
      <td>${esc(c.door || '—')}</td>
      <td>${esc(c.notes || '—')}</td>
      <td>${esc(o.preferredTime || '—')}</td>
      <td>${esc(o.landmark || '—')}</td>
      <td>${d ? esc(d.name) : badge('Not assigned', 'warn')}</td>
      <td class="row-actions">
        <button type="button" class="icon-action assign" data-action="${assignAction}" data-id="${o.id}" title="Assign">Assign</button>
        <a class="icon-action view" href="#/orders/${o.id}" title="Open">Open</a>
      </td>
    </tr>`
  }

  const head = `
        <thead>
          <tr>
            <th class="th-check"><input type="checkbox" data-action="asg-toggle-all" data-ids="${esc(JSON.stringify(rowIds))}" ${allSelected ? 'checked' : ''} title="Select all" /></th>
            <th>Date</th>
            <th>Order No.</th>
            <th>Name</th>
            <th>Mobile</th>
            <th>Area</th>
            <th>Building</th>
            <th>Door</th>
            <th>Notes</th>
            <th>Preferred time</th>
            <th>Landmark</th>
            <th>Assign status</th>
            <th class="th-actions">Actions</th>
          </tr>
          ${filterRow}
        </thead>`

  return `${pageHead('Operations', title)}
    ${addFab}
    <div class="tabs">
      <button type="button" class="tab ${tab === 'pickup' ? 'active' : ''}" data-asg-tab="pickup">Pickup Request</button>
      <button type="button" class="tab ${tab === 'delivery' ? 'active' : ''}" data-asg-tab="delivery">Delivery assignment</button>
    </div>
    ${bulkBar}
    ${tab === 'pickup' ? `<div class="panel">
      <div class="table-wrap"><table class="data-table jobcard-table asg-table">
        ${head}
        <tbody>${pickups.map((o) => renderRow(o, 'pickup-assign')).join('') || `<tr><td colspan="${colCount}"><div class="empty">No pickup requests</div></td></tr>`}</tbody>
      </table></div>${tableFoot(pickups.length, state.orders.filter((o) => o.laundryStatus === 'Pickup Requested').length)}
    </div>` : `<div class="panel">
      <div class="table-wrap"><table class="data-table jobcard-table asg-table">
        ${head}
        <tbody>${deliveries.map((o) => renderRow(o, 'delivery-assign')).join('') || `<tr><td colspan="${colCount}"><div class="empty">No delivery assignments</div></td></tr>`}</tbody>
      </table></div>${tableFoot(deliveries.length, state.orders.filter((o) => o.laundryStatus === 'Out for Delivery' || (o.laundryStatus === 'Ready' && o.channel === 'pickup')).length)}
    </div>`}`
}


function viewStops(state, mode) {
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

function viewCollect(state, id, qty = {}) {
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
    <button class="btn-fab" id="col-submit" data-id="${order.id}" data-ctrl-s><span>Save + Collect${ctrlSShortcutHtml()}<small>Creates piece tags</small></span></button>`
}

function viewHandover(state, id) {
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
      ${ctrlSShortcutHtml()}<button class="btn btn-primary btn-lg" id="ho-submit" data-id="${order.id}" data-ctrl-s>Confirm Handover</button>
    </div></div>`
}

function reportDateRange(preset, customFrom, customTo) {
  const now = new Date()
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
  const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x }
  const ymd = (d) => d.toISOString().slice(0, 10)
  const dow = (d) => (d.getDay() + 6) % 7 // Mon=0
  let from = startOfDay(now)
  let to = endOfDay(now)
  const p = preset || 'Yesterday'
  if (p === 'Today') { /* already */ }
  else if (p === 'Yesterday') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
    to = endOfDay(from)
  } else if (p === 'This week') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow(now)))
  } else if (p === 'Last week') {
    const thisMon = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow(now)))
    from = startOfDay(new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 7))
    to = endOfDay(new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 1))
  } else if (p === 'This month') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1))
  } else if (p === 'Last month') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    to = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0))
  } else if (p === 'This year') {
    from = startOfDay(new Date(now.getFullYear(), 0, 1))
  } else if (p === 'Last year') {
    from = startOfDay(new Date(now.getFullYear() - 1, 0, 1))
    to = endOfDay(new Date(now.getFullYear() - 1, 11, 31))
  } else if (p === 'Custom' && customFrom && customTo) {
    from = startOfDay(new Date(customFrom))
    to = endOfDay(new Date(customTo))
  } else {
    // default Yesterday
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
    to = endOfDay(from)
  }
  return { from, to, label: `${p} · ${ymd(from)} to ${ymd(to)}`, ymdFrom: ymd(from), ymdTo: ymd(to) }
}

function viewReports(state, ui = {}) {
  const role = state.session.role
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const tab = ui.tab || (role === ROLES.CUSTOMER ? 'Sales' : 'Customers')
  const preset = ui.preset || 'Yesterday'
  const range = reportDateRange(preset, ui.customFrom, ui.customTo)
  const tabs = role === ROLES.DELIVERY
    ? ['Overview', 'Operations']
    : role === ROLES.CUSTOMER
      ? ['Sales', 'Payments']
      : ['Sales', 'Overview', 'Customers', 'Due customers', 'Operations', 'Payments', 'Calendar']
  const presets = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month', 'This year', 'Last year', 'Custom']

  let scoped = state.orders
  if (role === ROLES.DELIVERY) scoped = scoped.filter((o) => o.assignedDeliveryId === state.session.id)
  if (role === ROLES.CUSTOMER) scoped = scoped.filter((o) => o.customerId === state.session.customerId)

  const inPeriod = (at) => {
    const t = new Date(at).getTime()
    return t >= range.from.getTime() && t <= range.to.getTime()
  }
  const periodOrders = scoped.filter((o) => inPeriod(o.createdAt))

  const pillRow = (items, key, active) => `
    <div class="rpt-pills">
      ${items.map((t) => `<button type="button" class="rpt-pill ${active === t ? 'active' : ''}" data-action="rpt-${key}" data-value="${esc(t)}">${esc(t)}</button>`).join('')}
    </div>`

  const sectionHead = (eyebrow, title, hint = '') => `
    <div class="rpt-section-head">
      <div>
        <div class="rpt-eyebrow">${esc(eyebrow)}</div>
        <h2 class="rpt-title">${esc(title)}</h2>
      </div>
      ${hint ? `<div class="rpt-hint">${esc(hint)}</div>` : ''}
    </div>`

  // —— Customer-wise business (prototype screen) ——
  const customerRows = (() => {
    const map = {}
    state.customers.forEach((c) => {
      if (role === ROLES.CUSTOMER && c.id !== state.session.customerId) return
      map[c.id] = {
        id: c.id, name: c.name, code: c.code,
        orders: 0, pieces: 0, sales: 0, received: 0,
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
    // Outstanding / credit = current position (all open orders)
    scoped.forEach((o) => {
      const row = map[o.customerId]
      if (!row) return
      row.outstanding += orderDue(o)
    })
    // Also count payments in period that may be on older orders
    scoped.forEach((o) => {
      const row = map[o.customerId]
      if (!row) return
      ;(o.payments || []).forEach((p) => {
        if (!inPeriod(p.at)) return
        // avoid double-count if already on periodOrders — only add if order not in period
        if (!inPeriod(o.createdAt)) row.received += Number(p.amount) || 0
      })
    })
    return Object.values(map)
      .filter((r) => r.orders > 0 || r.outstanding > 0 || r.received > 0 || r.credit > 0)
      .sort((a, b) => b.outstanding - a.outstanding || b.sales - a.sales)
  })()

  const dueCustomerRows = customerRows.filter((r) => r.outstanding > 0.001)

  const salesBuckets = (() => {
    const buckets = {}
    periodOrders.forEach((o) => {
      const k = o.createdAt.slice(0, 10)
      if (!buckets[k]) buckets[k] = { sales: 0, orders: 0, pieces: 0 }
      buckets[k].sales += Number(o.total) || 0
      buckets[k].orders += 1
      buckets[k].pieces += (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
    })
    return Object.entries(buckets).sort((a, b) => a[0].localeCompare(b[0]))
  })()

  const paymentRows = (() => {
    const rows = []
    scoped.forEach((o) => {
      ;(o.payments || []).forEach((p) => {
        if (!inPeriod(p.at)) return
        rows.push({
          at: p.at, orderNumber: o.orderNumber, customerName: o.customerName,
          method: p.method, context: p.context, amount: Number(p.amount) || 0, by: p.actorName,
        })
      })
    })
    return rows.sort((a, b) => (a.at < b.at ? 1 : -1))
  })()

  const opsRows = (() => {
    const stages = {}
    scoped.filter((o) => o.laundryStatus !== 'Delivered').forEach((o) => {
      const s = normalizeStatus(o.laundryStatus)
      if (!stages[s]) stages[s] = { stage: s, count: 0, pieces: 0 }
      stages[s].count += 1
      stages[s].pieces += (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0)
    })
    return Object.values(stages)
  })()

  const tf = ui.tableFilters || {}
  const includes = (val, q) => String(val ?? '').toLowerCase().includes(String(q || '').toLowerCase())
  const filteredCustomerRows = customerRows.filter((r) => {
    if (tf.customer && !includes(r.name, tf.customer) && !includes(r.code, tf.customer)) return false
    if (tf.orders && !includes(r.orders, tf.orders)) return false
    if (tf.pieces && !includes(r.pieces, tf.pieces)) return false
    if (tf.sales && !includes(m(r.sales), tf.sales) && !includes(r.sales, tf.sales)) return false
    if (tf.received && !includes(m(r.received), tf.received) && !includes(r.received, tf.received)) return false
    if (tf.outstanding && !includes(m(r.outstanding), tf.outstanding) && !includes(r.outstanding, tf.outstanding)) return false
    if (tf.credit && !includes(m(r.credit), tf.credit) && !includes(r.credit, tf.credit)) return false
    if (tf.net) {
      const net = r.outstanding - r.credit
      const netLabel = net > 0.001 ? `${m(net)} due` : net < -0.001 ? `${m(Math.abs(net))} credit` : 'Settled'
      if (!includes(netLabel, tf.net) && !includes(net, tf.net)) return false
    }
    return true
  })
  const filteredDueRows = dueCustomerRows.filter((r) => {
    if (tf.dueCustomer && !includes(r.name, tf.dueCustomer) && !includes(r.code, tf.dueCustomer)) return false
    if (tf.dueOrders && !includes(r.orders, tf.dueOrders)) return false
    if (tf.dueOutstanding && !includes(m(r.outstanding), tf.dueOutstanding) && !includes(r.outstanding, tf.dueOutstanding)) return false
    if (tf.dueCredit && !includes(m(r.credit), tf.dueCredit) && !includes(r.credit, tf.dueCredit)) return false
    if (tf.dueNet) {
      const net = Math.max(0, r.outstanding - r.credit)
      if (!includes(`${m(net)} due`, tf.dueNet) && !includes(net, tf.dueNet)) return false
    }
    return true
  })
  const filteredSalesBuckets = salesBuckets.filter(([k, v]) => {
    if (tf.salesDate && !includes(k, tf.salesDate)) return false
    if (tf.salesOrders && !includes(v.orders, tf.salesOrders)) return false
    if (tf.salesPieces && !includes(v.pieces, tf.salesPieces)) return false
    if (tf.salesAmt && !includes(m(v.sales), tf.salesAmt) && !includes(v.sales, tf.salesAmt)) return false
    return true
  })
  const filteredPaymentRows = paymentRows.filter((p) => {
    if (tf.payWhen && !includes(new Date(p.at).toLocaleString(), tf.payWhen)) return false
    if (tf.payOrder && !includes(p.orderNumber, tf.payOrder)) return false
    if (tf.payCustomer && !includes(p.customerName, tf.payCustomer)) return false
    if (tf.payMethod && !includes(p.method, tf.payMethod)) return false
    if (tf.payContext && !includes(paymentContextLabel(p.context), tf.payContext) && !includes(p.context, tf.payContext)) return false
    if (tf.payBy && !includes(p.by, tf.payBy)) return false
    if (tf.payAmount && !includes(m(p.amount), tf.payAmount) && !includes(p.amount, tf.payAmount)) return false
    return true
  })
  const filteredOpsRows = opsRows.filter((r) => {
    if (tf.opsStage && !includes(stageShortLabel(r.stage), tf.opsStage) && !includes(r.stage, tf.opsStage)) return false
    if (tf.opsOrders && !includes(r.count, tf.opsOrders)) return false
    if (tf.opsPieces && !includes(r.pieces, tf.opsPieces)) return false
    return true
  })

  let body = ''
  if (tab === 'Customers') {
    body = `
      ${sectionHead('Customer position', 'Customer-wise business', 'Sales and receipts: selected period · Due and credit: current position')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr>
              <th>Customer</th><th>Orders</th><th>Pieces</th><th>Sales</th>
              <th>Received</th><th>Outstanding</th><th>Credit</th><th>Net position</th>
            </tr>
            <tr class="filter-row">
              <th><input id="rpt-f-customer" type="text" placeholder="Search customer…" value="${esc(tf.customer || '')}" /></th>
              <th><input id="rpt-f-orders" type="text" placeholder="Search…" value="${esc(tf.orders || '')}" /></th>
              <th><input id="rpt-f-pieces" type="text" placeholder="Search…" value="${esc(tf.pieces || '')}" /></th>
              <th><input id="rpt-f-sales" type="text" placeholder="Search…" value="${esc(tf.sales || '')}" /></th>
              <th><input id="rpt-f-received" type="text" placeholder="Search…" value="${esc(tf.received || '')}" /></th>
              <th><input id="rpt-f-outstanding" type="text" placeholder="Search…" value="${esc(tf.outstanding || '')}" /></th>
              <th><input id="rpt-f-credit" type="text" placeholder="Search…" value="${esc(tf.credit || '')}" /></th>
              <th><input id="rpt-f-net" type="text" placeholder="Search…" value="${esc(tf.net || '')}" /></th>
            </tr>
          </thead>
          <tbody>
            ${filteredCustomerRows.map((r) => {
              const net = r.outstanding - r.credit
              const netHtml = net > 0.001
                ? `<span class="rpt-net due">${m(net)} due</span>`
                : net < -0.001
                  ? `<span class="rpt-net credit">${m(Math.abs(net))} credit</span>`
                  : `<span class="rpt-net settled">Settled</span>`
              return `<tr>
                <td><div class="rpt-cust"><strong>${esc(r.name)}</strong><span>${esc(r.code)}</span></div></td>
                <td>${r.orders}</td><td>${r.pieces}</td>
                <td>${m(r.sales)}</td><td>${m(r.received)}</td>
                <td>${m(r.outstanding)}</td><td>${m(r.credit)}</td>
                <td>${netHtml}</td>
              </tr>`
            }).join('') || `<tr><td colspan="8"><div class="empty">No customer activity in this period</div></td></tr>`}
          </tbody>
        </table>
      </div>${tableFoot(filteredCustomerRows.length, customerRows.length)}</div>`
  } else if (tab === 'Due customers') {
    body = `
      ${sectionHead('Collections', 'Due customers', 'Current outstanding balances')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr><th>Customer</th><th>Orders open</th><th>Outstanding</th><th>Credit</th><th>Net due</th></tr>
            <tr class="filter-row">
              <th><input id="rpt-f-due-customer" type="text" placeholder="Search customer…" value="${esc(tf.dueCustomer || '')}" /></th>
              <th><input id="rpt-f-due-orders" type="text" placeholder="Search…" value="${esc(tf.dueOrders || '')}" /></th>
              <th><input id="rpt-f-due-outstanding" type="text" placeholder="Search…" value="${esc(tf.dueOutstanding || '')}" /></th>
              <th><input id="rpt-f-due-credit" type="text" placeholder="Search…" value="${esc(tf.dueCredit || '')}" /></th>
              <th><input id="rpt-f-due-net" type="text" placeholder="Search…" value="${esc(tf.dueNet || '')}" /></th>
            </tr>
          </thead>
          <tbody>
            ${filteredDueRows.map((r) => {
              const net = Math.max(0, r.outstanding - r.credit)
              return `<tr>
                <td><div class="rpt-cust"><strong>${esc(r.name)}</strong><span>${esc(r.code)}</span></div></td>
                <td>${r.orders}</td><td>${m(r.outstanding)}</td><td>${m(r.credit)}</td>
                <td><span class="rpt-net due">${m(net)} due</span></td>
              </tr>`
            }).join('') || `<tr><td colspan="5"><div class="empty">No due customers</div></td></tr>`}
          </tbody>
        </table>
      </div>${tableFoot(filteredDueRows.length, dueCustomerRows.length)}</div>`
  } else if (tab === 'Sales') {
    const maxSales = Math.max(1, ...salesBuckets.map(([, v]) => v.sales))
    body = `
      ${sectionHead('Revenue', 'Sales by day', 'Orders created in selected period')}
      <div class="kpi-grid" style="margin-bottom:14px">
        ${kpi('Period sales', m(periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)))}
        ${kpi('Orders', periodOrders.length)}
        ${kpi('Pieces', periodOrders.reduce((s, o) => s + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0))}
      </div>
      <div class="grid-2">
        <div class="panel"><div class="panel-h"><h3>Trend</h3></div><div class="panel-b">
          <div class="chart-bars">${salesBuckets.map(([k, v]) => `
            <div class="bar-col"><div class="fill" style="height:${(v.sales / maxSales) * 100}%"></div><label>${esc(k.slice(5))}</label></div>`).join('') || `<div class="empty">No sales</div>`}
          </div>
        </div></div>
        <div class="panel rpt-panel"><div class="table-wrap">
          <table class="data-table rpt-table">
            <thead>
              <tr><th>Date</th><th>Orders</th><th>Pieces</th><th>Sales</th></tr>
              <tr class="filter-row">
                <th><input id="rpt-f-sales-date" type="text" placeholder="Search date…" value="${esc(tf.salesDate || '')}" /></th>
                <th><input id="rpt-f-sales-orders" type="text" placeholder="Search…" value="${esc(tf.salesOrders || '')}" /></th>
                <th><input id="rpt-f-sales-pieces" type="text" placeholder="Search…" value="${esc(tf.salesPieces || '')}" /></th>
                <th><input id="rpt-f-sales-amt" type="text" placeholder="Search…" value="${esc(tf.salesAmt || '')}" /></th>
              </tr>
            </thead>
            <tbody>${filteredSalesBuckets.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.orders}</td><td>${v.pieces}</td><td>${m(v.sales)}</td></tr>`).join('')
              || `<tr><td colspan="4"><div class="empty">No rows</div></td></tr>`}</tbody>
          </table>
        </div></div>
      </div>`
  } else if (tab === 'Overview') {
    const sales = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const received = paymentRows.reduce((s, p) => s + p.amount, 0)
    const due = scoped.reduce((s, o) => s + orderDue(o), 0)
    body = `
      ${sectionHead('Snapshot', 'Business overview', range.label)}
      <div class="kpi-grid">
        ${kpi('Sales', m(sales), 'Period')}
        ${kpi('Receipts', m(received), 'Period')}
        ${kpi('Open orders', scoped.filter((o) => o.laundryStatus !== 'Delivered').length)}
        ${kpi('Current due', m(due), 'All open', 'danger')}
      </div>`
  } else if (tab === 'Operations') {
    body = `
      ${sectionHead('Pipeline', 'Operations by stage', 'Open orders (not filtered by period)')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr><th>Stage</th><th>Orders</th><th>Pieces</th></tr>
            <tr class="filter-row">
              <th><input id="rpt-f-ops-stage" type="text" placeholder="Search stage…" value="${esc(tf.opsStage || '')}" /></th>
              <th><input id="rpt-f-ops-orders" type="text" placeholder="Search…" value="${esc(tf.opsOrders || '')}" /></th>
              <th><input id="rpt-f-ops-pieces" type="text" placeholder="Search…" value="${esc(tf.opsPieces || '')}" /></th>
            </tr>
          </thead>
          <tbody>${filteredOpsRows.map((r) => `<tr><td>${esc(stageShortLabel(r.stage))}</td><td>${r.count}</td><td>${r.pieces}</td></tr>`).join('')
            || `<tr><td colspan="3"><div class="empty">No open work</div></td></tr>`}</tbody>
        </table>
      </div></div>`
  } else if (tab === 'Payments') {
    body = `
      ${sectionHead('Cash & cards', 'Payments in period', 'Receipts recorded in selected dates')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr><th>When</th><th>Order</th><th>Customer</th><th>Method</th><th>Context</th><th>By</th><th>Amount</th></tr>
            <tr class="filter-row">
              <th><input id="rpt-f-pay-when" type="text" placeholder="Search…" value="${esc(tf.payWhen || '')}" /></th>
              <th><input id="rpt-f-pay-order" type="text" placeholder="Search order…" value="${esc(tf.payOrder || '')}" /></th>
              <th><input id="rpt-f-pay-customer" type="text" placeholder="Search customer…" value="${esc(tf.payCustomer || '')}" /></th>
              <th><input id="rpt-f-pay-method" type="text" placeholder="Search…" value="${esc(tf.payMethod || '')}" /></th>
              <th><input id="rpt-f-pay-context" type="text" placeholder="Search…" value="${esc(tf.payContext || '')}" /></th>
              <th><input id="rpt-f-pay-by" type="text" placeholder="Search…" value="${esc(tf.payBy || '')}" /></th>
              <th><input id="rpt-f-pay-amount" type="text" placeholder="Search…" value="${esc(tf.payAmount || '')}" /></th>
            </tr>
          </thead>
          <tbody>${filteredPaymentRows.map((p) => `<tr>
            <td>${esc(new Date(p.at).toLocaleString())}</td>
            <td>${esc(p.orderNumber)}</td><td>${esc(p.customerName)}</td>
            <td>${esc(p.method)}</td><td>${esc(p.context ? paymentContextLabel(p.context) : '—')}</td><td>${esc(p.by || '—')}</td>
            <td>${m(p.amount)}</td>
          </tr>`).join('') || `<tr><td colspan="7"><div class="empty">No payments in period</div></td></tr>`}</tbody>
        </table>
      </div>${tableFoot(filteredPaymentRows.length, paymentRows.length)}</div>`
  } else if (tab === 'Calendar') {
    body = `
      ${sectionHead('Calendar', 'Daily activity', 'Orders created per day in period')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr><th>Date</th><th>Orders</th><th>Pieces</th><th>Sales</th></tr>
            <tr class="filter-row">
              <th><input id="rpt-f-cal-date" type="text" placeholder="Search date…" value="${esc(tf.salesDate || '')}" /></th>
              <th><input id="rpt-f-cal-orders" type="text" placeholder="Search…" value="${esc(tf.salesOrders || '')}" /></th>
              <th><input id="rpt-f-cal-pieces" type="text" placeholder="Search…" value="${esc(tf.salesPieces || '')}" /></th>
              <th><input id="rpt-f-cal-amt" type="text" placeholder="Search…" value="${esc(tf.salesAmt || '')}" /></th>
            </tr>
          </thead>
          <tbody>${filteredSalesBuckets.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.orders}</td><td>${v.pieces}</td><td>${m(v.sales)}</td></tr>`).join('')
            || `<tr><td colspan="4"><div class="empty">No activity</div></td></tr>`}</tbody>
        </table>
      </div>${tableFoot(filteredSalesBuckets.length, salesBuckets.length)}</div>`
  }

  const customRow = preset === 'Custom' ? `
    <div class="rpt-custom">
      <div class="field"><label>From</label><input type="date" id="rpt-from" value="${esc(ui.customFrom || range.ymdFrom)}" /></div>
      <div class="field"><label>To</label><input type="date" id="rpt-to" value="${esc(ui.customTo || range.ymdTo)}" /></div>
      <button type="button" class="btn btn-primary" data-action="rpt-custom-apply">Apply</button>
    </div>` : ''

  return `${pageHead('Reports', 'Reports',
    `<div class="rpt-head-meta"><span class="rpt-period">${esc(range.label)}</span>
      <button class="btn btn-secondary btn-sm" data-action="export" data-fmt="Excel">↓ Excel</button>
      <button class="btn btn-secondary btn-sm" data-action="export" data-fmt="PDF">↓ PDF</button>
    </div>`)}
    <div class="rpt-toolbar">
      ${pillRow(tabs, 'tab', tab)}
      ${pillRow(presets, 'preset', preset)}
      ${customRow}
    </div>
    ${body}`
}

function viewNotifications(state) {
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
        <div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(n.title)}</strong>${badge(categoryLabel(n.category), n.read ? 'muted' : 'ok')}</div>
        <div style="font-size:13px;color:var(--g360-muted);margin-top:4px">${esc(n.body)}</div>
        <div style="font-size:11px;color:var(--g360-faint);margin-top:4px">${new Date(n.at).toLocaleString()}</div>
      </button>`).join('') || `<div class="empty">No notifications</div>`}
    </div></div>`
}

function viewAccount(state) {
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
        <div style="color:var(--g360-muted)">Role: ${esc(roleLabel(state.session.role))}</div>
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
        <div style="margin-top:12px;display:flex;align-items:center;gap:8px;justify-content:flex-end">${ctrlSShortcutHtml()}<button class="btn btn-primary" data-action="save-theme" data-ctrl-s>Save theme</button></div>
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

function viewSetupBusiness(state) {
  const b = state.business
  return `${pageHead('Setup', 'Business settings')}
    <div class="panel"><div class="panel-b"><div class="form-grid">
      <div class="field span-2"><label>Organization name</label><input id="biz-name" value="${esc(b.name)}" /></div>
      <div class="field"><label>Phone</label><input id="biz-phone" value="${esc(b.phone)}" /></div>
      <div class="field span-3"><label>Billing address</label><textarea id="biz-address">${esc(b.address)}</textarea></div>
      <div class="field"><label>Currency</label><input id="biz-currency" value="${esc(b.currency)}" /></div>
      <div class="field span-2"><label>Receipt identity</label><input id="biz-receipt" value="${esc(b.receiptIdentity)}" /></div>
    </div>
    <div style="margin-top:16px;display:flex;align-items:center;gap:8px">${ctrlSShortcutHtml()}<button class="btn btn-primary" data-action="save-business" data-ctrl-s>Save</button></div>
    </div></div>`
}

function viewSetupCatalog(state, tab = 'garments') {
  const list = tab === 'garments' ? state.garments : state.services
  const catalogAddLabel = tab === 'garments' ? 'Add garment' : 'Add service'
  return `${pageHead('Setup', 'Catalogue')}
    <button type="button" class="btn-fab btn-fab-plus" data-action="catalog-add" title="${esc(catalogAddLabel)}" aria-label="${esc(catalogAddLabel)}"><span class="fab-plus">+</span></button>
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

function viewSetupRates(state) {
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

function viewSetupDiscounts(state) {
  return `${pageHead('Setup', 'Discounts')}
    <button type="button" class="btn-fab btn-fab-plus" data-action="discount-add" title="Add discount" aria-label="Add discount"><span class="fab-plus">+</span></button>
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Name</th><th>Type</th><th>Value</th><th>Status</th><th></th></tr></thead>
      <tbody>${state.discounts.map((d) => `<tr>
        <td>${esc(d.name)}</td><td>${esc(d.type)}</td><td>${d.value}${d.type==='percentage'?'%':''}</td>
        <td>${badge(d.active ? 'Active' : 'Inactive', d.active ? 'ok' : 'muted')}</td>
        <td><button class="btn btn-sm btn-ghost" data-action="discount-toggle" data-id="${d.id}">${d.active?'Deactivate':'Activate'}</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`
}

function viewSetupWorkflow(state) {
  return `${pageHead('Setup', 'Workflow settings')}
    <div class="panel"><div class="panel-b" style="display:grid;gap:14px;max-width:640px">
      <div class="alert info" style="margin:0">
        <strong>General flow (all orders):</strong>
        Requested → Collected → Received → In Progress → Ready → Out for Del. → Delivered
        <div style="margin-top:8px;font-size:12px">
          Shop / counter intake starts at <strong>Received</strong> (Requested &amp; Collected skipped).
          Processing is <strong>In Progress</strong> for any service (wash, iron, dry clean, mix).
          Direct shop collect goes <strong>Ready → Delivered</strong> (Out for Del. skipped).
          Home delivery uses <strong>Ready → Out for Del. → Delivered</strong>.
        </div>
      </div>
      <div class="field"><label>Workflow mode</label>
        <select id="wf-mode">
          <option value="general" ${state.settings.workflowMode==='general'||state.settings.workflowMode==='detailed'||state.settings.workflowMode==='quick'?'selected':''}>General (recommended)</option>
        </select></div>
      <div class="field"><label>Confirm stage change</label>
        <select id="wf-confirm">
          <option value="0" ${!state.settings.confirmStageChange?'selected':''}>OFF (default)</option>
          <option value="1" ${state.settings.confirmStageChange?'selected':''}>ON</option>
        </select></div>
      <div style="display:flex;align-items:center;gap:8px">${ctrlSShortcutHtml()}<button class="btn btn-primary" data-action="save-workflow" data-ctrl-s>Save</button></div>
    </div></div>`
}

function viewSetupSystem() {
  return `${pageHead('Setup', 'System reset')}
    <div class="panel"><div class="panel-b">
      <div class="alert warn">Clears operational demo records (orders, payments, credit ledger, notifications). Retains staff, customers/login codes, settings, catalogue, rates and discounts.</div>
      <div class="field" style="max-width:320px"><label>Type RESET to confirm</label><input id="reset-text" placeholder="RESET" /></div>
      <button class="btn btn-danger" style="margin-top:12px" data-action="reset-demo">Reset demo data</button>
    </div></div>`
}

function viewReceipts(state) {
  const mine = state.orders.filter((o) => o.customerId === state.session.customerId && o.items?.length)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const m = (n) => money(n, state.business.currency)
  return `${pageHead('Customer', 'Receipts')}
    <div class="panel"><div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th></th></tr></thead>
      <tbody>${mine.map((o) => `<tr>
        <td>${esc(o.orderNumber)}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td>
        <td>${badge(o.laundryStatus)}</td><td>${m(o.total)}</td>
        <td><button type="button" class="btn btn-sm btn-secondary" data-action="invoice-doc" data-id="${o.id}">Invoice</button></td>
      </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No receipts yet</div></td></tr>`}</tbody>
    </table></div></div>`
}

/** AED amount → words for invoice footer */
function amountInWordsAed(amount) {
  const ones = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
    'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN']
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY']
  const chunk = (n) => {
    if (n < 20) return ones[n]
    if (n < 100) return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`
    return `${ones[Math.floor(n / 100)]} HUNDRED${n % 100 ? ` ${chunk(n % 100)}` : ''}`
  }
  const n = Math.round((Number(amount) || 0) * 100)
  const fils = n % 100
  let dirhams = Math.floor(n / 100)
  if (dirhams === 0) return `DHS: ZERO AND ${chunk(fils)} FILS`
  const parts = []
  const million = Math.floor(dirhams / 1e6)
  if (million) { parts.push(`${chunk(million)} MILLION`); dirhams %= 1e6 }
  const thousand = Math.floor(dirhams / 1000)
  if (thousand) { parts.push(`${chunk(thousand)} THOUSAND`); dirhams %= 1000 }
  if (dirhams) parts.push(chunk(dirhams))
  return `DHS: ${parts.join(' ')} AND ${chunk(fils)} FILS`
}

function viewPrint(state, id, type = 'receipt') {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty">Order not found</div>`
  if (state.session.role === ROLES.CUSTOMER && order.customerId !== state.session.customerId) {
    return `<div class="alert">Access denied</div>`
  }
  const biz = state.business
  const customer = state.customers.find((c) => c.id === order.customerId)
  const driver = state.staff.find((s) => s.id === order.assignedDeliveryId)
  const due = orderDue(order)
  const paid = (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  const pieces = (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
  const invNo = `INV_${String(order.orderNumber || '').replace(/\D/g, '').padStart(6, '0') || '000000'}`
  const jobNo = order.orderNumber
  const invDate = new Date(order.createdAt).toLocaleDateString('en-GB')
  const trn = biz.trn || '104078860400003'
  const vatRate = Number(biz.vatPercent) >= 0 ? Number(biz.vatPercent) : 5
  const createdBy = state.session?.name || 'System'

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

  const items = order.items || []
  const subtotal = Number(order.subtotal) || items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
  const discountTotal = Number(order.discountAmount) || 0
  const lines = items.map((it, i) => {
    const qty = Number(it.quantity) || 0
    const rate = Number(it.unitRate) || 0
    const amount = Number(it.lineTotal) || qty * rate
    const disc = subtotal > 0 ? (amount / subtotal) * discountTotal : 0
    const taxable = Math.max(0, amount - disc)
    const vatAmt = taxable * (vatRate / 100)
    const netAmt = taxable + vatAmt
    return {
      no: i + 1,
      desc: `${it.garmentName || 'Garment'} — ${it.serviceName || 'Service'}`,
      qty, rate, amount, disc, vatPct: vatRate, vatAmt, netAmt,
    }
  })
  const sumAmount = lines.reduce((s, l) => s + l.amount, 0)
  const sumDisc = lines.reduce((s, l) => s + l.disc, 0)
  const sumVat = lines.reduce((s, l) => s + l.vatAmt, 0)
  const sumNet = lines.reduce((s, l) => s + l.netAmt, 0)
  const netRounded = Math.round(sumNet * 100) / 100
  const roundOff = Math.round((netRounded - sumNet) * 100) / 100
  const fmt = (n) => (Number(n) || 0).toFixed(2)
  const metaRow = (label, value) => `
    <div class="inv-meta-row"><span class="inv-meta-k">${esc(label)}</span><span class="inv-meta-v">${value ? esc(value) : ''}</span></div>`

  return `${pageHead('Print', 'Tax invoice', `<button class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>`)}
    <div class="inv-sheet print-sheet">
      <header class="inv-header">
        <div class="inv-brand">
          <div class="inv-logo">${esc((biz.name || 'L').charAt(0).toUpperCase())}</div>
          <div>
            <div class="inv-co">${esc(biz.receiptIdentity || biz.name)}</div>
            <div class="inv-co-sub">${esc(biz.name)}</div>
          </div>
        </div>
        <div class="inv-contact-bar">
          Tel: ${esc(biz.phone || '—')}${biz.email ? `, ${esc(biz.email)}` : ''} · ${esc(biz.address || '')}
        </div>
        <div class="inv-doc-title">TAX INVOICE</div>
        <div class="inv-trn">TRN : ${esc(trn)}</div>
      </header>

      <div class="inv-meta">
        <div class="inv-meta-col">
          ${metaRow('CUSTOMER NAME', order.customerName)}
          ${metaRow('ADDRESS', order.addressSnapshot || [customer?.building, customer?.area].filter(Boolean).join(', '))}
          ${metaRow('INVOICE NO.', invNo)}
          ${metaRow('ORDER NO.', jobNo)}
          ${metaRow('CONTACT NO.', customer?.mobile || '')}
          ${metaRow('CUSTOMER CODE', order.customerCode)}
          ${metaRow('TRN', customer?.trn || '')}
        </div>
        <div class="inv-meta-col">
          ${metaRow('DATE', invDate)}
          ${metaRow('ORDER DATE', invDate)}
          ${metaRow('CHANNEL', order.channel === 'pickup' ? 'Pickup' : 'Counter')}
          ${metaRow('STATUS', order.laundryStatus)}
          ${metaRow('PREFERRED TIME', order.preferredTime || '—')}
          ${metaRow('AREA', customer?.area || '—')}
          ${metaRow('PIECES', String(pieces))}
          ${metaRow('ASSIGNED', driver?.name || '—')}
          ${metaRow('PAYMENT', order.paymentStatus || '—')}
        </div>
      </div>

      <table class="inv-lines">
        <thead>
          <tr>
            <th>NO.</th><th>DESCRIPTION</th><th>QTY</th><th>RATE</th><th>AMOUNT</th>
            <th>DISCOUNT</th><th>VAT %</th><th>VAT AMT</th><th>NET AMT</th>
          </tr>
        </thead>
        <tbody>
          ${lines.length
            ? lines.map((l) => `<tr>
                <td class="c">${l.no}</td>
                <td>${esc(l.desc)}</td>
                <td class="r">${fmt(l.qty)}</td>
                <td class="r">${fmt(l.rate)}</td>
                <td class="r">${fmt(l.amount)}</td>
                <td class="r">${fmt(l.disc)}</td>
                <td class="c">${fmt(l.vatPct)}%</td>
                <td class="r">${fmt(l.vatAmt)}</td>
                <td class="r">${fmt(l.netAmt)}</td>
              </tr>`).join('')
            : `<tr><td colspan="9" class="c">No line items</td></tr>`}
          <tr class="inv-total-row">
            <td></td><td><strong>TOTAL</strong></td><td></td><td></td>
            <td class="r"><strong>${fmt(sumAmount)}</strong></td>
            <td class="r"><strong>${fmt(sumDisc)}</strong></td>
            <td></td>
            <td class="r"><strong>${fmt(sumVat)}</strong></td>
            <td class="r"><strong>${fmt(sumNet)}</strong></td>
          </tr>
        </tbody>
      </table>

      <div class="inv-footer-grid">
        <div class="inv-words">
          <div><strong>Amount in words:</strong> ${esc(amountInWordsAed(netRounded))}</div>
          <div class="inv-created">CREATED BY : ${esc(createdBy)}</div>
          <div class="inv-pay-note">Paid: ${esc(biz.currency)} ${fmt(paid)} · Due: ${esc(biz.currency)} ${fmt(due)}</div>
        </div>
        <div class="inv-sums">
          <div class="inv-sum-row"><span>TOTAL AMT BEFORE VAT (${esc(biz.currency)})</span><strong>${fmt(sumAmount - sumDisc)}</strong></div>
          <div class="inv-sum-row"><span>TOTAL DISCOUNT</span><strong>${fmt(sumDisc)}</strong></div>
          <div class="inv-sum-row"><span>ROUND OFF</span><strong>${fmt(roundOff)}</strong></div>
          <div class="inv-sum-row"><span>VAT AMT (${fmt(vatRate)}%)</span><strong>${fmt(sumVat)}</strong></div>
          <div class="inv-sum-row inv-sum-net"><span>NET AMT</span><strong>${fmt(netRounded)}</strong></div>
        </div>
      </div>

      <p class="inv-declare">We declare that this invoice shows the actual price of the goods / services described and that all particulars are true and correct.</p>

      <div class="inv-signs">
        <div><div class="inv-sign-line"></div><span>Customer Signature</span></div>
        <div><div class="inv-sign-line"></div><span>Staff Signature</span></div>
        <div><div class="inv-sign-line"></div><span>${esc(biz.receiptIdentity || biz.name)}</span></div>
      </div>

      <footer class="inv-foot">
        <div class="inv-foot-mark">${esc((biz.name || 'L').charAt(0).toUpperCase())}</div>
        <div class="inv-foot-text">
          <strong>${esc(biz.receiptIdentity || biz.name)}</strong>
          <span>${esc(biz.phone || '')}${biz.email ? ` · ${esc(biz.email)}` : ''}</span>
          <span>${esc(biz.address || '')}</span>
        </div>
      </footer>
    </div>`
}

function viewCustomerHistory(state, customerId) {
  const customer = state.customers.find((c) => c.id === customerId)
  if (!customer) return `<div class="empty">Customer not found</div>`
  const biz = state.business
  const cur = biz.currency || 'AED'
  const m = (n) => money(n, cur)
  const fmt = (n) => (Number(n) || 0).toFixed(2)
  const vatRate = Number(biz.vatPercent) >= 0 ? Number(biz.vatPercent) : 5
  const trn = biz.trn || '104078860400003'
  const orders = state.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const dueTotal = customerOutstandingDue(orders, customerId)
  const paidTotal = orders.reduce((s, o) => s + orderPaid(o), 0)
  const orderTotal = orders.reduce((s, o) => s + (Number(o.total) || 0), 0)
  const credit = customerAvailableCredit(state.creditLedger, customerId)
  const loc = [customer.building, customer.door ? `Door ${customer.door}` : '', customer.area, 'UAE']
    .filter(Boolean).join(', ')

  const orderCards = orders.map((o) => {
    const driver = state.staff.find((s) => s.id === o.assignedDeliveryId)
    const deliveredEv = (o.events || []).filter((e) => e.to === 'Delivered').slice(-1)[0]
    const invNo = `INV_${String(o.orderNumber || '').replace(/\D/g, '').padStart(6, '0') || '000000'}`
    const when = new Date(o.createdAt).toLocaleString('en-GB')
    const outWhen = deliveredEv?.at ? new Date(deliveredEv.at).toLocaleString('en-GB') : '—'
    const items = o.items || []
    const subtotal = Number(o.subtotal) || items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
    const discountTotal = Number(o.discountAmount) || 0
    const lines = items.map((it, i) => {
      const qty = Number(it.quantity) || 0
      const rate = Number(it.unitRate) || 0
      const amount = Number(it.lineTotal) || qty * rate
      const disc = subtotal > 0 ? (amount / subtotal) * discountTotal : 0
      const taxable = Math.max(0, amount - disc)
      const vatAmt = taxable * (vatRate / 100)
      const netAmt = taxable + vatAmt
      return { no: i + 1, garment: it.garmentName || 'Garment', service: it.serviceName || 'Service', qty, rate, amount, vatAmt, netAmt }
    })
    const meta = [
      ['Status', o.laundryStatus],
      ['Channel', channelLabel(o.channel)],
      ['Order no.', o.orderNumber],
      ['Created', when],
      ['Delivered', outWhen],
      ['Assigned', driver?.name || '—'],
      ['Payment', o.paymentStatus || '—'],
      ['Invoice', `${invNo} (${fmt(o.total)})`],
      ['Order total', m(o.total)],
      ['Due', m(orderDue(o))],
    ]
    return `<section class="cust-hist-card">
      <div class="cust-hist-card-h">Order: ${esc(o.orderNumber)} — ${esc(when)}</div>
      <div class="cust-hist-meta">
        ${meta.map(([k, v]) => `<div class="cust-hist-meta-item"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
      </div>
      <div class="cust-hist-lines-wrap">
        <table class="cust-hist-lines">
          <thead>
            <tr>
              <th colspan="8" class="cust-hist-lines-title">Garments</th>
            </tr>
            <tr>
              <th>#</th><th>Garment</th><th>Service</th><th>Qty</th><th>Rate</th><th>Amount</th><th>VAT</th><th>Net</th>
            </tr>
          </thead>
          <tbody>
            ${lines.length
              ? lines.map((l) => `<tr>
                  <td>${l.no}</td>
                  <td>${esc(l.garment)}</td>
                  <td>${esc(l.service)}</td>
                  <td class="r">${fmt(l.qty)}</td>
                  <td class="r">${fmt(l.rate)}</td>
                  <td class="r">${fmt(l.amount)}</td>
                  <td class="r">${fmt(l.vatAmt)}</td>
                  <td class="r">${fmt(l.netAmt)}</td>
                </tr>`).join('')
              : `<tr><td colspan="8" class="empty-cell">No garment lines</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>`
  }).join('') || `<div class="empty">No order history for this customer</div>`

  return `<div class="cust-hist-doc">
    <div class="cust-hist-due-bar">
      <div class="cust-hist-due-item warn">
        <span>Due against customer</span>
        <strong>${m(dueTotal)}</strong>
      </div>
      <div class="cust-hist-due-item">
        <span>Orders</span>
        <strong>${orders.length}</strong>
      </div>
      <div class="cust-hist-due-item">
        <span>Order total</span>
        <strong>${m(orderTotal)}</strong>
      </div>
      <div class="cust-hist-due-item ok">
        <span>Paid</span>
        <strong>${m(paidTotal)}</strong>
      </div>
      <div class="cust-hist-due-item">
        <span>Available credit</span>
        <strong>${m(credit)}</strong>
      </div>
    </div>

    <header class="cust-hist-header">
      <div class="cust-hist-brand">
        <div class="cust-hist-logo">${esc((biz.name || 'L').charAt(0).toUpperCase())}</div>
        <div>
          <div class="cust-hist-co">${esc(biz.receiptIdentity || biz.name)}</div>
          <div class="cust-hist-co-sub">${esc(biz.name)}</div>
        </div>
      </div>
      <div class="cust-hist-contact">
        Tel: ${esc(biz.phone || '—')}${biz.email ? `, ${esc(biz.email)}` : ''} · ${esc(biz.address || '')}
      </div>
      <div class="cust-hist-title">Customer Order History</div>
      <div class="cust-hist-trn">TRN : ${esc(trn)}</div>
    </header>

    <div class="cust-hist-summary">
      Customer: <strong>${esc(customer.name)}</strong> (${esc(customer.code)})
      · Mobile: ${esc(customer.mobile || '—')}
      · ${esc(loc || '—')}
    </div>

    <div class="cust-hist-list">${orderCards}</div>
  </div>`
}

const V = {
  viewLogin,
  viewDashboard,
  viewCustomerHome,
  viewOrders,
  viewOrderDetail,
  viewPickupAssignPage,
  viewPickupCollectPage,
  viewPickupReceivePage,
  viewInProgressPage,
  viewOutForDeliveryPage,
  viewDeliveredPage,
  viewCounterOrder,
  viewPickupRequest,
  viewCustomers,
  viewCustomerHistory,
  viewStaff,
  viewProcessing,
  viewAssignments,
  viewStops,
  viewCollect,
  viewHandover,
  viewReports,
  viewNotifications,
  viewAccount,
  viewSetupBusiness,
  viewSetupCatalog,
  viewSetupRates,
  viewSetupDiscounts,
  viewSetupWorkflow,
  viewSetupSystem,
  viewReceipts,
  viewPrint,
  viewStageMovePage,
}
