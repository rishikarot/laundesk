function viewLogin(state, error = '') {
  return `<div class="login-page">
    <form class="login-card" id="login-form">
      <div class="login-brand">
        <div class="login-mark" aria-hidden="true">L</div>
        <strong>${esc(state.business.name)}</strong>
      </div>
      <div class="login-intro">
        <h1>Welcome Back</h1>
        <p class="lead">Sign in with your login ID or mobile number and PIN.</p>
      </div>
      ${error ? `<div class="alert">${esc(error)}</div>` : ''}
      <div class="login-fields">
        <div class="field">
          <label>Login or Mobile</label>
          <input name="identifier" type="text" placeholder="e.g. manager or +971…" autocomplete="username" required />
        </div>
        <div class="field">
          <label>PIN</label>
          <div class="login-pin-wrap">
            <input name="pin" type="password" inputmode="numeric" maxlength="6" placeholder="6-digit PIN" autocomplete="current-password" required />
            <button type="button" class="icon-btn" id="toggle-pin" aria-label="Show PIN">👁</button>
          </div>
        </div>
        <button class="btn btn-primary login-submit" type="submit" data-ctrl-s>Sign In</button>
      </div>
      <div class="login-demo">
        <div class="login-demo-label">Quick Demo Access</div>
        <div class="demo-role-logins" role="group" aria-label="Demo accounts">
          <button type="button" class="demo-role-btn" data-action="demo-login" data-login="admin" data-pin="111111">
            <strong>Admin</strong><span>admin · 111111</span>
          </button>
          <button type="button" class="demo-role-btn" data-action="demo-login" data-login="manager" data-pin="222222">
            <strong>Manager</strong><span>manager · 222222</span>
          </button>
          <button type="button" class="demo-role-btn" data-action="demo-login" data-login="driver" data-pin="333333">
            <strong>Delivery</strong><span>driver · 333333</span>
          </button>
        </div>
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
    const tz = businessTimeZone(state)
    const mine = state.orders.filter((o) => o.assignedDeliveryId === uid)
    const open = mine.filter((o) => o.laundryStatus !== 'Delivered')
    const pickups = open.filter((o) => o.laundryStatus === 'Pickup Requested')
    const deliveries = open.filter((o) => ['Ready', 'Out for Delivery'].includes(o.laundryStatus))
    const inLaundry = open.filter((o) => ['Collected', 'Received', 'In Progress'].includes(o.laundryStatus))
    const dueOrders = open.filter((o) => orderDue(o) > 0.001)
    const dueAmt = dueOrders.reduce((s, o) => s + orderDue(o), 0)
    const myCash = mine.reduce((s, o) => s + (o.payments || [])
      .filter((p) => p.actorId === uid && p.method === 'Cash' && ['collect', 'handover', 'doorstep'].includes(p.context))
      .reduce((a, p) => a + (Number(p.amount) || 0), 0), 0)

    const customerOf = (o) => state.customers.find((c) => c.id === o.customerId)
    const buildingOf = (o) => {
      const c = customerOf(o)
      return (c?.building || String(o.addressSnapshot || '').split(',')[0] || 'Other').trim() || 'Other'
    }
    const stopHint = (o) => {
      const c = customerOf(o)
      const door = c?.door ? `Door ${c.door}` : ''
      return [c?.name || o.customerName, buildingOf(o), door].filter(Boolean).join(' · ')
    }

    const routeMap = {}
    ;[...pickups, ...deliveries].forEach((o) => {
      const b = buildingOf(o)
      if (!routeMap[b]) routeMap[b] = { building: b, pickups: 0, deliveries: 0, due: 0 }
      if (o.laundryStatus === 'Pickup Requested') routeMap[b].pickups += 1
      else routeMap[b].deliveries += 1
      routeMap[b].due += orderDue(o)
    })
    const routeRows = Object.values(routeMap).sort((a, b) =>
      (b.pickups + b.deliveries) - (a.pickups + a.deliveries) || a.building.localeCompare(b.building))

    const nextPickup = pickups[0]
    const nextDelivery = deliveries.find((o) => o.laundryStatus === 'Out for Delivery') || deliveries[0]

    const recent = []
    mine.forEach((o) => {
      ;(o.events || []).forEach((e) => {
        if (e.actorId !== uid) return
        recent.push({ at: e.at, title: e.to === 'Collected' ? 'Pickup collected' : e.to === 'Delivered' ? 'Handover done' : (e.to || 'Update'), order: o.orderNumber, href: `#/orders/${o.id}` })
      })
      ;(o.payments || []).forEach((p) => {
        if (p.actorId !== uid) return
        recent.push({ at: p.at, title: `Cash ${m(p.amount)}`, order: o.orderNumber, href: `#/orders/${o.id}` })
      })
    })
    recent.sort((a, b) => (a.at < b.at ? 1 : -1))
    const recentTop = recent.slice(0, 5)

    const ico = (path) => `<span class="dash-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`
    const nextCard = (kind, order) => {
      if (!order) {
        return `<div class="dd-next-card is-empty">
          <div class="dd-kicker">${kind === 'pickup' ? 'Next Pickup' : 'Next Delivery'}</div>
          <strong>None Waiting</strong>
          <span>Open ${kind === 'pickup' ? 'Pickup' : 'Delivery'} when new stops are assigned.</span>
        </div>`
      }
      const due = orderDue(order)
      const href = kind === 'pickup' ? `#/stops/pickup` : `#/stops/delivery`
      const action = kind === 'pickup' ? 'Open Pickups' : 'Open Deliveries'
      return `<a class="dd-next-card" href="${href}">
        <div class="dd-kicker">${kind === 'pickup' ? 'Next Pickup' : 'Next Delivery'}</div>
        <strong>${esc(order.orderNumber)}</strong>
        <span>${esc(stopHint(order))}</span>
        <div class="dd-next-foot">
          ${badge(stageShortLabel(order.laundryStatus))}
          <em class="${due > 0.001 ? 'is-due' : ''}">${due > 0.001 ? `Due ${m(due)}` : 'Paid'}</em>
          <span class="dd-next-cta">${action} ›</span>
        </div>
      </a>`
    }

    return `<div class="dash-overview dd-dash">
      <div class="dash-head">
        <div>
          <h1>My Work</h1>
          <p class="dash-lead">Summary of assigned stops — run pickups & deliveries from the side menu</p>
        </div>
        <button type="button" class="dash-icon-btn" data-action="dash-refresh" title="Refresh" aria-label="Refresh">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.2-5.5"/><path d="M20 4v5h-5"/></svg>
        </button>
      </div>

      <div class="dd-stat-grid">
        <a class="dd-stat is-emphasis" href="#/stops/pickup"><strong>${pickups.length}</strong><span>Pickups Ready</span></a>
        <a class="dd-stat is-emphasis" href="#/stops/delivery"><strong>${deliveries.length}</strong><span>Deliveries Ready</span></a>
        <div class="dd-stat"><strong>${inLaundry.length}</strong><span>In Laundry</span></div>
        <button type="button" class="dd-stat ${dueAmt ? 'is-due-stat' : ''}" data-action="driver-cash-hint">
          <strong>${m(dueAmt)}</strong><span>Due to collect · Cash ${myCash > 0 ? m(myCash) : '0'}</span>
        </button>
      </div>

      <div class="dd-next-grid">
        ${nextCard('pickup', nextPickup)}
        ${nextCard('delivery', nextDelivery)}
      </div>

      <div class="dd-cta-row">
        <a class="dd-cta" href="#/stops/pickup">
          ${ico('<path d="M12 3v10"/><path d="M8.5 9.5 12 13l3.5-3.5"/><path d="M5 17h14v3H5z"/>')}
          <span><strong>Pickup list</strong><em>${pickups.length} stop${pickups.length === 1 ? '' : 's'}</em></span>
          <span class="dash-chev">›</span>
        </a>
        <a class="dd-cta" href="#/stops/delivery">
          ${ico('<path d="M3 15h11V8H3v7z"/><path d="M14 11h4l3 3v1h-7v-4z"/><circle cx="7" cy="17.5" r="1.5"/><circle cx="17" cy="17.5" r="1.5"/>')}
          <span><strong>Delivery list</strong><em>${deliveries.length} stop${deliveries.length === 1 ? '' : 's'}</em></span>
          <span class="dash-chev">›</span>
        </a>
        <a class="dd-cta" href="#/reports">
          ${ico('<path d="M12 4v4"/><path d="M7 13h10"/><path d="M8.5 16.5 7 20"/><path d="M15.5 16.5 17 20"/>')}
          <span><strong>Activity</strong><em>Your timeline</em></span>
          <span class="dash-chev">›</span>
        </a>
      </div>

      <div class="dash-split">
        <div class="dash-panel">
          <div class="dash-panel-h"><h3>Route by Building</h3><span class="dd-panel-meta">${open.length} Open</span></div>
          <div class="dd-route-list">
            ${routeRows.length
              ? routeRows.map((r) => `
                <div class="dd-route-row">
                  <div class="dd-route-main">
                    <strong>${esc(r.building)}</strong>
                    <span>${[
                      r.pickups ? `${r.pickups} pickup${r.pickups === 1 ? '' : 's'}` : '',
                      r.deliveries ? `${r.deliveries} ${r.deliveries === 1 ? 'delivery' : 'deliveries'}` : '',
                    ].filter(Boolean).join(' · ')}</span>
                  </div>
                  <div class="dd-route-side">
                    ${r.due > 0.001 ? `<em class="is-due">${m(r.due)}</em>` : `<em>Paid</em>`}
                  </div>
                </div>`).join('')
              : `<div class="dd-empty">No open pickup or delivery stops.</div>`}
          </div>
        </div>
        <div class="dash-panel">
          <div class="dash-panel-h"><h3>Recent Activity</h3><a class="btn btn-secondary btn-sm" href="#/reports">View All</a></div>
          <div class="dd-recent-list">
            ${recentTop.length
              ? recentTop.map((x) => `
                <a class="dd-recent-row" href="${esc(x.href)}">
                  <strong>${esc(x.title)}</strong>
                  <span>${esc(x.order)} · ${esc(formatDateTime(x.at, tz))}</span>
                </a>`).join('')
              : `<div class="dd-empty">No activity yet.</div>`}
          </div>
        </div>
      </div>
    </div>`
  }

  const activeOrders = state.orders.filter((o) => o.laundryStatus !== 'Delivered')
  const outstandingTotal = state.orders.reduce((s, o) => s + orderDue(o), 0)
  const paymentsCollected = state.orders.reduce(
    (s, o) => s + (o.payments || []).reduce((a, p) => a + (Number(p.amount) || 0), 0),
    0,
  )
  const customerCredit = state.customers.reduce(
    (s, c) => s + Math.max(0, customerAvailableCredit(state.creditLedger, c.id)),
    0,
  )
  const deliveryCash = state.orders.reduce(
    (s, o) => s + (o.payments || [])
      .filter((p) => ['doorstep', 'handover', 'collect'].includes(p.context) || (p.method === 'Cash' && ['doorstep', 'handover'].includes(p.context)))
      .reduce((a, p) => a + (Number(p.amount) || 0), 0),
    0,
  )

  const unassignedPickups = state.orders.filter((o) => o.laundryStatus === 'Pickup Requested' && !o.assignedDeliveryId).length
  const assignedStops = state.orders.filter((o) => o.assignedDeliveryId && ['Pickup Requested', 'Ready', 'Out for Delivery'].includes(o.laundryStatus)).length
  const dueCustomers = state.customers
    .map((c) => ({ id: c.id, due: customerOutstandingDue(state.orders, c.id) }))
    .filter((c) => c.due > 0)
  const dueCustomerCount = dueCustomers.length
  const dueCustomerAmt = dueCustomers.reduce((s, c) => s + c.due, 0)

  const countStage = (status) => {
    if (status === 'Out for Delivery') {
      return state.orders.filter((o) => o.laundryStatus === 'Out for Delivery' || o.laundryStatus === 'Ready').length
    }
    return state.orders.filter((o) => o.laundryStatus === status).length
  }
  const stageRows = [
    { key: 'active', label: 'All active', count: activeOrders.length, stage: 'active' },
    ...getStages()
      .filter((stage) => stage !== 'Ready')
      .map((stage) => ({
        key: stage,
        label: stageShortLabel(stage),
        count: countStage(stage),
        stage,
      })),
  ]
  const hideStages = !!ui.dashHideStages
  const roleTitle = role === ROLES.ADMIN ? 'Super Admin' : roleLabel(role)

  const icon = (path) => `<span class="dash-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`

  return `<div class="dash-overview">
    <div class="dash-head">
      <div>
        <h1>Overview</h1>
        <p class="dash-lead">Current Business Position</p>
      </div>
      <div class="dash-role">${esc(roleTitle)}</div>
    </div>

    <div class="dash-kpi-row">
      <div class="dash-kpi"><span>Active Orders</span><strong>${activeOrders.length}</strong></div>
      <div class="dash-kpi ${outstandingTotal ? 'is-danger' : ''}"><span>Outstanding</span><strong>${m(outstandingTotal)}</strong></div>
      <div class="dash-kpi"><span>Payments Collected</span><strong>${m(paymentsCollected)}</strong></div>
      <div class="dash-kpi"><span>Customer Credit</span><strong>${m(customerCredit)}</strong></div>
      <div class="dash-kpi"><span>Delivery Cash</span><strong>${m(deliveryCash)}</strong></div>
    </div>

    <div class="dash-panel dash-quick">
      <div class="dash-panel-h"><h3>Quick Actions</h3></div>
      <div class="dash-quick-grid">
        <a class="dash-quick-btn" href="#/orders/new-counter">${icon('<path d="M8 6h11M8 12h11M8 18h8"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>')} Counter Order</a>
        <a class="dash-quick-btn" href="#/orders/pickup-request">${icon('<rect x="3" y="7" width="13" height="10" rx="1.5"/><path d="M16 10h3l2 3v4h-5"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/>')} Pickup Request</a>
        <button type="button" class="dash-quick-btn" data-action="receive-payment">${icon('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>')} Receive Payment</button>
        <a class="dash-quick-btn" href="#/customers/new">${icon('<circle cx="12" cy="8" r="3.5"/><path d="M5 19c1.5-3.2 4-4.8 7-4.8s5.5 1.6 7 4.8"/>')} Add Customer</a>
      </div>
    </div>

    <div class="dash-split">
      <div class="dash-panel">
        <div class="dash-panel-h">
          <h3>Needs Attention</h3>
          <button type="button" class="dash-icon-btn" data-action="dash-refresh" title="Refresh" aria-label="Refresh">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.2-5.5"/><path d="M20 4v5h-5"/></svg>
          </button>
        </div>
        <div class="dash-attn-list">
          <a class="dash-attn-row" href="#/assignments">
            ${icon('<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>')}
            <span class="dash-attn-copy"><strong>Unassigned Pickups</strong></span>
            ${unassignedPickups ? `<span class="dash-count">${unassignedPickups}</span>` : ''}
            <span class="dash-chev">›</span>
          </a>
          <a class="dash-attn-row" href="#/assignments">
            ${icon('<path d="M4 7h12v10H4z"/><path d="M16 10h3l2 2v5h-5"/><circle cx="7" cy="18.5" r="1.5"/><circle cx="17" cy="18.5" r="1.5"/>')}
            <span class="dash-attn-copy"><strong>Delivery Assigned</strong></span>
            ${assignedStops ? `<span class="dash-count">${assignedStops}</span>` : ''}
            <span class="dash-chev">›</span>
          </a>
          <a class="dash-attn-row" href="#/customers">
            ${icon('<circle cx="12" cy="8" r="3.5"/><path d="M5 19c1.5-3.2 4-4.8 7-4.8s5.5 1.6 7 4.8"/>')}
            <span class="dash-attn-copy">
              <strong>Due Customers</strong>
              <em>${m(dueCustomerAmt)}</em>
            </span>
            ${dueCustomerCount ? `<span class="dash-count is-danger">${dueCustomerCount}</span>` : ''}
            <span class="dash-chev">›</span>
          </a>
        </div>
      </div>

      <div class="dash-panel">
        <div class="dash-panel-h">
          <h3>Work by Stage</h3>
          <button type="button" class="dash-stage-toggle" data-action="dash-toggle-stages">
            ${hideStages ? 'Show Stages' : 'Hide Stages'} · ${activeOrders.length} Active
          </button>
        </div>
        ${hideStages ? '' : `<div class="dash-stage-list">
          ${stageRows.map((row, i) => `
            <button type="button" class="dash-stage-row ${i === 0 ? 'is-active' : ''}" data-action="dash-stage" data-stage="${esc(row.stage)}">
              <span>${esc(row.label)}</span>
              <strong>${row.count}</strong>
            </button>`).join('')}
        </div>`}
      </div>
    </div>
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
  return `${pageHead('Customer Portal', `Hello, ${esc(state.session.name.split(' ')[0])}`,
    `<a class="btn btn-primary" href="#/orders/pickup-request">Request Pickup</a>`)}
    <div class="kpi-grid">
      ${kpi('Active Orders', active.length, '', active.length ? 'warn' : '')}
      ${kpi('Total Orders', mine.length)}
      ${kpi('Amount Due', m(due), '', due ? 'danger' : 'ok')}
      ${kpi('Available Credit', m(credit), '', 'ok')}
    </div>
    ${latest ? `<div class="panel" style="margin-bottom:14px"><div class="panel-h"><h3>Latest Order</h3></div>
      <div class="panel-b" style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div><div style="font-weight:700">${esc(latest.orderNumber)}</div>
        <div style="color:var(--g360-muted);font-size:13px">${formatDateTime(latest.createdAt, businessTimeZone(state))}</div></div>
        <div style="display:flex;gap:8px;align-items:center">
          ${badge(latest.laundryStatus)} ${badge(latest.paymentStatus)}
          <a class="btn btn-sm btn-secondary" href="#/orders/${latest.id}">View</a>
        </div>
      </div></div>` : ''}
    <div class="panel"><div class="panel-h"><h3>My Active Orders</h3></div>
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
  if (filters.activeOnly) list = list.filter((o) => o.laundryStatus !== 'Delivered')
  else if (filters.stage === 'Out for Delivery') {
    list = list.filter((o) => o.laundryStatus === 'Out for Delivery' || o.laundryStatus === 'Ready')
  } else if (filters.stage) list = list.filter((o) => o.laundryStatus === filters.stage)
  if (filters.pay) list = list.filter((o) => o.paymentStatus === filters.pay)
  list = [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const stages = getStages().filter((s) => s !== 'Ready')
  const fab = !isCustomer
    ? `<a class="btn-fab btn-fab-plus" href="#/orders/new-counter" title="Counter Order" aria-label="New counter order"><span class="fab-plus">+</span></a>`
    : ''
  const colSpan = 9
  const stageFilterLabel = filters.activeOnly
    ? 'All active'
    : (filters.stage ? stageShortLabel(filters.stage) : '')
  const stageSummary = stageFilterLabel
    ? `<div class="ord-stage-summary">
        <span>Stage filter</span>
        <strong>${esc(stageFilterLabel)}</strong>
        <em>${list.length} order${list.length === 1 ? '' : 's'}</em>
      </div>`
    : ''
  const viewToggle = `<div class="ord-view-toggle" role="group" aria-label="Orders table view">
      <button type="button" class="ord-view-btn ${viewMode === 'standard' ? 'active' : ''}" data-action="orders-view" data-mode="standard">Standard</button>
      <button type="button" class="ord-view-btn ${isProgress ? 'active' : ''}" data-action="orders-view" data-mode="progress">Progress</button>
      <button type="button" class="ord-view-btn ${isModern ? 'active' : ''}" data-action="orders-view" data-mode="modern">Modern</button>
    </div>`
  const stageOptions = `
        <option value="">All stages</option>
        ${stages.map((s) => `<option value="${esc(s)}" ${filters.stage === s ? 'selected' : ''}>${esc(stageShortLabel(s))}</option>`).join('')}`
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
      <select id="f-stage">${stageOptions}</select>`

  if (isModern) {
    return `${pageHead('Orders', isCustomer ? 'My Orders' : 'Orders', viewToggle)}
      ${fab}
      ${stageSummary}
      <div class="modern-orders-panel">
        <div class="modern-filters">${filterFields}</div>
        <div class="modern-orders-list">
          ${list.map((o) => orderModernCardHtml(o, mode, { canAdvance, openDrawer: canAdvance, moneyFn: m, timeZone: businessTimeZone(state) })).join('')
            || `<div class="empty">No matching orders</div>`}
        </div>
      </div>`
  }

  const progressCol = isProgress ? 'Progress (click to view)' : 'Actions — stage flow'
  return `${pageHead('Orders', isCustomer ? 'My Orders' : 'Orders', viewToggle)}
    ${fab}
    ${stageSummary}
    <div class="panel">
      <div class="table-wrap"><table class="data-table orders-flow-table orders-freeze-table ${isProgress ? 'orders-progress-table' : ''}">
      <thead>
        <tr>
          <th class="col-freeze">${esc(progressCol)}</th>
          <th>Order</th>
          <th>Created</th><th>Customer</th><th>Channel</th><th>Payment</th>
          <th>Total</th><th>Due</th><th></th>
        </tr>
        <tr class="filter-row">
          <th class="col-freeze"><select id="f-stage">${stageOptions}</select></th>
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
          <th><input id="f-total" type="text" placeholder="—" disabled /></th>
          <th><input id="f-due" type="text" placeholder="—" disabled /></th>
          <th></th>
        </tr>
      </thead>
      <tbody>${list.map((o) => {
        const mid = isProgress
          ? `<td class="td-progress col-freeze">${orderProgressCellHtml(o, mode)}</td>`
          : `<td class="td-flow col-freeze">${orderFlowHtml(o, mode, { canAdvance, openDrawer: canAdvance })}</td>`
        return `<tr>
          ${mid}
          <td><a class="ord-no" href="#/orders/${o.id}">${esc(o.orderNumber)}</a></td>
          <td>${formatDate(o.createdAt, businessTimeZone(state))}</td>
          <td>${esc(o.customerName)}</td>
          <td>${badge(channelLabel(o.channel), 'info')}</td>
          <td>${badge(o.paymentStatus)}</td>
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

  return `${pageHead('Pickup', 'Pickup Assignment')}
    <div class="panel" style="margin-bottom:14px"><div class="panel-b">
      <div class="g360-meta-row" style="margin:0">
        <div class="field"><label>Order no.</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(order.orderNumber)}" readonly tabindex="-1" /></div>
        <div class="field"><label>Requested Date</label>
          <input class="g360-meta-input g360-meta-ro" value="${esc(formatDateTime(requestedAt, businessTimeZone(state)))}" readonly tabindex="-1" /></div>
        <div class="field"><label>Status <span class="req">*</span></label>
          <select id="pa-status" class="g360-meta-input">
            <option value="Pickup Requested" selected>Requested</option>
          </select>
        </div>
      </div>
    </div></div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer Details</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer Name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer Code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Building</label><div>${esc(customer?.building || '—')}</div></div>
          <div class="detail-item"><label>Door</label><div>${esc(customer?.door || '—')}</div></div>
          <div class="detail-item"><label>Preferred Time</label><div>${esc(order.preferredTime || '—')}</div></div>
          <div class="detail-item"><label>Landmark</label><div>${esc(order.landmark || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
          <div class="detail-item span-2"><label>Instructions</label><div>${esc(order.notes || '—')}</div></div>
          <div class="detail-item"><label>Requested By</label><div>${esc(reqEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Channel</label><div>${badge(channelLabel('pickup'), 'info')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Assign Pickup Person</h3>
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
      <div class="panel-h"><h3>Garments &amp; Process</h3></div>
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
    <button type="button" class="btn-fab" id="pa-save" data-id="${order.id}" data-ctrl-s>Save</button>`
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
  const asOf = todayYmd(businessTimeZone(state))
  const cur = state.business.currency
  const m = (n) => money(n, cur)

  const customerBlock = `
    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Customer &amp; Request Details</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer Name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer Code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Building</label><div>${esc(customer?.building || '—')}</div></div>
          <div class="detail-item"><label>Door</label><div>${esc(customer?.door || '—')}</div></div>
          <div class="detail-item"><label>Preferred Time</label><div>${esc(order.preferredTime || '—')}</div></div>
          <div class="detail-item"><label>Landmark</label><div>${esc(order.landmark || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
          <div class="detail-item span-2"><label>Instructions</label><div>${esc(order.notes || '—')}</div></div>
          <div class="detail-item"><label>Requested By</label><div>${esc(reqEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Requested At</label><div>${esc(formatDateTime(reqEv?.at || order.createdAt, businessTimeZone(state)))}</div></div>
          ${collectDone ? `
          <div class="detail-item"><label>Collected By</label><div>${esc(colEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Collected At</label><div>${esc(colEv?.at ? formatDateTime(colEv.at, businessTimeZone(state)) : '—')}</div></div>` : ''}
        </div>
      </div>
    </div>`

  if (collectDone) {
    const items = order.items || []
    const pieces = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
    const sumAmount = items.reduce((s, it) => s + (Number(it.lineTotal) || 0), 0)
    return `${pageHead('Pickup', 'Collected — Collection Report')}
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
        <div class="panel-h"><h3>Collected Items</h3>${badge('Verified', 'ok')}</div>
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

  return `${pageHead('Pickup', 'Collected — Capture Items')}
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
      <div class="panel-h"><h3>Garments &amp; Process</h3></div>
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
        <div class="field"><label>Amount Now</label><input id="pc-pay" type="number" min="0" step="0.01" /></div>
        <div class="field"><label>Method</label><select id="pc-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select></div>
      </div>
    </div>
    <button type="button" class="btn-fab" id="pc-save" data-id="${order.id}" data-ctrl-s>Save</button>`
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
      <div class="panel-h"><h3>Customer &amp; Collection</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer Name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer Code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Collected By</label><div>${esc(colEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Collected At</label><div>${esc(colEv?.at ? formatDateTime(colEv.at, businessTimeZone(state)) : '—')}</div></div>
          ${alreadyReceived ? `
          <div class="detail-item"><label>Received By</label><div>${esc(recvEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received At</label><div>${esc(recvEv?.at ? formatDateTime(recvEv.at, businessTimeZone(state)) : '—')}</div></div>` : ''}
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Verify Captured Items</h3>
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
          ? `<div class="detail-item"><label>Receive Remark</label><div>${esc(recvEv?.note || '—')}</div></div>`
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
      : `<button type="button" class="btn-fab" id="prcv-save" data-id="${order.id}" data-ctrl-s ${items.length ? '' : 'disabled'}>Save</button>`}`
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
    <div class="panel-h"><h3>Collect Payment</h3>${badge(order.paymentStatus || 'Unpaid')}</div>
    <div class="panel-b">
      <div class="detail-grid" style="margin-bottom:12px">
        <div class="detail-item"><label>Order Total</label><div>${m(order.total)}</div></div>
        <div class="detail-item"><label>Paid So Far</label><div>${m(paid)}</div></div>
        <div class="detail-item"><label>Amount Due</label><div><strong>${m(due)}</strong></div></div>
      </div>
      ${collectBtn
        ? `<button type="button" class="btn btn-primary" data-action="pay" data-id="${order.id}" data-due="${due}">Collect Payment</button>
           <p style="margin:8px 0 0;font-size:12px;color:var(--g360-muted)">${esc(contextHint)}</p>`
        : `<div class="form-grid" style="grid-template-columns:1fr 1fr">
            <div class="field"><label>Amount Now</label>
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
      <div class="panel-h"><h3>Customer &amp; Order</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Customer Name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer Code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item"><label>Received By</label><div>${esc(recvEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received At</label><div>${esc(recvEv?.at ? formatDateTime(recvEv.at, businessTimeZone(state)) : '—')}</div></div>
          ${progEv ? `<div class="detail-item"><label>In Progress By</label><div>${esc(progEv.actorName || '—')}</div></div>
          <div class="detail-item"><label>In Progress At</label><div>${esc(progEv.at ? formatDateTime(progEv.at, businessTimeZone(state)) : '—')}</div></div>` : ''}
          ${outEv ? `<div class="detail-item"><label>Out for Delivery By</label><div>${esc(outEv.actorName || '—')}</div></div>
          <div class="detail-item"><label>Out for Delivery At</label><div>${esc(outEv.at ? formatDateTime(outEv.at, businessTimeZone(state)) : '—')}</div></div>` : ''}
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Captured Items</h3>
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
          ? `<div class="detail-item"><label>Last Remark</label><div>${esc(stageEv?.note || '—')}</div></div>`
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
      : `<button type="button" class="btn-fab" id="${saveId}" data-id="${order.id}" data-target="${esc(targetStage || '')}" data-ctrl-s title="${esc(submitLabel)}">Save</button>`}`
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
  const fmt = (at) => (at ? formatDateTime(at, businessTimeZone(state)) : '—')

  return `${pageHead('Order', 'Delivered — Delivery Report', `
      <button type="button" class="btn btn-primary" data-action="invoice-doc" data-id="${order.id}">Download Invoice</button>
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
          <div class="detail-item"><label>Customer Name</label><div>${esc(order.customerName)}</div></div>
          <div class="detail-item"><label>Customer Code</label><div>${esc(order.customerCode)}</div></div>
          <div class="detail-item"><label>Mobile</label><div>${esc(customer?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Area</label><div>${esc(customer?.area || '—')}</div></div>
          <div class="detail-item span-2"><label>Address</label><div>${esc(order.addressSnapshot || '—')}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Delivery Details &amp; Time</h3></div>
      <div class="panel-b">
        <div class="detail-grid">
          <div class="detail-item"><label>Delivered By</label><div>${esc(delEv?.actorName || driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Delivered At</label><div>${esc(fmt(delEv?.at))}</div></div>
          <div class="detail-item"><label>Assigned Driver</label><div>${esc(driver?.name || '—')}</div></div>
          <div class="detail-item"><label>Driver Mobile</label><div>${esc(driver?.mobile || '—')}</div></div>
          <div class="detail-item"><label>Out for Delivery At</label><div>${esc(fmt(outEv?.at))}</div></div>
          <div class="detail-item"><label>Out for Delivery By</label><div>${esc(outEv?.actorName || '—')}</div></div>
          <div class="detail-item"><label>Received at Shop</label><div>${esc(fmt(recvEv?.at))}</div></div>
          <div class="detail-item"><label>Collected At</label><div>${esc(fmt(colEv?.at))}</div></div>
          <div class="detail-item span-2"><label>Delivery Note</label><div>${esc(delEv?.note || '—')}</div></div>
          <div class="detail-item"><label>Order Created</label><div>${esc(fmt(order.createdAt))}</div></div>
          <div class="detail-item"><label>Payment Status</label><div>${badge(order.paymentStatus)}</div></div>
        </div>
      </div>
    </div>

    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Delivered Items</h3>${badge(`${pieces} pcs`, 'ok')}</div>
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
        <button type="button" class="btn btn-primary" data-action="invoice-doc" data-id="${order.id}">Download Invoice</button>
        <button type="button" class="btn btn-secondary" data-action="invoice-doc" data-id="${order.id}">Open Receipt / Print PDF</button>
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

  return `${pageHead('Order Detail', esc(order.orderNumber), `
      <button type="button" class="btn btn-secondary" data-action="invoice-doc" data-id="${order.id}">Invoice</button>
      <a class="btn btn-secondary" href="#/print/${order.id}?type=tags">Tags</a>
      ${waLink ? `<a class="btn btn-secondary" href="${waLink}" target="_blank" rel="noreferrer">WhatsApp</a>`
        : `<button class="btn btn-secondary" data-copy-wa="${waText}">Copy WhatsApp</button>`}
    `)}
    <div class="panel" style="margin-bottom:14px">
      <div class="panel-h"><h3>Stage Flow</h3><span style="font-size:12px;color:var(--g360-muted)">${esc(order.laundryStatus)} · ${esc(state.settings.workflowMode)} Mode</span></div>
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
          <button class="btn btn-primary btn-sm" data-action="pay" data-id="${order.id}" data-due="${due}">Record Payment</button>
          ${credit > 0 && due > 0 ? `<button class="btn btn-secondary btn-sm" data-action="apply-credit" data-id="${order.id}" data-amt="${Math.min(credit, due)}">Apply Credit (${m(Math.min(credit, due))})</button>` : ''}
          ${order.channel === 'counter' && order.laundryStatus === 'Ready' ? `<button class="btn btn-secondary btn-sm" data-action="stage" data-id="${order.id}" data-stage="Delivered">Hand to Customer</button>` : ''}
        </div>` : ''}
      </div></div>
    </div>
    <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Line Items</h3></div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Garment</th><th>Service</th><th>Qty</th><th>Unit</th><th>Line</th></tr></thead>
        <tbody>${(order.items || []).map((it) => `<tr>
          <td>${esc(it.garmentName)}</td><td>${esc(it.serviceName)}</td><td>${it.quantity}</td>
          <td>${m(it.unitRate)}</td><td>${m(it.lineTotal)}</td>
        </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No garments captured yet</div></td></tr>`}</tbody>
      </table></div>
    </div>
    ${canOps && next.length ? `<div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Progress Stage</h3></div>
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
          <div class="when">${formatDateTime(e.at, businessTimeZone(state))}</div>
        </li>`).join('')}</ul>
      </div></div>
      <div class="panel"><div class="panel-h"><h3>Payments</h3></div><div class="panel-b">
        ${(order.payments || []).length ? `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>When</th><th>Method</th><th>Context</th><th>Amount</th></tr></thead>
          <tbody>${order.payments.map((p) => `<tr>
            <td>${formatDateTime(p.at, businessTimeZone(state))}</td><td>${esc(p.method)}</td><td>${esc(paymentContextLabel(p.context))}</td><td>${m(p.amount)}</td>
          </tr>`).join('')}</tbody></table></div>` : `<div class="empty">No payments yet</div>`}
      </div></div>
    </div>`
}

function viewCounterOrder(state, lines = [], form = {}) {
  const garments = state.garments.filter((g) => g.active)
  const services = state.services.filter((s) => s.active)
  const asOf = todayYmd(businessTimeZone(state))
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
        <div class="field"><label>Amount Now</label><input id="co-pay" type="number" min="0" step="0.01" value="${esc(form.pay || '')}" /></div>
        <div class="field"><label>Method</label><select id="co-method">${PAYMENT_METHODS.map((x) => `<option ${form.method === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      </div>
    </div></div>
    <button class="btn-fab" id="co-submit" data-ctrl-s>Save</button>`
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
        <div class="field"><label>Preferred Date & Time</label><input id="pr-datetime" type="datetime-local" value="${esc((() => { const d = new Date(); d.setHours(17, 0, 0, 0); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` })())}" /></div>
        <div class="field span-2"><label>Building / Door</label><input id="pr-addr" readonly value="${isCustomer ? esc((() => { const c = state.customers.find((x) => x.id === state.session.customerId); return c ? `${c.building}, Door ${c.door}, ${c.area}` : '' })()) : ''}" placeholder="Select customer" /></div>
        <div class="field"><label>Landmark</label><input id="pr-landmark" /></div>
        <div class="field span-2"><label>Instructions</label><textarea id="pr-notes"></textarea></div>
        ${!isCustomer ? `<div class="field"><label>Assign Delivery (Optional)</label>
          <select id="pr-driver"><option value="">Unassigned</option>
            ${drivers.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}
          </select></div>` : ''}
      </div>
    </div></div>
    <button class="btn-fab" id="pr-submit" data-ctrl-s>Save</button>`
}

function viewCustomers(state, filters = {}) {
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const ico = customerActionIcons()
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
          const canPay = due > 0.001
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
              <div class="cust-actions" role="group" aria-label="Customer actions">
                <button type="button" class="cust-act cust-act-pay" data-action="customer-payment" data-id="${c.id}" title="${canPay ? 'Receive payment' : 'No outstanding due'}" ${canPay ? '' : 'disabled'}>
                  ${ico.pay}<span>Pay</span>
                </button>
                <button type="button" class="cust-act cust-act-history" data-action="customer-history" data-id="${c.id}" title="Order history">
                  ${ico.history}<span>History</span>
                </button>
                <button type="button" class="cust-act cust-act-edit" data-action="customer-edit" data-id="${c.id}" title="Edit customer">
                  ${ico.edit}<span>Edit</span>
                </button>
              </div>
            </td>
          </tr>`
        }).join('') || `<tr><td colspan="${colSpan}"><div class="empty">No matching customers</div></td></tr>`}</tbody>
      </table></div>${tableFoot(list.length, state.customers.length)}
    </div>`
}

function viewStaff(state, uiState = {}) {
  const filters = uiState.staffFilters || {}
  const nameQ = String(filters.name || '').trim().toLowerCase()
  const loginQ = String(filters.login || '').trim().toLowerCase()
  const mobileQ = String(filters.mobile || '').trim().toLowerCase()
  const roleQ = filters.role || ''
  const statusQ = filters.status || ''
  const ico = catalogActionIcons()
  const list = [...state.staff].filter((s) => {
    if (nameQ && !String(s.name || '').toLowerCase().includes(nameQ)) return false
    if (loginQ && !String(s.login || '').toLowerCase().includes(loginQ)) return false
    if (mobileQ && !String(s.mobile || '').toLowerCase().includes(mobileQ)) return false
    if (roleQ && s.role !== roleQ) return false
    if (statusQ === 'enabled' && !s.enabled) return false
    if (statusQ === 'disabled' && s.enabled) return false
    return true
  })
  const actions = (s) => `
    <div class="cat-actions">
      <button type="button" class="icon-action cat-edit" data-action="staff-edit" data-id="${esc(s.id)}" title="Edit">${ico.edit}</button>
      <button type="button" class="icon-action ${s.enabled ? 'cat-disable' : 'cat-enable'}" data-action="staff-toggle" data-id="${esc(s.id)}" title="${s.enabled ? 'Disable' : 'Enable'}">${s.enabled ? ico.disable : ico.enable}</button>
      <button type="button" class="icon-action cat-delete" data-action="staff-delete" data-id="${esc(s.id)}" title="Delete">${ico.del}</button>
    </div>`
  return `${pageHead('Admin', 'Staff')}
    <button type="button" class="btn-fab btn-fab-plus" data-action="staff-new" title="Add staff" aria-label="Add staff"><span class="fab-plus">+</span></button>
    <div class="panel cat-panel"><div class="table-wrap"><table class="data-table cat-table">
      <thead>
        <tr>
          <th>Name</th><th>Login</th><th>Mobile</th><th>Role</th><th>Status</th>
          <th class="th-actions">Actions</th>
        </tr>
        <tr class="filter-row">
          <th><input id="staff-f-name" type="text" placeholder="Search name…" value="${esc(filters.name || '')}" /></th>
          <th><input id="staff-f-login" type="text" placeholder="Search login…" value="${esc(filters.login || '')}" /></th>
          <th><input id="staff-f-mobile" type="text" placeholder="Search mobile…" value="${esc(filters.mobile || '')}" /></th>
          <th>
            <select id="staff-f-role">
              <option value="">All roles</option>
              <option value="admin" ${roleQ === 'admin' ? 'selected' : ''}>Admin</option>
              <option value="manager" ${roleQ === 'manager' ? 'selected' : ''}>Manager</option>
              <option value="delivery" ${roleQ === 'delivery' ? 'selected' : ''}>Delivery</option>
            </select>
          </th>
          <th>
            <select id="staff-f-status">
              <option value="">All statuses</option>
              <option value="enabled" ${statusQ === 'enabled' ? 'selected' : ''}>Enabled</option>
              <option value="disabled" ${statusQ === 'disabled' ? 'selected' : ''}>Disabled</option>
            </select>
          </th>
          <th class="th-actions">
            <button type="button" class="icon-action cat-clear" data-action="staff-clear-filters" title="Clear filters">✕</button>
          </th>
        </tr>
      </thead>
      <tbody>${list.map((s) => `<tr class="${s.enabled ? '' : 'is-inactive'}">
        <td><strong class="cat-name">${esc(s.name)}</strong></td>
        <td>${esc(s.login)}</td>
        <td>${esc(s.mobile || '—')}</td>
        <td>${badge(roleLabel(s.role), 'info')}</td>
        <td>${badge(s.enabled ? 'Enabled' : 'Disabled', s.enabled ? 'ok' : 'muted')}</td>
        <td class="row-actions">${actions(s)}</td>
      </tr>`).join('') || `<tr><td colspan="6"><div class="empty">No matching staff</div></td></tr>`}</tbody>
    </table></div>${tableFoot(list.length, state.staff.length)}</div>`
}

function viewProcessing(state, filter = '') {
  const stages = getStages(state.settings.workflowMode).filter((s) => !['Pickup Requested', 'Delivered'].includes(s))
  let orders = state.orders.filter((o) => o.laundryStatus !== 'Delivered' && o.laundryStatus !== 'Pickup Requested')
  if (filter) orders = orders.filter((o) => o.laundryStatus === filter)
  const grouped = {}
  stages.forEach((s) => { grouped[s] = [] })
  orders.forEach((o) => { if (!grouped[o.laundryStatus]) grouped[o.laundryStatus] = []; grouped[o.laundryStatus].push(o) })

  return `${pageHead('Operations', 'Processing Board', `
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
      <td>${formatDate(o.createdAt, businessTimeZone(state))}</td>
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
            <th>Preferred Time</th>
            <th>Landmark</th>
            <th>Assign Status</th>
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

function viewStops(state, mode, filters = {}) {
  const uid = state.session.id
  const includes = (val, q) => String(val || '').toLowerCase().includes(String(q || '').toLowerCase())
  const custOf = (customerId) => state.customers.find((c) => c.id === customerId) || {}
  const raw = state.orders.filter((o) => o.assignedDeliveryId === uid)
  const scoped = mode === 'pickup'
    ? raw.filter((o) => o.laundryStatus === 'Pickup Requested')
    : raw.filter((o) => ['Ready', 'Out for Delivery'].includes(o.laundryStatus))
  const statusOpts = mode === 'pickup'
    ? [['Pickup Requested', 'Requested']]
    : [['Ready', 'Ready'], ['Out for Delivery', 'Out for Delivery']]
  const statusAllowed = new Set(statusOpts.map(([v]) => v))
  const statusFilter = statusAllowed.has(filters.status) ? filters.status : ''
  const list = scoped.filter((o) => {
    const c = custOf(o.customerId)
    if (filters.orderNo && !includes(o.orderNumber, filters.orderNo)) return false
    if (filters.customer && !(includes(o.customerName, filters.customer) || includes(c.name, filters.customer))) return false
    if (filters.mobile && !includes(c.mobile, filters.mobile)) return false
    if (filters.area && !includes(c.area, filters.area)) return false
    if (filters.building && !includes(c.building, filters.building)) return false
    if (filters.door && !includes(c.door, filters.door)) return false
    if (filters.notes && !includes(c.notes, filters.notes)) return false
    if (filters.time && !includes(o.preferredTime, filters.time)) return false
    if (filters.landmark && !includes(o.landmark, filters.landmark)) return false
    if (statusFilter && o.laundryStatus !== statusFilter) return false
    return true
  }).sort((a, b) => {
    const ca = custOf(a.customerId)
    const cb = custOf(b.customerId)
    const byB = String(ca.building || '').localeCompare(String(cb.building || ''))
    if (byB) return byB
    return String(ca.door || '').localeCompare(String(cb.door || ''), undefined, { numeric: true })
  })
  const colCount = 11
  return `${pageHead('Delivery Stops', mode === 'pickup' ? 'Pickup Stops' : 'Delivery Stops')}
    <div class="panel"><div class="table-wrap"><table class="data-table jobcard-table">
      <thead>
        <tr>
          <th>Order No.</th>
          <th>Name</th>
          <th>Mobile</th>
          <th>Area</th>
          <th>Building</th>
          <th>Door</th>
          <th>Notes</th>
          <th>Preferred Time</th>
          <th>Landmark</th>
          <th>Status</th>
          <th class="th-actions">Actions</th>
        </tr>
        <tr class="filter-row">
          <th><input id="stop-f-order" type="text" placeholder="Search order no…" value="${esc(filters.orderNo || '')}" /></th>
          <th><input id="stop-f-customer" type="text" placeholder="Search name…" value="${esc(filters.customer || '')}" /></th>
          <th><input id="stop-f-mobile" type="text" placeholder="Search mobile…" value="${esc(filters.mobile || '')}" /></th>
          <th><input id="stop-f-area" type="text" placeholder="Search area…" value="${esc(filters.area || '')}" /></th>
          <th><input id="stop-f-building" type="text" placeholder="Search building…" value="${esc(filters.building || '')}" /></th>
          <th><input id="stop-f-door" type="text" placeholder="Search door…" value="${esc(filters.door || '')}" /></th>
          <th><input id="stop-f-notes" type="text" placeholder="Search notes…" value="${esc(filters.notes || '')}" /></th>
          <th><input id="stop-f-time" type="text" placeholder="Search time…" value="${esc(filters.time || '')}" /></th>
          <th><input id="stop-f-landmark" type="text" placeholder="Search landmark…" value="${esc(filters.landmark || '')}" /></th>
          <th>
            <select id="stop-f-status">
              <option value="">All statuses</option>
              ${statusOpts.map(([v, label]) => `<option value="${esc(v)}" ${statusFilter === v ? 'selected' : ''}>${esc(label)}</option>`).join('')}
            </select>
          </th>
          <th class="th-actions">
            <button type="button" class="icon-action cat-clear" data-action="stops-clear-filters" title="Clear filters">✕</button>
          </th>
        </tr>
      </thead>
      <tbody>${list.map((o) => {
        const c = custOf(o.customerId)
        return `<tr>
          <td>${esc(o.orderNumber)}</td>
          <td>${esc(o.customerName || c.name || '—')}</td>
          <td>${esc(c.mobile || '—')}</td>
          <td>${esc(c.area || '—')}</td>
          <td>${esc(c.building || '—')}</td>
          <td>${esc(c.door || '—')}</td>
          <td>${esc(c.notes || '—')}</td>
          <td>${esc(o.preferredTime || '—')}</td>
          <td>${esc(o.landmark || '—')}</td>
          <td>${badge(o.laundryStatus)}</td>
          <td class="row-actions">${mode === 'pickup'
            ? `<a class="btn btn-sm btn-primary" href="#/stops/collect/${o.id}">Collect</a>`
            : `<button type="button" class="btn btn-sm btn-primary" data-action="handover-open" data-id="${esc(o.id)}">Deliver</button>`}</td>
        </tr>`
      }).join('') || `<tr><td colspan="${colCount}"><div class="empty">No assigned stops</div></td></tr>`}</tbody>
    </table></div>${tableFoot(list.length, scoped.length)}</div>`
}

function viewCollect(state, id, qty = {}) {
  const order = state.orders.find((o) => o.id === id)
  if (!order) return `<div class="empty">Stop not found</div>`
  if (order.assignedDeliveryId !== state.session.id) return `<div class="alert">Not assigned to you</div>`
  const customer = state.customers.find((c) => c.id === order.customerId)
  const garments = [...state.garments].filter((g) => g.active)
    .sort((a, b) => (Number(a.sort) || 99) - (Number(b.sort) || 99) || String(a.name).localeCompare(String(b.name)))
  const services = [...state.services].filter((s) => s.active)
    .sort((a, b) => (Number(a.sort) || 99) - (Number(b.sort) || 99) || String(a.name).localeCompare(String(b.name)))
  const asOf = todayYmd(businessTimeZone(state))
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const form = (typeof ui !== 'undefined' && ui.collectForm) ? ui.collectForm : { pay: '', method: 'Cash' }
  const searches = (typeof ui !== 'undefined' && ui.collectSearch) ? ui.collectSearch : {}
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
  const addr = customer
    ? [customer.building, customer.door ? `Door ${customer.door}` : '', customer.area].filter(Boolean).join(' · ')
    : (order.addressSnapshot || '—')
  const custName = order.customerName || customer?.name || 'Customer'
  return `${pageHead('Doorstep Collection', 'Payment')}
    <div class="col-collect">
      <div class="panel col-collect-top">
        <div class="panel-b">
          <div class="col-collect-meta-strip">
            <span class="col-collect-customer">${esc(custName)}</span>
            <span><em>Order</em> ${esc(order.orderNumber)}</span>
            <span><em>Mobile</em> ${esc(customer?.mobile || '—')}</span>
            <span><em>Address</em> ${esc(addr)}</span>
            <span><em>Time</em> ${esc(order.preferredTime || '—')}</span>
          </div>
          <div class="col-collect-dock">
            <div class="col-dock-totals">
              <div><em>Pieces</em><strong>${totals.pieceCount}</strong></div>
              <div><em>Preview total</em><strong>${m(totals.total)}</strong></div>
            </div>
            <div class="form-grid col-dock-pay">
              <div class="field"><label>Doorstep Payment</label>
                <input id="col-pay" type="number" min="0" step="0.01" placeholder="0.00" value="${esc(form.pay || '')}" /></div>
              <div class="field"><label>Method</label>
                <select id="col-method">${PAYMENT_METHODS.map((x) => `<option ${form.method === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
            </div>
          </div>
        </div>
      </div>

      <div class="col-garment-columns col-process-columns">
        ${services.map((s) => {
          const qSearch = String(searches[s.id] || '').trim().toLowerCase()
          const rows = garments.filter((g) => !qSearch || String(g.name || '').toLowerCase().includes(qSearch))
          const processQty = garments.reduce((n, g) => n + (Number(qty[`${g.id}|${s.id}`]) || 0), 0)
          return `<section class="panel col-garment-col col-process-col ${processQty ? 'has-qty' : ''}">
            <div class="panel-h col-process-h">
              <h3>${esc(s.name)}</h3>
              ${processQty ? `<span class="badge badge-ok">${processQty}</span>` : ''}
            </div>
            <div class="col-process-search">
              <input id="col-s-${esc(s.id)}" type="text" placeholder="Search…" value="${esc(searches[s.id] || '')}" data-collect-search="${esc(s.id)}" />
            </div>
            <div class="col-service-list">
              ${rows.map((g) => {
                const rate = getEffectiveRate(state.rates, g.id, s.id, asOf)
                const k = `${g.id}|${s.id}`
                const q = qty[k] || 0
                if (!rate) {
                  return `<div class="col-service-row is-na">
                    <div class="col-service-copy"><strong>${esc(g.name)}</strong><span>No rate</span></div>
                    <span class="col-service-na">—</span>
                  </div>`
                }
                return `<div class="col-service-row ${q ? 'is-active' : ''}">
                  <div class="col-service-copy">
                    <strong>${esc(g.name)}</strong>
                    <span>${m(rate.amount)}</span>
                  </div>
                  ${qtyCtrl(k, q)}
                </div>`
              }).join('') || `<div class="empty" style="padding:8px;font-size:12px">No matches</div>`}
            </div>
          </section>`
        }).join('')}
      </div>
      <button class="btn-fab" id="col-submit" data-id="${order.id}" data-ctrl-s>Save</button>
    </div>`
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
  } else if (p === 'This Week' || p === 'This week') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow(now)))
  } else if (p === 'Last Week' || p === 'Last week') {
    const thisMon = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow(now)))
    from = startOfDay(new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 7))
    to = endOfDay(new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 1))
  } else if (p === 'This Month' || p === 'This month') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1))
  } else if (p === 'Last Month' || p === 'Last month') {
    from = startOfDay(new Date(now.getFullYear(), now.getMonth() - 1, 1))
    to = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0))
  } else if (p === 'This Year' || p === 'This year') {
    from = startOfDay(new Date(now.getFullYear(), 0, 1))
  } else if (p === 'Last Year' || p === 'Last year') {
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
  const presetLabel = ({
    'This week': 'This Week',
    'Last week': 'Last Week',
    'This month': 'This Month',
    'Last month': 'Last Month',
    'This year': 'This Year',
    'Last year': 'Last Year',
  })[p] || p
  return { from, to, label: `${presetLabel} · ${ymd(from)} to ${ymd(to)}`, ymdFrom: ymd(from), ymdTo: ymd(to) }
}

function viewDeliveryActivity(state) {
  const uid = state.session.id
  const tz = businessTimeZone(state)
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const eventLabel = (to) => {
    const t = String(to || '')
    if (t === 'Collected') return 'Pickup collected'
    if (t === 'Delivered') return 'Handover completed'
    if (t === 'Out for Delivery') return 'Out for delivery'
    return t || 'Update'
  }
  const payLabel = (ctx) => {
    if (ctx === 'collect') return 'Doorstep Collect Payment'
    if (ctx === 'handover') return 'Handover payment'
    if (ctx === 'doorstep') return 'Doorstep Payment'
    return 'Payment collected'
  }

  const feed = []
  state.orders.forEach((o) => {
    ;(o.events || []).forEach((e) => {
      if (e.actorId !== uid) return
      feed.push({
        at: e.at,
        kind: 'event',
        title: eventLabel(e.to),
        orderId: o.id,
        orderNumber: o.orderNumber,
        customer: o.customerName || '—',
        detail: e.note || '',
        tone: e.to === 'Delivered' ? 'ok' : e.to === 'Collected' ? 'info' : 'muted',
      })
    })
    ;(o.payments || []).forEach((p) => {
      if (p.actorId !== uid) return
      feed.push({
        at: p.at,
        kind: 'payment',
        title: payLabel(p.context),
        orderId: o.id,
        orderNumber: o.orderNumber,
        customer: o.customerName || '—',
        detail: `${m(p.amount)} · ${p.method || 'Cash'}`,
        tone: 'warn',
      })
    })
  })
  feed.sort((a, b) => (a.at < b.at ? 1 : -1))

  const startOfDay = (d) => {
    const x = new Date(d)
    x.setHours(0, 0, 0, 0)
    return x.getTime()
  }
  const today = startOfDay(new Date())
  const yesterday = today - 86400000
  const groupOf = (at) => {
    const t = startOfDay(at)
    if (t === today) return 'Today'
    if (t === yesterday) return 'Yesterday'
    return 'Earlier'
  }
  const groups = ['Today', 'Yesterday', 'Earlier']
    .map((label) => ({ label, items: feed.filter((x) => groupOf(x.at) === label) }))
    .filter((g) => g.items.length)

  const row = (x) => `<article class="act-tl-item">
    <div class="act-tl-rail" aria-hidden="true"><span class="act-tl-dot tone-${esc(x.tone)}"></span></div>
    <div class="act-tl-card">
      <div class="act-tl-top">
        <strong>${esc(x.title)}</strong>
        <time datetime="${esc(x.at)}">${esc(formatDateTime(x.at, tz))}</time>
      </div>
      <div class="act-tl-meta">
        <a href="#/orders/${esc(x.orderId)}">${esc(x.orderNumber)}</a>
        <span>${esc(x.customer)}</span>
      </div>
      ${x.detail ? `<div class="act-tl-detail">${esc(x.detail)}</div>` : ''}
    </div>
  </article>`

  return `${pageHead('Activity', 'Activity')}
    <div class="panel act-panel">
      ${groups.length
        ? groups.map((g) => `
          <section class="act-group">
            <h3 class="act-group-h">${esc(g.label)}</h3>
            <div class="act-timeline">${g.items.map(row).join('')}</div>
          </section>`).join('')
        : `<div class="empty"><strong>No activity yet</strong><p>Collects, handovers and payments you complete will appear here.</p></div>`}
    </div>`
}

function viewReports(state, ui = {}) {
  const role = state.session.role
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const tab = (ui.tab === 'Due customers' ? 'Due Customers' : ui.tab) || (role === ROLES.CUSTOMER ? 'Sales' : 'Customers')
  const presetNorm = ({
    'This week': 'This Week',
    'Last week': 'Last Week',
    'This month': 'This Month',
    'Last month': 'Last Month',
    'This year': 'This Year',
    'Last year': 'Last Year',
  })[ui.preset] || ui.preset
  const preset = presetNorm || 'Yesterday'
  const range = reportDateRange(preset, ui.customFrom, ui.customTo)
  const tabs = role === ROLES.CUSTOMER
      ? ['Sales', 'Payments']
      : ['Sales', 'Overview', 'Customers', 'Due Customers', 'Operations', 'Payments', 'Calendar']
  const presets = ['Today', 'Yesterday', 'This Week', 'Last Week', 'This Month', 'Last Month', 'This Year', 'Last Year', 'Custom']

  let scoped = state.orders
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
    if (tf.payWhen && !includes(formatDateTime(p.at, businessTimeZone(state)), tf.payWhen)) return false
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
      ${sectionHead('Customer Position', 'Customer-wise Business', 'Sales and receipts: selected period · Due and credit: current position')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr>
              <th>Customer</th><th>Orders</th><th>Pieces</th><th>Sales</th>
              <th>Received</th><th>Outstanding</th><th>Credit</th><th>Net Position</th>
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
                ? `<span class="rpt-net due">${m(net)} Due</span>`
                : net < -0.001
                  ? `<span class="rpt-net credit">${m(Math.abs(net))} Credit</span>`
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
  } else if (tab === 'Due Customers' || tab === 'Due customers') {
    body = `
      ${sectionHead('Collections', 'Due Customers', 'Current outstanding balances')}
      <div class="panel rpt-panel"><div class="table-wrap">
        <table class="data-table rpt-table">
          <thead>
            <tr><th>Customer</th><th>Orders Open</th><th>Outstanding</th><th>Credit</th><th>Net Due</th></tr>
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
                <td><span class="rpt-net due">${m(net)} Due</span></td>
              </tr>`
            }).join('') || `<tr><td colspan="5"><div class="empty">No Due Customers</div></td></tr>`}
          </tbody>
        </table>
      </div>${tableFoot(filteredDueRows.length, dueCustomerRows.length)}</div>`
  } else if (tab === 'Sales') {
    const salesViews = ['Sales Summary', 'Sales Chart', 'Sales by Period']
    const salesView = salesViews.includes(ui.salesView) ? ui.salesView : 'Sales Summary'
    const billedSales = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const discounts = periodOrders.reduce((s, o) => s + (Number(o.discountAmount) || 0), 0)
    const vatRate = Number(state.business.vatPercent) >= 0 ? Number(state.business.vatPercent) : 5
    const recordedTax = periodOrders.reduce((s, o) => {
      if (o.taxAmount != null && o.taxAmount !== '') return s + (Number(o.taxAmount) || 0)
      const total = Number(o.total) || 0
      if (!total || !(vatRate > 0)) return s
      return s + (total * vatRate) / (100 + vatRate)
    }, 0)
    const paymentsReceived = paymentRows.reduce((s, p) => s + p.amount, 0)
    const pieces = periodOrders.reduce((s, o) => s + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0)
    const maxSales = Math.max(1, ...salesBuckets.map(([, v]) => v.sales))
    const salesSubNav = `
      <div class="rpt-sales-subnav" role="tablist" aria-label="Sales views">
        ${salesViews.map((v) => `
          <button type="button" class="rpt-sales-sub ${salesView === v ? 'active' : ''}"
            data-action="rpt-sales-view" data-value="${esc(v)}" role="tab" aria-selected="${salesView === v}">${esc(v)}</button>`).join('')}
      </div>`
    let salesBody = ''
    if (salesView === 'Sales Chart') {
      salesBody = `
        ${sectionHead('Revenue', 'Sales Chart', 'Orders created in selected period')}
        <div class="panel"><div class="panel-h"><h3>Trend</h3></div><div class="panel-b">
          <div class="chart-bars">${salesBuckets.map(([k, v]) => `
            <div class="bar-col"><div class="fill" style="height:${(v.sales / maxSales) * 100}%"></div><label>${esc(k.slice(5))}</label></div>`).join('') || `<div class="empty">No sales</div>`}
          </div>
        </div></div>`
    } else if (salesView === 'Sales by Period') {
      salesBody = `
        ${sectionHead('Revenue', 'Sales by Period', 'Orders created in selected period')}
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
        </div>${tableFoot(filteredSalesBuckets.length, salesBuckets.length)}</div>`
    } else {
      salesBody = `
        ${sectionHead('Sales Summary', 'Sales Summary', 'Order date · payments by receipt date')}
        <div class="rpt-sales-summary">
          <div class="rpt-sales-card is-primary">
            <span>Billed Sales</span>
            <strong>${m(billedSales)}</strong>
          </div>
          <div class="rpt-sales-card">
            <span>Discounts</span>
            <strong>${m(discounts)}</strong>
          </div>
          <div class="rpt-sales-card">
            <span>Recorded Tax</span>
            <strong>${m(recordedTax)}</strong>
          </div>
          <div class="rpt-sales-card">
            <span>Payments Received</span>
            <strong>${m(paymentsReceived)}</strong>
          </div>
          <div class="rpt-sales-card">
            <span>Orders</span>
            <strong>${periodOrders.length}</strong>
          </div>
          <div class="rpt-sales-card">
            <span>Pieces</span>
            <strong>${pieces}</strong>
          </div>
        </div>
        <p class="rpt-sales-footnote">Billed sales include tax; advance receipts are not sales. Historical orders without tax snapshots may have unrecorded tax.</p>`
    }
    body = `${salesSubNav}${salesBody}`
  } else if (tab === 'Overview') {
    const sales = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const pieces = periodOrders.reduce((s, o) => s + (o.items || []).reduce((x, it) => x + (Number(it.quantity) || 0), 0), 0)
    const received = paymentRows.reduce((s, p) => s + p.amount, 0)
    const avgOrder = periodOrders.length ? sales / periodOrders.length : 0
    const collectedInPeriod = (() => {
      const ids = new Set()
      scoped.forEach((o) => {
        ;(o.events || []).forEach((e) => {
          if (normalizeStatus(e.to) === 'Collected' && inPeriod(e.at)) ids.add(o.id)
        })
      })
      return ids.size
    })()
    const deliveredInPeriod = (() => {
      const ids = new Set()
      scoped.forEach((o) => {
        ;(o.events || []).forEach((e) => {
          if (normalizeStatus(e.to) === 'Delivered' && inPeriod(e.at)) ids.add(o.id)
        })
        if (!ids.has(o.id) && o.laundryStatus === 'Delivered' && inPeriod(o.createdAt) && !(o.events || []).some((e) => normalizeStatus(e.to) === 'Delivered')) {
          ids.add(o.id)
        }
      })
      return ids.size
    })()
    const activeOrders = scoped.filter((o) => o.laundryStatus !== 'Delivered').length
    const outstanding = scoped.reduce((s, o) => s + orderDue(o), 0)
    const customerCredit = (role === ROLES.CUSTOMER
      ? customerAvailableCredit(state.creditLedger, state.session.customerId)
      : state.customers.reduce((s, c) => s + customerAvailableCredit(state.creditLedger, c.id), 0))
    const inProgress = scoped.filter((o) => normalizeStatus(o.laundryStatus) === 'In Progress').length
    const readyNow = scoped.filter((o) => o.laundryStatus === 'Ready').length
    const metric = (value, label, opts = {}) => `
      <div class="rpt-ov-card ${opts.primary ? 'is-primary' : ''}${opts.warn ? ' is-warn' : ''}">
        <strong>${value}</strong>
        <span>${esc(label)}</span>
      </div>`
    body = `
      <section class="rpt-ov-section">
        ${sectionHead('Period Activity', 'Business Activity', 'Filtered by selected dates')}
        <div class="rpt-ov-grid rpt-ov-grid-7">
          ${metric(periodOrders.length, 'Orders')}
          ${metric(pieces, 'Pieces')}
          ${metric(m(sales), 'Sales')}
          ${metric(m(received), 'Payments Received')}
          ${metric(collectedInPeriod, 'Collected')}
          ${metric(deliveredInPeriod, 'Delivered')}
          ${metric(m(avgOrder), 'Avg Order')}
        </div>
      </section>
      <section class="rpt-ov-section">
        ${sectionHead('Current Position', 'What Is Open Now', 'Not Date-Filtered')}
        <div class="rpt-ov-grid rpt-ov-grid-5">
          ${metric(activeOrders, 'Active Orders', { primary: true })}
          ${metric(m(outstanding), 'Outstanding', { warn: outstanding > 0.001 })}
          ${metric(m(customerCredit), 'Customer Credit')}
          ${metric(inProgress, 'In Progress')}
          ${metric(readyNow, 'Ready')}
        </div>
      </section>`
  } else if (tab === 'Operations') {
    body = `
      ${sectionHead('Pipeline', 'Operations by Stage', 'Open orders (not filtered by period)')}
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
      ${sectionHead('Cash & Cards', 'Payments in Period', 'Receipts recorded in selected dates')}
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
            <td>${esc(formatDateTime(p.at, businessTimeZone(state)))}</td>
            <td>${esc(p.orderNumber)}</td><td>${esc(p.customerName)}</td>
            <td>${esc(p.method)}</td><td>${esc(p.context ? paymentContextLabel(p.context) : '—')}</td><td>${esc(p.by || '—')}</td>
            <td>${m(p.amount)}</td>
          </tr>`).join('') || `<tr><td colspan="7"><div class="empty">No payments in period</div></td></tr>`}</tbody>
        </table>
      </div>${tableFoot(filteredPaymentRows.length, paymentRows.length)}</div>`
  } else if (tab === 'Calendar') {
    const tz = businessTimeZone(state)
    const todayStr = todayYmd(tz)
    const calMonth = (() => {
      if (ui.calMonth && /^\d{4}-\d{2}$/.test(ui.calMonth)) return ui.calMonth
      return todayStr.slice(0, 7)
    })()
    const [cy, cm] = calMonth.split('-').map(Number)
    const monthStart = new Date(cy, cm - 1, 1)
    const monthEnd = new Date(cy, cm, 0)
    const daysInMonth = monthEnd.getDate()
    const startPad = (monthStart.getDay() + 6) % 7 // Mon=0
    const monthLabel = formatDate(monthStart, tz, { month: 'long', year: 'numeric' })
    const dayMap = {}
    const ensureDay = (ymd) => {
      if (!dayMap[ymd]) dayMap[ymd] = { collected: 0, delivered: 0, amount: 0, orders: 0, pieces: 0 }
      return dayMap[ymd]
    }
    scoped.forEach((o) => {
      const created = (o.createdAt || '').slice(0, 10)
      if (created.startsWith(calMonth)) {
        const d = ensureDay(created)
        d.orders += 1
        d.pieces += (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
      }
      ;(o.events || []).forEach((e) => {
        const ymd = (e.at || '').slice(0, 10)
        if (!ymd.startsWith(calMonth)) return
        const d = ensureDay(ymd)
        const st = normalizeStatus(e.to)
        if (st === 'Collected') d.collected += 1
        if (st === 'Delivered') d.delivered += 1
      })
      ;(o.payments || []).forEach((p) => {
        const ymd = (p.at || '').slice(0, 10)
        if (!ymd.startsWith(calMonth)) return
        ensureDay(ymd).amount += Number(p.amount) || 0
      })
    })
    const monthTotals = Object.values(dayMap).reduce((acc, d) => {
      acc.collected += d.collected
      acc.delivered += d.delivered
      acc.amount += d.amount
      acc.orders += d.orders
      return acc
    }, { collected: 0, delivered: 0, amount: 0, orders: 0 })
    const maxAmt = Math.max(1, ...Object.values(dayMap).map((d) => d.amount))
    const selectedDay = ui.calDay && String(ui.calDay).startsWith(calMonth) ? ui.calDay : ''
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const busyOnly = !!ui.calBusyOnly
    const cells = []
    for (let i = 0; i < startPad; i += 1) cells.push(`<div class="rpt-cal-cell is-pad" aria-hidden="true"></div>`)
    for (let day = 1; day <= daysInMonth; day += 1) {
      const ymd = `${calMonth}-${String(day).padStart(2, '0')}`
      const stats = dayMap[ymd] || { collected: 0, delivered: 0, amount: 0, orders: 0, pieces: 0 }
      const hasOps = stats.collected > 0 || stats.delivered > 0 || stats.amount > 0
      const hasActivity = hasOps || stats.orders > 0
      if (busyOnly && !hasActivity) {
        cells.push(`<div class="rpt-cal-cell is-pad is-dim" aria-hidden="true"><div class="rpt-cal-daynum muted">${day}</div></div>`)
        continue
      }
      const isToday = ymd === todayStr
      const isSelected = ymd === selectedDay
      const heat = Math.min(1, (stats.amount / maxAmt) || (hasOps ? 0.35 : 0))
      const badges = [
        stats.collected > 0 ? `<span class="rpt-cal-badge is-c" title="Collected">C ${stats.collected}</span>` : '',
        stats.delivered > 0 ? `<span class="rpt-cal-badge is-d" title="Delivered">D ${stats.delivered}</span>` : '',
        stats.orders > 0 && !hasOps ? `<span class="rpt-cal-badge is-o" title="Orders created">O ${stats.orders}</span>` : '',
      ].filter(Boolean).join('')
      cells.push(`
        <button type="button" class="rpt-cal-cell ${hasActivity ? 'has-activity' : 'is-quiet'} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}"
          data-action="rpt-cal-day" data-value="${esc(ymd)}" style="--heat:${heat.toFixed(3)}"
          aria-label="${esc(ymd)}: ${stats.collected} collected, ${stats.delivered} delivered, ${m(stats.amount)} payments"
          aria-pressed="${isSelected}">
          <div class="rpt-cal-cell-h">
            <span class="rpt-cal-daynum">${day}</span>
            ${isToday ? `<span class="rpt-cal-today-tag">Today</span>` : ''}
          </div>
          ${hasActivity
            ? `<div class="rpt-cal-badges">${badges || `<span class="rpt-cal-badge is-o">O ${stats.orders}</span>`}</div>
               <div class="rpt-cal-amt ${stats.amount > 0 ? 'has-amt' : ''}">${stats.amount > 0 ? m(stats.amount) : ''}</div>`
            : `<div class="rpt-cal-quiet">Quiet</div>`}
          <span class="rpt-cal-heat" aria-hidden="true"></span>
        </button>`)
    }
    while (cells.length % 7) cells.push(`<div class="rpt-cal-cell is-pad" aria-hidden="true"></div>`)
    body = `
      <div class="rpt-cal">
        <div class="rpt-cal-toolbar">
          <div class="rpt-cal-heading">
            <span class="rpt-eyebrow">Daily Operations</span>
            <h2 class="rpt-title">Calendar</h2>
          </div>
          <div class="rpt-cal-controls">
            <div class="rpt-cal-nav" role="group" aria-label="Month navigation">
              <button type="button" class="rpt-cal-nav-btn" data-action="rpt-cal-prev" title="Previous month" aria-label="Previous month">‹</button>
              <strong class="rpt-cal-month">${esc(monthLabel)}</strong>
              <button type="button" class="rpt-cal-nav-btn" data-action="rpt-cal-next" title="Next month" aria-label="Next month">›</button>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="rpt-cal-today">Today</button>
            <label class="rpt-cal-toggle">
              <input type="checkbox" data-action="rpt-cal-busy" ${busyOnly ? 'checked' : ''} />
              <span>Busy days</span>
            </label>
          </div>
          <div class="rpt-cal-legend" aria-label="Legend">
            <span class="rpt-cal-chip is-c">C</span>
            <span class="rpt-cal-chip is-d">D</span>
            <span class="rpt-cal-chip is-amt">Pay</span>
            <span class="rpt-cal-chip is-today">Today</span>
            <span class="rpt-cal-chip is-selected">Selected</span>
          </div>
          <div class="rpt-cal-summary" aria-label="Month totals">
            <div class="rpt-cal-sum"><em>Orders</em><strong>${monthTotals.orders}</strong></div>
            <div class="rpt-cal-sum is-c"><em>Collected</em><strong>${monthTotals.collected}</strong></div>
            <div class="rpt-cal-sum is-d"><em>Delivered</em><strong>${monthTotals.delivered}</strong></div>
            <div class="rpt-cal-sum is-amt"><em>Payments</em><strong>${m(monthTotals.amount)}</strong></div>
          </div>
        </div>
        <div class="rpt-cal-board">
          <div class="rpt-cal-weekdays">${weekdays.map((d) => `<div>${d}</div>`).join('')}</div>
          <div class="rpt-cal-grid">${cells.join('')}</div>
        </div>
      </div>`
  }

  const customRow = preset === 'Custom' ? `
    <div class="rpt-custom">
      <div class="field"><label>From</label><input type="date" id="rpt-from" value="${esc(ui.customFrom || range.ymdFrom)}" /></div>
      <div class="field"><label>To</label><input type="date" id="rpt-to" value="${esc(ui.customTo || range.ymdTo)}" /></div>
      <button type="button" class="btn btn-primary" data-action="rpt-custom-apply">Apply</button>
    </div>` : ''
  const groupBy = ui.groupBy || 'Day'
  const overviewGroup = tab === 'Overview' ? `
    <div class="rpt-group-by">
      <label for="rpt-group-by">Group by</label>
      <select id="rpt-group-by" data-action="rpt-group-by">
        ${['Day', 'Week', 'Month'].map((g) => `<option value="${esc(g)}" ${groupBy === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
      </select>
    </div>` : ''

  return `${pageHead('Reports', 'Reports',
    `<div class="rpt-head-meta"><span class="rpt-period">${esc(range.label)}</span>
      <button class="btn btn-secondary btn-sm" data-action="export" data-fmt="Excel">↓ Excel</button>
      <button class="btn btn-secondary btn-sm" data-action="export" data-fmt="PDF">↓ PDF</button>
    </div>`)}
    <div class="rpt-toolbar">
      ${pillRow(tabs, 'tab', tab)}
      <div class="rpt-toolbar-row">
        ${pillRow(presets, 'preset', preset)}
        ${overviewGroup}
      </div>
      ${customRow}
    </div>
    ${body}`
}

/** Day detail body for calendar popup (same content as former side panel). */
function viewCalendarDayDetail(state, ymd) {
  const role = state.session?.role
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const day = String(ymd || '').slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return `<div class="rpt-cal-day-empty">Pick a valid day.</div>`
  }
  let scoped = state.orders || []
  if (role === ROLES.CUSTOMER) scoped = scoped.filter((o) => o.customerId === state.session.customerId)

  const stats = { collected: 0, delivered: 0, amount: 0, orders: 0 }
  const collected = []
  const delivered = []
  const payments = []
  const seenC = new Set()
  const seenD = new Set()

  scoped.forEach((o) => {
    if ((o.createdAt || '').slice(0, 10) === day) stats.orders += 1
    ;(o.events || []).forEach((e) => {
      if ((e.at || '').slice(0, 10) !== day) return
      const st = normalizeStatus(e.to)
      if (st === 'Collected') {
        stats.collected += 1
        if (!seenC.has(o.id)) { seenC.add(o.id); collected.push(o) }
      }
      if (st === 'Delivered') {
        stats.delivered += 1
        if (!seenD.has(o.id)) { seenD.add(o.id); delivered.push(o) }
      }
    })
    ;(o.payments || []).forEach((p) => {
      if ((p.at || '').slice(0, 10) !== day) return
      stats.amount += Number(p.amount) || 0
      payments.push({ ...p, orderNumber: o.orderNumber, customerName: o.customerName })
    })
  })

  const hasAny = stats.orders || stats.collected || stats.delivered || stats.amount > 0
  const section = (title, items, emptyLabel, renderItem) => `
    <section class="cdp-section">
      <div class="cdp-section-h">
        <h4>${esc(title)}</h4>
        <span class="cdp-count">${items.length}</span>
      </div>
      ${items.length
        ? `<ul class="cdp-list">${items.map(renderItem).join('')}</ul>`
        : `<div class="cdp-empty">${esc(emptyLabel)}</div>`}
    </section>`

  const weekday = formatDate(`${day}T12:00:00`, businessTimeZone(state), { weekday: 'long' })
  const dateCore = formatDate(`${day}T12:00:00`, businessTimeZone(state), {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  return `
    <div class="cdp">
      <div class="cdp-head">
        <div class="cdp-date">
          <div class="cdp-weekday">${esc(weekday)}</div>
          <div class="cdp-date-core">${esc(dateCore)}</div>
        </div>
        <div class="cdp-nav">
          <button type="button" class="cdp-nav-btn" data-cal-day-prev title="Previous day" aria-label="Previous day">‹</button>
          <button type="button" class="cdp-nav-btn" data-cal-day-next title="Next day" aria-label="Next day">›</button>
        </div>
      </div>
      <div class="cdp-metrics" role="group" aria-label="Day summary">
        <div class="cdp-metric">
          <span class="cdp-metric-label">Orders</span>
          <strong class="cdp-metric-value">${stats.orders}</strong>
        </div>
        <div class="cdp-metric">
          <span class="cdp-metric-label">Collected</span>
          <strong class="cdp-metric-value is-info">${stats.collected}</strong>
        </div>
        <div class="cdp-metric">
          <span class="cdp-metric-label">Delivered</span>
          <strong class="cdp-metric-value is-ok">${stats.delivered}</strong>
        </div>
        <div class="cdp-metric">
          <span class="cdp-metric-label">Payments</span>
          <strong class="cdp-metric-value">${m(stats.amount)}</strong>
        </div>
      </div>
      ${hasAny ? `
        ${section('Collected', collected, 'No collections', (o) =>
          `<li class="cdp-row">
            <a href="#/orders/${o.id}" class="cdp-row-primary">${esc(o.orderNumber)}</a>
            <span class="cdp-row-secondary">${esc(o.customerName)}</span>
          </li>`)}
        ${section('Delivered', delivered, 'No deliveries', (o) =>
          `<li class="cdp-row">
            <a href="#/orders/${o.id}" class="cdp-row-primary">${esc(o.orderNumber)}</a>
            <span class="cdp-row-secondary">${esc(o.customerName)}</span>
          </li>`)}
        ${section('Payments', payments, 'No payments', (p) =>
          `<li class="cdp-row">
            <span class="cdp-row-primary">${m(p.amount)}</span>
            <span class="cdp-row-secondary">${esc(p.orderNumber)} · ${esc(p.method || 'Cash')}</span>
          </li>`)}
      ` : `<div class="cdp-idle">No collections, deliveries, or payments recorded for this day.</div>`}
    </div>`
}

function viewNotifications(state) {
  const session = state.session
  const list = state.notifications
    .filter((n) => {
      if (session.role === ROLES.CUSTOMER || session.role === ROLES.DELIVERY) return n.recipientId === session.id
      return n.recipientId === session.id || n.recipientId === 'u-manager' || n.recipientId === 'u-admin'
    })
    .sort((a, b) => (a.at < b.at ? 1 : -1))

  const startOfDay = (d) => {
    const x = new Date(d)
    x.setHours(0, 0, 0, 0)
    return x.getTime()
  }
  const today = startOfDay(new Date())
  const yesterday = today - 86400000
  const groupLabel = (at) => {
    const t = startOfDay(at)
    if (t === today) return 'Today'
    if (t === yesterday) return 'Yesterday'
    return 'Earlier'
  }
  const groups = ['Today', 'Yesterday', 'Earlier'].map((label) => ({
    label,
    items: list.filter((n) => groupLabel(n.at) === label),
  })).filter((g) => g.items.length)

  const toneFor = (category) => {
    const c = String(category || '').toLowerCase()
    if (c.includes('payment') || c.includes('due')) return 'warn'
    if (c.includes('ready') || c.includes('deliver')) return 'ok'
    if (c.includes('pickup') || c.includes('assign')) return 'info'
    return 'muted'
  }
  const iconFor = (tone) => {
    if (tone === 'ok') return '✓'
    if (tone === 'warn') return '!'
    if (tone === 'info') return '↑'
    return '•'
  }
  const relativeTime = (at) => {
    const diff = Date.now() - new Date(at).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    if (days < 7) return `${days}d ago`
    return formatDate(at, businessTimeZone(state), { month: 'short', day: 'numeric' })
  }

  const row = (n) => {
    const tone = toneFor(n.category)
    return `<article class="notif-item" data-id="${esc(n.id)}">
      <div class="notif-ico tone-${tone}" aria-hidden="true">${iconFor(tone)}</div>
      <button type="button" class="notif-main" data-action="notif-open" data-id="${esc(n.id)}">
        <div class="notif-title-row">
          <strong>${esc(n.title)}</strong>
        </div>
        <div class="notif-body">${esc(n.body)}</div>
        <div class="notif-meta">
          <time datetime="${esc(n.at)}">${esc(relativeTime(n.at))}</time>
          <span>${esc(formatDateTime(n.at, businessTimeZone(state)))}</span>
        </div>
      </button>
      <div class="notif-actions">
        <button type="button" class="btn btn-sm btn-secondary" data-action="notif-open" data-id="${esc(n.id)}">Open</button>
        <button type="button" class="btn btn-sm btn-ghost" data-action="notif-dismiss" data-id="${esc(n.id)}" title="Dismiss">✕</button>
      </div>
    </article>`
  }

  return `${pageHead('Inbox', 'Notifications')}
    <div class="panel notif-panel">
      ${groups.length
        ? groups.map((g) => `
          <section class="notif-group">
            <h3 class="notif-group-h">${esc(g.label)}</h3>
            <div class="notif-list">${g.items.map(row).join('')}</div>
          </section>`).join('')
        : `<div class="notif-empty">
            <strong>No notifications</strong>
            <p>New activity will show up here.</p>
          </div>`}
    </div>`
}

/** Side-drawer report content for one notification */
function viewNotificationReport(state, notifId) {
  const n = state.notifications.find((x) => x.id === notifId)
  if (!n) return `<div class="empty">Notification not found</div>`
  const cur = state.business.currency
  const m = (nAmt) => money(nAmt, cur)
  const order = n.relatedOrderId ? state.orders.find((o) => o.id === n.relatedOrderId) : null
  const customer = order ? state.customers.find((c) => c.id === order.customerId) : null
  const driver = order?.assignedDeliveryId
    ? state.staff.find((s) => s.id === order.assignedDeliveryId)
    : null
  const paid = order ? (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0) : 0
  const due = order ? orderDue(order) : 0
  const pieces = order
    ? (order.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
    : 0

  return `<div class="notif-report">
    <div class="notif-report-banner">
      <div class="notif-report-kicker">Notification report</div>
      <h3>${esc(n.title)}</h3>
      <p>${esc(n.body)}</p>
    </div>
    <div class="notif-report-grid">
      <div class="notif-report-item"><span>Category</span><strong>${esc(categoryLabel(n.category))}</strong></div>
      <div class="notif-report-item"><span>When</span><strong>${esc(formatDateTime(n.at, businessTimeZone(state)))}</strong></div>
      <div class="notif-report-item"><span>Reference</span><strong>${esc(n.id)}</strong></div>
      <div class="notif-report-item"><span>Related order</span><strong>${esc(order?.orderNumber || '—')}</strong></div>
    </div>
    ${order ? `
      <div class="notif-report-section">
        <h4>Order summary</h4>
        <div class="notif-report-grid">
          <div class="notif-report-item"><span>Customer</span><strong>${esc(order.customerName || customer?.name || '—')}</strong></div>
          <div class="notif-report-item"><span>Mobile</span><strong>${esc(customer?.mobile || '—')}</strong></div>
          <div class="notif-report-item"><span>Channel</span><strong>${esc(channelLabel(order.channel))}</strong></div>
          <div class="notif-report-item"><span>Stage</span><strong>${esc(stageShortLabel(order.laundryStatus))}</strong></div>
          <div class="notif-report-item"><span>Payment</span><strong>${esc(order.paymentStatus || '—')}</strong></div>
          <div class="notif-report-item"><span>Assigned</span><strong>${esc(driver?.name || 'Not assigned')}</strong></div>
          <div class="notif-report-item"><span>Pieces</span><strong>${pieces}</strong></div>
          <div class="notif-report-item"><span>Created</span><strong>${esc(formatDateTime(order.createdAt, businessTimeZone(state)))}</strong></div>
        </div>
      </div>
      <div class="notif-report-section">
        <h4>Amounts</h4>
        <div class="notif-report-amounts">
          <div><span>Total</span><strong>${m(order.total)}</strong></div>
          <div><span>Paid</span><strong>${m(paid)}</strong></div>
          <div><span>Due</span><strong class="${due > 0.001 ? 'is-due' : ''}">${m(due)}</strong></div>
        </div>
      </div>
      ${(order.items || []).length ? `
        <div class="notif-report-section">
          <h4>Line items</h4>
          <table class="data-table notif-report-table">
            <thead><tr><th>Garment</th><th>Service</th><th class="r">Qty</th><th class="r">Amount</th></tr></thead>
            <tbody>${order.items.map((it) => `<tr>
              <td>${esc(it.garmentName || '—')}</td>
              <td>${esc(it.serviceName || '—')}</td>
              <td class="r">${Number(it.quantity) || 0}</td>
              <td class="r">${m(it.lineTotal)}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>` : ''}
      ${order.addressSnapshot ? `
        <div class="notif-report-section">
          <h4>Address</h4>
          <p class="notif-report-address">${esc(order.addressSnapshot)}</p>
        </div>` : ''}
    ` : `
      <div class="notif-report-section">
        <div class="empty">No linked order details for this notification.</div>
      </div>`}
  </div>`
}

function viewAccount(state) {
  const isCustomer = state.session.role === ROLES.CUSTOMER
  const m = (n) => money(n, state.business.currency)
  const credit = isCustomer ? customerAvailableCredit(state.creditLedger, state.session.customerId) : 0
  const due = isCustomer ? customerOutstandingDue(state.orders, state.session.customerId) : 0
  const ledger = isCustomer
    ? state.creditLedger.filter((e) => e.customerId === state.session.customerId).sort((a, b) => (a.at < b.at ? 1 : -1))
    : []
  return `${pageHead('Account', 'Profile & Theme')}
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
    ${isCustomer ? `<div class="kpi-grid" style="margin-top:14px">${kpi('Amount Due', m(due), '', due ? 'danger' : 'ok')}${kpi('Available Credit', m(credit), '', 'ok')}</div>
      <div class="panel" style="margin-top:14px"><div class="panel-h"><h3>Credit Ledger</h3></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Date</th><th>Direction</th><th>Amount</th><th>Reference</th><th>Balance</th></tr></thead>
          <tbody>${ledger.map((e) => `<tr>
            <td>${formatDateTime(e.at, businessTimeZone(state))}</td><td>${esc(e.direction)}</td><td>${m(e.amount)}</td>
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
  return `${pageHead('Setup', 'Business Settings')}
    <div class="panel"><div class="panel-b"><div class="form-grid">
      <div class="field span-2"><label>Organization name</label><input id="biz-name" value="${esc(b.name)}" /></div>
      <div class="field"><label>Phone</label><input id="biz-phone" value="${esc(b.phone)}" /></div>
      <div class="field span-3"><label>Billing address</label><textarea id="biz-address">${esc(b.address)}</textarea></div>
      <div class="field"><label>Currency</label>
        ${searchSelectHtml({
          attr: 'id="biz-currency" data-biz-currency',
          value: businessCurrency(b),
          options: CURRENCIES.map((c) => ({ id: c.code, name: `${c.code} — ${c.name}` })),
          placeholder: 'Search currency…',
          label: 'Currency',
        })}
        <small class="field-hint">Used for orders, rates, discounts, payments, reports, and receipts.</small></div>
      <div class="field"><label>Time zone</label>
        ${searchSelectHtml({
          attr: 'id="biz-timezone" data-biz-timezone',
          value: businessTimeZone(b),
          options: allTimeZones().map((tz) => ({ id: tz, name: timeZoneLabel(tz) })),
          placeholder: 'Search time zone…',
          label: 'Time zone',
        })}
        <small class="field-hint">Used for dates and times across orders, reports, calendar, and receipts.</small></div>
      <div class="field span-2"><label>Receipt identity</label><input id="biz-receipt" value="${esc(b.receiptIdentity)}" /></div>
    </div>
    <div style="margin-top:16px;display:flex;align-items:center;gap:8px">${ctrlSShortcutHtml()}<button class="btn btn-primary" data-action="save-business" data-ctrl-s>Save</button></div>
    </div></div>`
}

function viewSetupCatalog(state, tab = 'garments', uiState = {}) {
  const raw = tab === 'garments' ? state.garments : state.services
  const filters = uiState.catalogFilters || {}
  const viewMode = uiState.catalogViewMode === 'card' ? 'card' : 'table'
  const nameQ = String(filters.name || '').trim().toLowerCase()
  const statusQ = filters.status || ''
  const list = [...raw]
    .filter((item) => {
      if (nameQ && !String(item.name || '').toLowerCase().includes(nameQ)) return false
      if (statusQ === 'active' && !item.active) return false
      if (statusQ === 'inactive' && item.active) return false
      return true
    })
    .sort((a, b) => (Number(a.sort) || 99) - (Number(b.sort) || 99) || String(a.name).localeCompare(String(b.name)))
  const catalogAddLabel = tab === 'garments' ? 'Add garment' : 'Add service'
  const nameLabel = tab === 'garments' ? 'Garment' : 'Service'
  const searchPh = tab === 'garments' ? 'Search garments…' : 'Search services…'
  const icoEdit = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 4l2 2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`
  const icoDisable = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.2 4.2l7.6 7.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`
  const icoEnable = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 8.2l1.8 1.8 3.4-3.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  const icoDel = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3.2h3v1.3M5.2 4.5l.6 8.3h4.4l.6-8.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  const actions = (item) => `
    <div class="cat-actions">
      <button type="button" class="icon-action cat-edit" data-action="catalog-edit" data-tab="${esc(tab)}" data-id="${esc(item.id)}" title="Edit">${icoEdit}</button>
      <button type="button" class="icon-action ${item.active ? 'cat-disable' : 'cat-enable'}" data-action="catalog-toggle" data-tab="${esc(tab)}" data-id="${esc(item.id)}" title="${item.active ? 'Disable' : 'Enable'}">${item.active ? icoDisable : icoEnable}</button>
      <button type="button" class="icon-action cat-delete" data-action="catalog-delete" data-tab="${esc(tab)}" data-id="${esc(item.id)}" title="Delete">${icoDel}</button>
    </div>`
  const viewToggle = `<div class="ord-view-toggle" role="group" aria-label="Catalogue view">
      <button type="button" class="ord-view-btn ${viewMode === 'table' ? 'active' : ''}" data-action="catalog-view" data-mode="table">Table</button>
      <button type="button" class="ord-view-btn ${viewMode === 'card' ? 'active' : ''}" data-action="catalog-view" data-mode="card">Card</button>
    </div>`
  const body = viewMode === 'card'
    ? `<div class="cat-card-grid">
        ${list.map((item) => `
          <article class="cat-card ${item.active ? '' : 'is-inactive'}">
            <div class="cat-card-top">
              <strong>${esc(item.name)}</strong>
              ${badge(item.active ? 'Active' : 'Inactive', item.active ? 'ok' : 'muted')}
            </div>
            <div class="cat-card-meta">${esc(nameLabel)} · Sort ${Number(item.sort) || 99}</div>
            ${actions(item)}
          </article>`).join('') || `<div class="empty">No matching ${esc(tab)}</div>`}
      </div>`
    : `<div class="panel cat-panel"><div class="table-wrap"><table class="data-table cat-table">
        <thead>
          <tr>
            <th>${esc(nameLabel)}</th>
            <th>Status</th>
            <th class="th-actions">Actions</th>
          </tr>
          <tr class="filter-row">
            <th><input id="cat-f-name" type="text" placeholder="${esc(searchPh)}" value="${esc(filters.name || '')}" /></th>
            <th>
              <select id="cat-f-status">
                <option value="">All statuses</option>
                <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
                <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </th>
            <th class="th-actions">
              <button type="button" class="icon-action cat-clear" data-action="catalog-clear-filters" title="Clear filters">✕</button>
            </th>
          </tr>
        </thead>
        <tbody>${list.map((item) => `<tr class="${item.active ? '' : 'is-inactive'}">
          <td><strong class="cat-name">${esc(item.name)}</strong></td>
          <td>${badge(item.active ? 'Active' : 'Inactive', item.active ? 'ok' : 'muted')}</td>
          <td class="row-actions">${actions(item)}</td>
        </tr>`).join('') || `<tr><td colspan="3"><div class="empty">No matching ${esc(tab)}</div></td></tr>`}</tbody>
      </table></div>${tableFoot(list.length, raw.length)}</div>`

  return `${pageHead('Setup', 'Catalogue', viewToggle)}
    <button type="button" class="btn-fab btn-fab-plus" data-action="catalog-add" title="${esc(catalogAddLabel)}" aria-label="${esc(catalogAddLabel)}"><span class="fab-plus">+</span></button>
    <div class="tabs">
      <button type="button" class="tab ${tab === 'garments' ? 'active' : ''}" data-cat-tab="garments">Garments</button>
      <button type="button" class="tab ${tab === 'services' ? 'active' : ''}" data-cat-tab="services">Services</button>
    </div>
    ${viewMode === 'card' ? `
      <div class="cat-card-filters">
        <input id="cat-f-name" type="text" placeholder="${esc(searchPh)}" value="${esc(filters.name || '')}" />
        <select id="cat-f-status">
          <option value="">All statuses</option>
          <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" data-action="catalog-clear-filters">Clear</button>
      </div>
      ${body}
      ${tableFoot(list.length, raw.length)}`
      : body}`
}

function catalogActionIcons() {
  return {
    edit: `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M10 4l2 2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
    disable: `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.2 4.2l7.6 7.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    enable: `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 8.2l1.8 1.8 3.4-3.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    del: `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 4.5h9M6.5 4.5V3.2h3v1.3M5.2 4.5l.6 8.3h4.4l.6-8.3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  }
}

function customerActionIcons() {
  return {
    pay: `<svg class="cust-act-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.35"/><path d="M1.5 6.5h13M4.5 10h3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`,
    history: `<svg class="cust-act-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.35"/><path d="M8 5v3.2L10.2 10" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    edit: `<svg class="cust-act-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M11.4 2.6l1.9 1.9L5.2 12.6H3.3v-1.9L11.4 2.6z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M9.9 4.1l1.9 1.9" fill="none" stroke="currentColor" stroke-width="1.35"/></svg>`,
  }
}

function viewSetupRates(state, uiState = {}) {
  const filters = uiState.ratesFilters || {}
  const viewMode = uiState.ratesViewMode === 'card' ? 'card' : 'table'
  const gQ = String(filters.garment || '').trim().toLowerCase()
  const sQ = String(filters.service || '').trim().toLowerCase()
  const statusQ = filters.status || ''
  const cur = businessCurrency(state)
  const ico = catalogActionIcons()
  const enriched = state.rates.map((r) => ({
    ...r,
    garmentName: state.garments.find((x) => x.id === r.garmentId)?.name || r.garmentId,
    serviceName: state.services.find((x) => x.id === r.serviceId)?.name || r.serviceId,
    active: r.active !== false,
  }))
  const list = enriched.filter((r) => {
    if (gQ && !String(r.garmentName).toLowerCase().includes(gQ)) return false
    if (sQ && !String(r.serviceName).toLowerCase().includes(sQ)) return false
    if (statusQ === 'active' && !r.active) return false
    if (statusQ === 'inactive' && r.active) return false
    return true
  })
  const actions = (r) => `
    <div class="cat-actions">
      <button type="button" class="icon-action cat-edit" data-action="rate-edit" data-id="${esc(r.id)}" title="Edit">${ico.edit}</button>
      <button type="button" class="icon-action ${r.active ? 'cat-disable' : 'cat-enable'}" data-action="rate-toggle" data-id="${esc(r.id)}" title="${r.active ? 'Disable' : 'Enable'}">${r.active ? ico.disable : ico.enable}</button>
      <button type="button" class="icon-action cat-delete" data-action="rate-delete" data-id="${esc(r.id)}" title="Delete">${ico.del}</button>
    </div>`
  const viewToggle = `<div class="ord-view-toggle" role="group" aria-label="Rates view">
      <button type="button" class="ord-view-btn ${viewMode === 'table' ? 'active' : ''}" data-action="rates-view" data-mode="table">Table</button>
      <button type="button" class="ord-view-btn ${viewMode === 'card' ? 'active' : ''}" data-action="rates-view" data-mode="card">Card</button>
    </div>`
  const body = viewMode === 'card'
    ? `<div class="cat-card-grid">
        ${list.map((r) => `
          <article class="cat-card ${r.active ? '' : 'is-inactive'}">
            <div class="cat-card-top">
              <strong>${esc(r.garmentName)}</strong>
              ${badge(r.active ? 'Active' : 'Inactive', r.active ? 'ok' : 'muted')}
            </div>
            <div class="cat-card-meta">${esc(r.serviceName)} · ${money(r.amount, cur)}</div>
            <div class="cat-card-meta">Effective ${esc(r.effectiveDate || '—')}</div>
            ${actions(r)}
          </article>`).join('') || `<div class="empty">No matching rates</div>`}
      </div>`
    : `<div class="panel cat-panel"><div class="table-wrap"><table class="data-table cat-table rates-table">
        <thead>
          <tr>
            <th>Garment</th><th>Service</th><th>Amount</th><th>Currency</th><th>Effective</th><th>Status</th>
            <th class="th-actions">Actions</th>
          </tr>
          <tr class="filter-row">
            <th><input id="rate-f-garment" type="text" placeholder="Search garment…" value="${esc(filters.garment || '')}" /></th>
            <th><input id="rate-f-service" type="text" placeholder="Search service…" value="${esc(filters.service || '')}" /></th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th>
              <select id="rate-f-status">
                <option value="">All statuses</option>
                <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
                <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </th>
            <th class="th-actions">
              <button type="button" class="icon-action cat-clear" data-action="rates-clear-filters" title="Clear filters">✕</button>
            </th>
          </tr>
        </thead>
        <tbody>${list.map((r) => `<tr class="${r.active ? '' : 'is-inactive'}">
          <td><strong class="cat-name">${esc(r.garmentName)}</strong></td>
          <td>${esc(r.serviceName)}</td>
          <td>${money(r.amount, cur)}</td>
          <td>${esc(cur)}</td>
          <td>${esc(r.effectiveDate || '—')}</td>
          <td>${badge(r.active ? 'Active' : 'Inactive', r.active ? 'ok' : 'muted')}</td>
          <td class="row-actions">${actions(r)}</td>
        </tr>`).join('') || `<tr><td colspan="7"><div class="empty">No matching rates</div></td></tr>`}</tbody>
      </table></div>${tableFoot(list.length, state.rates.length)}</div>`

  return `${pageHead('Setup', 'Rates', viewToggle)}
    <button type="button" class="btn-fab btn-fab-plus" data-action="rate-add" title="Add rate" aria-label="Add rate"><span class="fab-plus">+</span></button>
    ${viewMode === 'card' ? `
      <div class="cat-card-filters">
        <input id="rate-f-garment" type="text" placeholder="Search garment…" value="${esc(filters.garment || '')}" />
        <input id="rate-f-service" type="text" placeholder="Search service…" value="${esc(filters.service || '')}" />
        <select id="rate-f-status">
          <option value="">All statuses</option>
          <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" data-action="rates-clear-filters">Clear</button>
      </div>
      ${body}
      ${tableFoot(list.length, state.rates.length)}`
      : body}`
}

function viewSetupDiscounts(state, uiState = {}) {
  const filters = uiState.discountsFilters || {}
  const viewMode = uiState.discountsViewMode === 'card' ? 'card' : 'table'
  const nameQ = String(filters.name || '').trim().toLowerCase()
  const typeQ = filters.type || ''
  const statusQ = filters.status || ''
  const ico = catalogActionIcons()
  const list = [...state.discounts].filter((d) => {
    if (nameQ && !String(d.name || '').toLowerCase().includes(nameQ)) return false
    if (typeQ && d.type !== typeQ) return false
    if (statusQ === 'active' && !d.active) return false
    if (statusQ === 'inactive' && d.active) return false
    return true
  })
  const valueLabel = (d) => d.type === 'percentage' ? `${d.value}%` : money(d.value, businessCurrency(state))
  const actions = (d) => `
    <div class="cat-actions">
      <button type="button" class="icon-action cat-edit" data-action="discount-edit" data-id="${esc(d.id)}" title="Edit">${ico.edit}</button>
      <button type="button" class="icon-action ${d.active ? 'cat-disable' : 'cat-enable'}" data-action="discount-toggle" data-id="${esc(d.id)}" title="${d.active ? 'Disable' : 'Enable'}">${d.active ? ico.disable : ico.enable}</button>
      <button type="button" class="icon-action cat-delete" data-action="discount-delete" data-id="${esc(d.id)}" title="Delete">${ico.del}</button>
    </div>`
  const viewToggle = `<div class="ord-view-toggle" role="group" aria-label="Discounts view">
      <button type="button" class="ord-view-btn ${viewMode === 'table' ? 'active' : ''}" data-action="discounts-view" data-mode="table">Table</button>
      <button type="button" class="ord-view-btn ${viewMode === 'card' ? 'active' : ''}" data-action="discounts-view" data-mode="card">Card</button>
    </div>`
  const body = viewMode === 'card'
    ? `<div class="cat-card-grid">
        ${list.map((d) => `
          <article class="cat-card ${d.active ? '' : 'is-inactive'}">
            <div class="cat-card-top">
              <strong>${esc(d.name)}</strong>
              ${badge(d.active ? 'Active' : 'Inactive', d.active ? 'ok' : 'muted')}
            </div>
            <div class="cat-card-meta">${esc(d.type)} · ${valueLabel(d)}</div>
            ${actions(d)}
          </article>`).join('') || `<div class="empty">No matching discounts</div>`}
      </div>`
    : `<div class="panel cat-panel"><div class="table-wrap"><table class="data-table cat-table">
        <thead>
          <tr>
            <th>Name</th><th>Type</th><th>Value</th><th>Status</th>
            <th class="th-actions">Actions</th>
          </tr>
          <tr class="filter-row">
            <th><input id="disc-f-name" type="text" placeholder="Search discounts…" value="${esc(filters.name || '')}" /></th>
            <th>
              <select id="disc-f-type">
                <option value="">All types</option>
                <option value="fixed" ${typeQ === 'fixed' ? 'selected' : ''}>Fixed</option>
                <option value="percentage" ${typeQ === 'percentage' ? 'selected' : ''}>Percentage</option>
              </select>
            </th>
            <th><input type="text" placeholder="—" disabled /></th>
            <th>
              <select id="disc-f-status">
                <option value="">All statuses</option>
                <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
                <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </th>
            <th class="th-actions">
              <button type="button" class="icon-action cat-clear" data-action="discounts-clear-filters" title="Clear filters">✕</button>
            </th>
          </tr>
        </thead>
        <tbody>${list.map((d) => `<tr class="${d.active ? '' : 'is-inactive'}">
          <td><strong class="cat-name">${esc(d.name)}</strong></td>
          <td>${esc(d.type)}</td>
          <td>${valueLabel(d)}</td>
          <td>${badge(d.active ? 'Active' : 'Inactive', d.active ? 'ok' : 'muted')}</td>
          <td class="row-actions">${actions(d)}</td>
        </tr>`).join('') || `<tr><td colspan="5"><div class="empty">No matching discounts</div></td></tr>`}</tbody>
      </table></div>${tableFoot(list.length, state.discounts.length)}</div>`

  return `${pageHead('Setup', 'Discounts', viewToggle)}
    <button type="button" class="btn-fab btn-fab-plus" data-action="discount-add" title="Add discount" aria-label="Add discount"><span class="fab-plus">+</span></button>
    ${viewMode === 'card' ? `
      <div class="cat-card-filters">
        <input id="disc-f-name" type="text" placeholder="Search discounts…" value="${esc(filters.name || '')}" />
        <select id="disc-f-type">
          <option value="">All types</option>
          <option value="fixed" ${typeQ === 'fixed' ? 'selected' : ''}>Fixed</option>
          <option value="percentage" ${typeQ === 'percentage' ? 'selected' : ''}>Percentage</option>
        </select>
        <select id="disc-f-status">
          <option value="">All statuses</option>
          <option value="active" ${statusQ === 'active' ? 'selected' : ''}>Active</option>
          <option value="inactive" ${statusQ === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" data-action="discounts-clear-filters">Clear</button>
      </div>
      ${body}
      ${tableFoot(list.length, state.discounts.length)}`
      : body}`
}

function viewSetupWorkflow(state) {
  return `${pageHead('Setup', 'Workflow Settings')}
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
  return `${pageHead('Setup', 'System Reset')}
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
        <td>${esc(o.orderNumber)}</td><td>${formatDate(o.createdAt, businessTimeZone(state))}</td>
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
  const invDate = formatDate(order.createdAt, businessTimeZone(state), { day: '2-digit', month: '2-digit', year: 'numeric' })
  const trn = biz.trn || '104078860400003'
  const vatRate = Number(biz.vatPercent) >= 0 ? Number(biz.vatPercent) : 5
  const createdBy = state.session?.name || 'System'

  if (type === 'tags') {
    return `${pageHead('Print', 'Garment Tags', `<button class="btn btn-primary" onclick="window.print()">Print</button>`)}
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

  return `${pageHead('Print', 'Tax Invoice', `<button class="btn btn-primary" onclick="window.print()">Print / Save PDF</button>`)}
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
  const customer = state.customers.find((x) => x.id === customerId)
  if (!customer) return '<div class="empty">Customer not found</div>'
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const orders = state.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  const due = customerOutstandingDue(state.orders, customerId)
  const addr = [customer.building, customer.door ? `Door ${customer.door}` : '', customer.area]
    .filter(Boolean).join(', ')
  return `<div class="cust-hist" data-cust-hist-print>
    <div class="cust-hist-head">
      <span class="cust-hist-name">${esc(customer.name)}</span>
      <span class="cust-hist-meta">${esc(customer.mobile || '')}</span>
      <span class="cust-hist-meta">${esc(addr)}</span>
      <span class="cust-hist-due">Due: ${m(due)}</span>
    </div>
    <div class="cust-hist-timeline">
      ${orders.map((o) => {
        const pcs = (o.items || []).reduce((s, it) => s + (Number(it.quantity) || 0), 0)
        const when = new Date(o.createdAt)
        const dateLabel = formatDate(when, businessTimeZone(state), { month: 'short', day: 'numeric', year: 'numeric' })
        const timeLabel = formatTime(when, businessTimeZone(state))
        const oDue = orderDue(o)
        return `<article class="cust-hist-tl-item">
          <div class="cust-hist-tl-rail" aria-hidden="true"><span class="cust-hist-tl-dot"></span></div>
          <div class="cust-hist-tl-card">
            <div class="cust-hist-tl-top">
              <strong class="cust-hist-tl-order">${esc(o.orderNumber)}</strong>
              ${badge(o.laundryStatus)}
              ${badge(o.paymentStatus)}
            </div>
            <div class="cust-hist-tl-when">${esc(dateLabel)} · ${esc(timeLabel)}</div>
            <div class="cust-hist-tl-stats">
              <span><em>Pieces</em>${pcs}</span>
              <span><em>Total</em>${m(o.total)}</span>
              <span><em>Due</em>${m(oDue)}</span>
            </div>
          </div>
        </article>`
      }).join('') || `<div class="empty">No orders</div>`}
    </div>
  </div>`
}

/** Unpaid orders picker for customer-level payment */
function viewCustomerPayment(state, customerId) {
  const customer = state.customers.find((x) => x.id === customerId)
  if (!customer) return '<div class="empty">Customer not found</div>'
  const cur = state.business.currency
  const m = (n) => money(n, cur)
  const unpaid = state.orders
    .filter((o) => o.customerId === customerId && orderDue(o) > 0.001)
    .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
  const totalDue = unpaid.reduce((s, o) => s + orderDue(o), 0)
  const credit = customerAvailableCredit(state.creditLedger, customerId)
  return `<div class="cust-pay" data-customer-id="${esc(customerId)}" data-currency="${esc(cur)}">
    <div class="cust-pay-head">
      <div>
        <strong>${esc(customer.name)}</strong>
        <span>${esc(customer.mobile || '')}</span>
      </div>
      <div class="cust-pay-head-due">Outstanding <strong>${m(totalDue)}</strong></div>
    </div>
    ${unpaid.length ? `
      <div class="cust-pay-list-h">
        <label class="cust-pay-check-all">
          <input type="checkbox" id="cpay-all" checked />
          <span>Unpaid orders</span>
        </label>
        <span class="muted">${unpaid.length} open</span>
      </div>
      <div class="table-wrap cust-pay-table-wrap"><table class="data-table cust-pay-table">
        <thead>
          <tr>
            <th class="c"></th>
            <th>Order</th>
            <th>Date</th>
            <th>Stage</th>
            <th>Payment</th>
            <th class="r">Total</th>
            <th class="r">Due</th>
          </tr>
        </thead>
        <tbody>
          ${unpaid.map((o) => {
            const due = orderDue(o)
            return `<tr data-order-id="${esc(o.id)}" data-due="${due}">
              <td class="c"><input type="checkbox" class="cpay-order" value="${esc(o.id)}" data-due="${due}" checked /></td>
              <td><strong>${esc(o.orderNumber)}</strong></td>
              <td>${formatDate(o.createdAt, businessTimeZone(state))}</td>
              <td>${badge(stageShortLabel(o.laundryStatus))}</td>
              <td>${badge(o.paymentStatus)}</td>
              <td class="r">${m(o.total)}</td>
              <td class="r"><strong>${m(due)}</strong></td>
            </tr>`
          }).join('')}
        </tbody>
      </table></div>
      <div class="cust-pay-form">
        <div class="field">
          <label>Amount</label>
          <input id="cpay-amt" type="number" min="0" step="0.01" value="${totalDue.toFixed(2)}" />
        </div>
        <div class="field">
          <label>Method</label>
          <select id="cpay-method">${PAYMENT_METHODS.map((x) => `<option>${x}</option>`).join('')}</select>
        </div>
      </div>
      <div class="cust-pay-totals">
        <div class="cust-pay-tot"><span>Due</span><strong id="cpay-due">${m(totalDue)}</strong></div>
        <div class="cust-pay-tot"><span>Paying</span><strong id="cpay-paying">${m(totalDue)}</strong></div>
        <div class="cust-pay-tot" id="cpay-balance-wrap"><span>Balance</span><strong id="cpay-balance">${m(0)}</strong></div>
      </div>
      ${credit > 0 ? `<p class="cust-pay-credit-note">Available Credit: ${m(credit)}</p>` : ''}
      <p class="cust-pay-hint">Payment applies oldest → newest on ticked orders. Extra amount is saved as customer credit.</p>
    ` : `<div class="empty"><strong>No unpaid orders</strong><p>This customer has nothing outstanding.</p></div>`}
  </div>`
}

const V = {
  viewLogin,
  viewDashboard,
  viewCustomerHome,
  viewOrders,
  viewCounterOrder,
  viewPickupRequest,
  viewPickupAssignPage,
  viewPickupCollectPage,
  viewPickupReceivePage,
  viewInProgressPage,
  viewOutForDeliveryPage,
  viewDeliveredPage,
  viewOrderDetail,
  viewCustomers,
  viewStaff,
  viewProcessing,
  viewAssignments,
  viewStops,
  viewCollect,
  viewDeliveryActivity,
  viewReports,
  viewCalendarDayDetail,
  viewNotifications,
  viewAccount,
  viewReceipts,
  viewPrint,
  viewSetupBusiness,
  viewSetupCatalog,
  viewSetupRates,
  viewSetupDiscounts,
  viewSetupWorkflow,
  viewSetupSystem,
  viewCustomerHistory,
  viewNotificationReport,
  viewCustomerPayment,
}
