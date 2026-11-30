function normalizeBusiness(business = {}) {
  return {
    ...business,
    currency: String(business.currency || 'AED').toUpperCase() || 'AED',
    timeZone: String(business.timeZone || business.timezone || 'Asia/Dubai').trim() || 'Asia/Dubai',
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      const theme = JSON.parse(localStorage.getItem(THEME_KEY) || '{}')
      return {
        ...data,
        business: normalizeBusiness(data.business),
        theme: theme.theme || data.theme || 'light',
        accent: theme.accent || data.accent || '#1f9d57',
      }
    }
  } catch { /* */ }
  const seed = createSeed()
  seed.business = normalizeBusiness(seed.business)
  try {
    const theme = JSON.parse(localStorage.getItem(THEME_KEY) || '{}')
    seed.theme = theme.theme || 'light'
    seed.accent = theme.accent || '#1f9d57'
  } catch { /* */ }
  return seed
}

function persist(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  localStorage.setItem(THEME_KEY, JSON.stringify({ theme: state.theme, accent: state.accent }))
}

function applyTheme(state) {
  const theme = state.theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'graphite' : 'light')
    : state.theme === 'graphite' ? 'graphite' : 'light'
  const accent = state.accent || '#1f9d57'
  document.documentElement.setAttribute('data-theme', theme === 'graphite' ? 'graphite' : 'light')
  document.documentElement.style.setProperty('--g360-green', accent)
  document.documentElement.style.setProperty('--g360-green-dark', accent)
  document.documentElement.style.setProperty(
    '--g360-green-soft',
    theme === 'graphite' ? `${accent}2e` : `${accent}1f`,
  )
  document.documentElement.style.setProperty('--g360-focus-ring', `${accent}33`)
}

function refreshPay(order) {
  return { ...order, paymentStatus: derivePaymentStatus(order) }
}

function buildTags(orderId, customerCode, items, startPiece) {
  const tags = []
  let p = startPiece
  items.forEach((item) => {
    for (let i = 0; i < item.quantity; i++) {
      tags.push({
        id: uid('tag'), orderId, itemId: item.id, customerCode,
        pieceNumber: p, tagId: `P-${String(p).padStart(5, '0')}`,
      })
      p++
    }
  })
  return { tags, next: p }
}

function createStore(onChange) {
  let state = load()
  applyTheme(state)

  function set(patch) {
    state = typeof patch === 'function' ? patch(state) : { ...state, ...patch }
    persist(state)
    applyTheme(state)
    onChange(state)
  }

  function toast(message, kind = 'ok') {
    window.dispatchEvent(new CustomEvent('ld-toast', { detail: { message, kind } }))
  }

  function actor() { return state.session }

  function priceLines(rawLines) {
    const asOf = todayYmd(businessTimeZone(state))
    return rawLines.filter((l) => l.quantity > 0).map((l) => {
      const rate = getEffectiveRate(state.rates, l.garmentId, l.serviceId, asOf)
      const garment = state.garments.find((g) => g.id === l.garmentId)
      const service = state.services.find((s) => s.id === l.serviceId)
      const unitRate = rate?.amount ?? 0
      return {
        id: uid('oi'),
        garmentId: l.garmentId, garmentName: garment?.name || l.garmentId,
        serviceId: l.serviceId, serviceName: service?.name || l.serviceId,
        quantity: Number(l.quantity), unitRate, lineTotal: unitRate * Number(l.quantity),
      }
    })
  }

  const api = {
    getState: () => state,
    set,
    toast,

    login(identifier, pin) {
      const attemptsRaw = JSON.parse(localStorage.getItem(LOGIN_ATTEMPTS_KEY) || '{}')
      const key = String(identifier || '').trim().toLowerCase()
      const now = Date.now()
      const windowMs = 10 * 60 * 1000
      let entry = attemptsRaw[key] || { fails: [], blockedUntil: 0 }
      entry.fails = (entry.fails || []).filter((t) => now - t < windowMs)
      if (entry.blockedUntil && now < entry.blockedUntil) {
        return { ok: false, message: 'Too many failed attempts. Please try again later.' }
      }
      if (!/^\d{6}$/.test(pin || '')) return { ok: false, message: 'PIN must be exactly six digits.' }

      const staffHit = state.staff.find(
        (s) => s.enabled && (s.login.toLowerCase() === key || s.mobile === identifier.trim()) && s.pin === pin
      )
      const custHit = state.customers.find(
        (c) => (c.mobile === identifier.trim() || c.code.toLowerCase() === key) && c.pin === pin
      )

      if (staffHit) {
        attemptsRaw[key] = { fails: [], blockedUntil: 0 }
        localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(attemptsRaw))
        const session = { type: 'staff', id: staffHit.id, name: staffHit.name, role: staffHit.role, login: staffHit.login }
        set({ session })
        return { ok: true, path: LANDING[staffHit.role] }
      }
      if (custHit) {
        if (!custHit.accessEnabled) return { ok: false, message: 'Customer portal access is disabled. Contact the laundry.' }
        attemptsRaw[key] = { fails: [], blockedUntil: 0 }
        localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(attemptsRaw))
        const session = { type: 'customer', id: custHit.id, name: custHit.name, role: ROLES.CUSTOMER, customerId: custHit.id }
        set({ session })
        return { ok: true, path: LANDING[ROLES.CUSTOMER] }
      }
      entry.fails.push(now)
      if (entry.fails.length >= 5) {
        entry.blockedUntil = now + windowMs
        attemptsRaw[key] = entry
        localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(attemptsRaw))
        return { ok: false, message: 'Too many failed attempts. Please try again later.' }
      }
      attemptsRaw[key] = entry
      localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(attemptsRaw))
      return { ok: false, message: 'Invalid credentials.' }
    },

    logout() { set({ session: null }) },

    saveTheme(theme, accent) {
      set({ theme, accent })
      toast('Theme preference saved')
    },

    resetDemoData() {
      const seed = createSeed()
      seed.session = state.session
      seed.theme = state.theme
      seed.accent = state.accent
      set(seed)
      toast('Demo operational data reset')
    },

    createCustomer(payload) {
      const customer = {
        id: uid('c'),
        code: `C-${1000 + state.customers.length + 1}`,
        pin: payload.pin || '444444',
        accessEnabled: true,
        createdAt: new Date().toISOString(),
        notes: '',
        ...payload,
      }
      set({ customers: [...state.customers, customer] })
      toast(`Customer ${customer.name} created`)
      return customer
    },

    updateCustomer(customer) {
      set({ customers: state.customers.map((c) => (c.id === customer.id ? customer : c)) })
      toast('Customer updated')
    },

    saveStaff(payload, generatedPin) {
      const staffMember = { enabled: true, ...payload, id: payload.id || uid('u') }
      const exists = state.staff.some((s) => s.id === staffMember.id)
      set({
        staff: exists
          ? state.staff.map((s) => (s.id === staffMember.id ? staffMember : s))
          : [...state.staff, staffMember],
      })
      toast(generatedPin ? `Staff saved. PIN: ${generatedPin}` : 'Staff saved')
      return staffMember
    },

    createCounterOrder({ customerId, lines, discountId, paymentAmount, paymentMethod }) {
      const customer = state.customers.find((c) => c.id === customerId)
      if (!customer) return { ok: false, message: 'Customer required' }
      const items = priceLines(lines)
      if (!items.length) return { ok: false, message: 'Add at least one garment quantity' }
      const discount = state.discounts.find((d) => d.id === discountId && d.active)
      const { subtotal, discountAmount, total } = calcOrderTotals({ lines: items, discount })
      const seq = state.settings.orderSeq
      const orderId = uid('o')
      const { tags, next } = buildTags(orderId, customer.code, items, state.settings.pieceSeq)
      let order = {
        id: orderId,
        orderNumber: `LD-${String(seq).padStart(5, '0')}`,
        customerId: customer.id, customerCode: customer.code, customerName: customer.name,
        channel: 'counter', laundryStatus: 'Received', createdAt: new Date().toISOString(),
        assignedDeliveryId: null,
        addressSnapshot: `${customer.building}, Door ${customer.door}, ${customer.area}`,
        items, tags, subtotal, discountAmount, discountName: discount?.name || null, total,
        creditApplied: 0, payments: [],
        events: [{ id: uid('e'), from: null, to: 'Received', actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(), note: 'Counter intake' }],
        notes: '', paymentStatus: 'Unpaid',
      }
      let ledger = [...state.creditLedger]
      const payAmt = Number(paymentAmount) || 0
      if (payAmt > 0) {
        const applied = Math.min(total, payAmt)
        const excess = payAmt - applied
        order.payments = [{
          id: uid('p'), orderId, customerId: customer.id, amount: applied,
          method: paymentMethod || 'Cash', context: 'counter',
          actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
        }]
        if (excess > 0) {
          const bal = customerAvailableCredit(ledger, customer.id) + excess
          ledger.push({ id: uid('cl'), customerId: customer.id, direction: 'credit', amount: excess, reference: `Excess on ${order.orderNumber}`, balanceAfter: bal, at: new Date().toISOString() })
        }
      }
      order = refreshPay(order)
      set({
        orders: [...state.orders, order],
        creditLedger: ledger,
        settings: { ...state.settings, orderSeq: seq + 1, pieceSeq: next },
      })
      toast(`Order ${order.orderNumber} created`)
      return { ok: true, order }
    },

    createPickupRequest({ customerId, preferredTime, landmark, notes, assignedDeliveryId }) {
      const customer = state.customers.find((c) => c.id === customerId)
      if (!customer) return { ok: false, message: 'Customer required' }
      const seq = state.settings.orderSeq
      const order = {
        id: uid('o'),
        orderNumber: `LD-${String(seq).padStart(5, '0')}`,
        customerId: customer.id, customerCode: customer.code, customerName: customer.name,
        channel: 'pickup', laundryStatus: 'Pickup Requested', createdAt: new Date().toISOString(),
        assignedDeliveryId: assignedDeliveryId || null,
        preferredTime: preferredTime || '', landmark: landmark || '', notes: notes || '',
        addressSnapshot: `${customer.building}, Door ${customer.door}, ${customer.area}`,
        items: [], tags: [], subtotal: 0, discountAmount: 0, total: 0, creditApplied: 0, payments: [],
        events: [{ id: uid('e'), from: null, to: 'Pickup Requested', actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString() }],
        paymentStatus: 'Unpaid',
      }
      const notifications = [{
        id: uid('n'),
        recipientId: assignedDeliveryId || 'u-manager',
        category: assignedDeliveryId ? 'pickup_assigned' : 'pickup_created',
        title: assignedDeliveryId ? 'Pickup assigned' : 'Pickup created',
        body: `${order.orderNumber} ${customer.name}`,
        relatedOrderId: order.id, read: false, at: new Date().toISOString(),
      }, ...state.notifications]
      set({
        orders: [...state.orders, order],
        settings: { ...state.settings, orderSeq: seq + 1 },
        notifications,
      })
      toast(`Pickup ${order.orderNumber} saved`)
      return { ok: true, order }
    },

    collectDoorstep({ orderId, lines, paymentAmount, paymentMethod }) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return { ok: false, message: 'Order not found' }
      if (actor()?.role === ROLES.DELIVERY && order.assignedDeliveryId !== actor().id) {
        return { ok: false, message: 'Not assigned to you' }
      }
      if (!['Pickup Requested', 'Collected'].includes(order.laundryStatus)
        && !(order.events || []).some((e) => e.to === 'Collected')) {
        return { ok: false, message: 'Order is not in collection stage' }
      }
      const items = priceLines(lines)
      if (!items.length) return { ok: false, message: 'Capture at least one garment' }
      const { subtotal, total } = calcOrderTotals({ lines: items, discount: null })
      const { tags, next } = buildTags(order.id, order.customerCode, items, state.settings.pieceSeq)
      const alreadyCollected = order.laundryStatus === 'Collected'
        || (order.events || []).some((e) => e.to === 'Collected')
      const nextStatus = order.laundryStatus === 'Pickup Requested' || order.laundryStatus === 'Collected'
        ? 'Collected'
        : order.laundryStatus
      let nextOrder = {
        ...order, items, tags, subtotal, discountAmount: 0, total, laundryStatus: nextStatus,
        events: alreadyCollected
          ? [...order.events]
          : [...order.events, {
            id: uid('e'), from: order.laundryStatus, to: 'Collected',
            actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
            note: 'Doorstep collection',
          }],
      }
      let ledger = [...state.creditLedger]
      const payAmt = Number(paymentAmount) || 0
      if (payAmt > 0) {
        const applied = Math.min(total, payAmt)
        const excess = payAmt - applied
        nextOrder.payments = [...(order.payments || []), {
          id: uid('p'), orderId: order.id, customerId: order.customerId, amount: applied,
          method: paymentMethod || 'Cash', context: 'doorstep',
          actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
        }]
        if (excess > 0) {
          const bal = customerAvailableCredit(ledger, order.customerId) + excess
          ledger.push({ id: uid('cl'), customerId: order.customerId, direction: 'credit', amount: excess, reference: `Excess on ${order.orderNumber}`, balanceAfter: bal, at: new Date().toISOString() })
        }
      }
      nextOrder = refreshPay(nextOrder)
      set({
        orders: state.orders.map((o) => (o.id === orderId ? nextOrder : o)),
        creditLedger: ledger,
        settings: { ...state.settings, pieceSeq: next },
      })
      toast('Collection saved')
      return { ok: true, order: nextOrder }
    },

    assignPickups(orderIds, deliveryId) {
      set({
        orders: state.orders.map((o) => (orderIds.includes(o.id) ? { ...o, assignedDeliveryId: deliveryId } : o)),
        notifications: [{
          id: uid('n'), recipientId: deliveryId, category: 'pickup_assigned',
          title: 'Pickups assigned', body: `${orderIds.length} stop(s) assigned to you`,
          relatedOrderId: orderIds[0], read: false, at: new Date().toISOString(),
        }, ...state.notifications],
      })
      toast(`Assigned ${orderIds.length} pickup(s)`)
    },

    assignDelivery(orderId, deliveryId) {
      return this.assignDeliveries([orderId], deliveryId)
    },

    assignDeliveries(orderIds, deliveryId) {
      const ids = (orderIds || []).filter(Boolean)
      if (!ids.length || !deliveryId) return
      const a = actor()
      let count = 0
      const orders = state.orders.map((o) => {
        if (!ids.includes(o.id)) return o
        count += 1
        let next = { ...o, assignedDeliveryId: deliveryId }
        if (o.laundryStatus === 'Ready') {
          next = {
            ...next,
            laundryStatus: 'Out for Delivery',
            events: [...o.events, {
              id: uid('e'), from: 'Ready', to: 'Out for Delivery',
              actorId: a?.id, actorName: a?.name, at: new Date().toISOString(),
            }],
          }
        }
        return next
      })
      set({ orders })
      toast(count === 1 ? 'Delivery assigned' : `Assigned ${count} delivery(ies)`)
    },

    progressStage(orderId, targetStage, note = '') {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return { ok: false }
      const mode = state.settings.workflowMode
      if (!canSkipTo(order, mode, targetStage)) {
        return { ok: false, message: 'Invalid next stage' }
      }
      const nextOrder = {
        ...order, laundryStatus: targetStage,
        events: [...order.events, {
          id: uid('e'), from: order.laundryStatus, to: targetStage,
          actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
          ...(note ? { note: String(note).trim() } : {}),
        }],
      }
      let notifications = state.notifications
      if (targetStage === 'Ready') {
        notifications = [{
          id: uid('n'), recipientId: 'u-manager', category: 'order_ready',
          title: 'Order ready', body: `${order.orderNumber} is Ready`,
          relatedOrderId: order.id, read: false, at: new Date().toISOString(),
        }, ...notifications]
      }
      set({ orders: state.orders.map((o) => (o.id === orderId ? nextOrder : o)), notifications })
      toast(`Moved to ${targetStage}`)
      return { ok: true }
    },

    recordPayment({ orderId, amount, method, context = 'manual' }) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return { ok: false }
      const payAmt = Number(amount) || 0
      if (payAmt <= 0) return { ok: false, message: 'Enter amount' }
      const due = orderDue(order)
      const applied = Math.min(due, payAmt)
      const excess = payAmt - applied
      let next = {
        ...order,
        payments: [...(order.payments || []), {
          id: uid('p'), orderId, customerId: order.customerId, amount: applied,
          method: method || 'Cash', context,
          actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
        }],
      }
      next = refreshPay(next)
      let ledger = [...state.creditLedger]
      if (excess > 0) {
        const bal = customerAvailableCredit(ledger, order.customerId) + excess
        ledger.push({ id: uid('cl'), customerId: order.customerId, direction: 'credit', amount: excess, reference: `Excess on ${order.orderNumber}`, balanceAfter: bal, at: new Date().toISOString() })
      }
      set({ orders: state.orders.map((o) => (o.id === orderId ? next : o)), creditLedger: ledger })
      toast(excess > 0 ? `Paid ${applied.toFixed(2)}; ${excess.toFixed(2)} credited` : 'Payment recorded')
      return { ok: true }
    },

    recordCustomerPayment({ customerId, amount, method, orderIds = null }) {
      let remaining = Number(amount) || 0
      if (remaining <= 0) return { ok: false, message: 'Enter amount' }
      const idSet = Array.isArray(orderIds) && orderIds.length
        ? new Set(orderIds.map(String))
        : null
      const dues = state.orders
        .filter((o) => o.customerId === customerId && orderDue(o) > 0.001)
        .filter((o) => !idSet || idSet.has(o.id))
        .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))
      if (!dues.length) return { ok: false, message: 'Select at least one unpaid order' }
      let orders = [...state.orders]
      let ledger = [...state.creditLedger]
      let appliedTotal = 0
      dues.forEach((o) => {
        if (remaining <= 0) return
        const due = orderDue(o)
        const applied = Math.min(due, remaining)
        remaining -= applied
        appliedTotal += applied
        orders = orders.map((ord) => {
          if (ord.id !== o.id) return ord
          return refreshPay({
            ...ord,
            payments: [...(ord.payments || []), {
              id: uid('p'), orderId: ord.id, customerId, amount: applied,
              method: method || 'Cash', context: 'customer',
              actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
            }],
          })
        })
      })
      if (remaining > 0) {
        const bal = customerAvailableCredit(ledger, customerId) + remaining
        ledger.push({ id: uid('cl'), customerId, direction: 'credit', amount: remaining, reference: 'Customer advance', balanceAfter: bal, at: new Date().toISOString() })
      }
      set({ orders, creditLedger: ledger })
      toast(remaining > 0
        ? `Applied ${appliedTotal.toFixed(2)}; ${remaining.toFixed(2)} credited`
        : 'Customer payment applied')
      return { ok: true, applied: appliedTotal, credited: remaining }
    },

    applyCreditToOrder(orderId, amount) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return { ok: false }
      const available = customerAvailableCredit(state.creditLedger, order.customerId)
      const due = orderDue(order)
      const use = Math.min(Number(amount) || 0, available, due)
      if (use <= 0) return { ok: false, message: 'No credit to apply' }
      const next = refreshPay({ ...order, creditApplied: (Number(order.creditApplied) || 0) + use })
      const bal = available - use
      set({
        orders: state.orders.map((o) => (o.id === orderId ? next : o)),
        creditLedger: [...state.creditLedger, {
          id: uid('cl'), customerId: order.customerId, direction: 'debit', amount: use,
          reference: `Applied to ${order.orderNumber}`, balanceAfter: bal, at: new Date().toISOString(),
        }],
      })
      toast(`Applied ${use.toFixed(2)} credit`)
      return { ok: true }
    },

    confirmHandover({ orderId, amount, method }) {
      const order = state.orders.find((o) => o.id === orderId)
      if (!order) return { ok: false }
      if (actor()?.role === ROLES.DELIVERY && order.assignedDeliveryId !== actor().id) {
        return { ok: false, message: 'Not assigned to you' }
      }
      let next = {
        ...order, laundryStatus: 'Delivered',
        events: [...order.events, { id: uid('e'), from: order.laundryStatus, to: 'Delivered', actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(), note: 'Handover confirmed' }],
      }
      const payAmt = Number(amount) || 0
      let ledger = [...state.creditLedger]
      if (payAmt > 0) {
        const due = orderDue(order)
        const applied = Math.min(due, payAmt)
        const excess = payAmt - applied
        next.payments = [...(order.payments || []), {
          id: uid('p'), orderId, customerId: order.customerId, amount: applied,
          method: method || 'Cash', context: 'handover',
          actorId: actor()?.id, actorName: actor()?.name, at: new Date().toISOString(),
        }]
        if (excess > 0) {
          const bal = customerAvailableCredit(ledger, order.customerId) + excess
          ledger.push({ id: uid('cl'), customerId: order.customerId, direction: 'credit', amount: excess, reference: `Excess on ${order.orderNumber}`, balanceAfter: bal, at: new Date().toISOString() })
        }
      }
      next = refreshPay(next)
      set({ orders: state.orders.map((o) => (o.id === orderId ? next : o)), creditLedger: ledger })
      toast('Handover confirmed — Delivered')
      return { ok: true }
    },

    markNotificationRead(id) {
      set({ notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })
    },

    markAllNotificationsRead(ids) {
      const idSet = new Set((ids || []).map(String))
      if (!idSet.size) return
      set({
        notifications: state.notifications.map((n) => (idSet.has(n.id) ? { ...n, read: true } : n)),
      })
      toast('All marked as read')
    },

    dismissNotification(id) {
      set({ notifications: state.notifications.filter((n) => n.id !== id) })
    },

    priceLines,
  }

  return api
}
