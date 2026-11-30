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