function badge(text, tone) {
  return `<span class="badge badge-${tone || statusTone(text)}">${esc(text)}</span>`
}

/** Searchable keyboard-accessible combobox markup */
function searchSelectHtml({ attr, value = '', options = [], placeholder = 'Search…', label = '' }) {
  const selected = options.find((o) => o.id === value)
  const listId = `ssl-${Math.random().toString(36).slice(2, 9)}`
  return `<div class="search-select" data-search-select>
    <input type="hidden" ${attr} value="${esc(value || '')}" />
    <input type="text" class="search-select-input" role="combobox"
      aria-label="${esc(label || placeholder)}"
      aria-expanded="false"
      aria-autocomplete="list"
      aria-controls="${listId}"
      aria-haspopup="listbox"
      placeholder="${esc(placeholder)}"
      value="${esc(selected?.name || '')}"
      autocomplete="off"
      spellcheck="false" />
    <span class="search-select-chev" aria-hidden="true">▾</span>
    <ul class="search-select-list" id="${listId}" role="listbox" hidden></ul>
  </div>`
}

/** Bind all [data-search-select] under root. optionsByAttr: { 'data-cp-garment': [{id,name}] } */
function bindSearchSelects(root, { optionsByAttr = {}, onChange, onAdvance } = {}) {
  root.querySelectorAll('[data-search-select]').forEach((wrap) => {
    const hidden = wrap.querySelector('input[type="hidden"]')
    const input = wrap.querySelector('.search-select-input')
    const list = wrap.querySelector('.search-select-list')
    if (!hidden || !input || !list) return
    const attrName = [...hidden.attributes].find((a) => a.name.startsWith('data-'))?.name || ''
    const options = optionsByAttr[attrName] || []
    let activeIdx = -1
    let open = false

    const optionSearchText = (o) => [o.name, o.code, o.mobile, o.displayName, o.addr, o.search, o.meta]
      .map((v) => String(v || '').toLowerCase()).join(' ')

    const filtered = () => {
      const q = input.value.trim().toLowerCase()
      return options.filter((o) => !q || optionSearchText(o).includes(q))
    }

    const placeList = () => {
      const rect = input.getBoundingClientRect()
      const gap = 4
      const spaceBelow = window.innerHeight - rect.bottom - gap
      const spaceAbove = rect.top - gap
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow
      const maxH = Math.min(240, Math.max(120, openUp ? spaceAbove - 8 : spaceBelow - 8))
      list.style.position = 'fixed'
      list.style.left = `${Math.round(rect.left)}px`
      list.style.width = `${Math.round(rect.width)}px`
      list.style.zIndex = '300'
      list.style.maxHeight = `${maxH}px`
      if (openUp) {
        list.style.top = 'auto'
        list.style.bottom = `${Math.round(window.innerHeight - rect.top + gap)}px`
      } else {
        list.style.bottom = 'auto'
        list.style.top = `${Math.round(rect.bottom + gap)}px`
      }
    }

    const close = () => {
      open = false
      list.hidden = true
      list.classList.remove('is-portal')
      input.setAttribute('aria-expanded', 'false')
      input.removeAttribute('aria-activedescendant')
      activeIdx = -1
      list.querySelectorAll('[role="option"]').forEach((el) => el.classList.remove('active'))
      if (list.parentElement === document.body) wrap.appendChild(list)
      list.style.position = ''
      list.style.left = ''
      list.style.top = ''
      list.style.bottom = ''
      list.style.width = ''
      list.style.maxHeight = ''
      list.style.zIndex = ''
    }

    const renderList = () => {
      const rows = filtered()
      list.innerHTML = rows.length
        ? rows.map((o, i) => `
            <li role="option" id="${esc(list.id)}-opt-${i}"
              class="${hidden.value === o.id ? 'is-selected' : ''}${o.meta ? ' has-meta' : ''}"
              data-id="${esc(o.id)}" data-idx="${i}"
              aria-selected="${hidden.value === o.id ? 'true' : 'false'}">
              <span class="search-select-opt-main">${esc(o.name)}</span>
              ${o.meta ? `<span class="search-select-opt-meta">${esc(o.meta)}</span>` : ''}
            </li>`).join('')
        : `<li class="search-select-empty" role="presentation">No matches</li>`
      activeIdx = rows.findIndex((o) => o.id === hidden.value)
      if (activeIdx < 0 && rows.length) activeIdx = 0
      highlight()
      placeList()
    }

    const highlight = () => {
      list.querySelectorAll('[role="option"]').forEach((el) => {
        const on = Number(el.getAttribute('data-idx')) === activeIdx
        el.classList.toggle('active', on)
        if (on) {
          input.setAttribute('aria-activedescendant', el.id)
          el.scrollIntoView({ block: 'nearest' })
        }
      })
    }

    const openList = () => {
      open = true
      if (list.parentElement !== document.body) document.body.appendChild(list)
      list.classList.add('is-portal')
      list.hidden = false
      input.setAttribute('aria-expanded', 'true')
      renderList()
    }

    const pick = (id) => {
      const opt = options.find((o) => o.id === id)
      hidden.value = id || ''
      input.value = opt?.name || ''
      close()
      onChange?.(hidden)
    }

    input.addEventListener('focus', () => openList())
    input.addEventListener('click', () => openList())
    input.addEventListener('input', () => {
      hidden.value = ''
      openList()
    })
    input.addEventListener('keydown', (e) => {
      const rows = filtered()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (!open) openList()
        else {
          activeIdx = Math.min(rows.length - 1, activeIdx + 1)
          highlight()
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (!open) openList()
        else {
          activeIdx = Math.max(0, activeIdx - 1)
          highlight()
        }
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (open && activeIdx >= 0 && rows[activeIdx]) {
          pick(rows[activeIdx].id)
        } else if (!hidden.value && open && rows.length === 1) {
          pick(rows[0].id)
        } else if (!hidden.value) {
          if (!open) openList()
          return
        } else {
          close()
        }
        onAdvance?.(hidden, input)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        const selected = options.find((o) => o.id === hidden.value)
        input.value = selected?.name || ''
        close()
      } else if (e.key === 'Tab') {
        close()
      } else if (e.key === 'Home' && open) {
        e.preventDefault()
        activeIdx = 0
        highlight()
      } else if (e.key === 'End' && open) {
        e.preventDefault()
        activeIdx = Math.max(0, rows.length - 1)
        highlight()
      }
    })
    list.addEventListener('mousedown', (e) => {
      const opt = e.target.closest('[role="option"]')
      if (!opt) return
      e.preventDefault()
      pick(opt.getAttribute('data-id'))
    })
    input.addEventListener('blur', () => {
      setTimeout(() => {
        if (document.activeElement === input || list.contains(document.activeElement)) return
        const selected = options.find((o) => o.id === hidden.value)
        if (!selected) input.value = ''
        else input.value = selected.name
        close()
      }, 120)
    })
    window.addEventListener('resize', () => { if (open) placeList() })
    window.addEventListener('scroll', () => { if (open) placeList() }, true)
  })
}

function kpi(label, value, sub = '', tone = '') {
  return `<div class="kpi-card ${tone}">
    <div class="kpi-label">${esc(label)}</div>
    <div class="kpi-value">${value}</div>
    ${sub ? `<div class="kpi-sub">${esc(sub)}</div>` : ''}
  </div>`
}

function pageHead(eyebrow, title, actionsHtml = '') {
  return `<div class="page-head">
    <div class="page-head-main">
      <button type="button" class="page-back" data-action="page-back" title="Back" aria-label="Back">←</button>
      <h1>${title}</h1>
    </div>
    ${actionsHtml ? `<div class="page-actions">${actionsHtml}</div>` : ''}
  </div>`
}

function tableFoot(shown, total) {
  const pct = total ? Math.round((shown / total) * 100) : 0
  return `<div class="table-foot"><span>Showing ${shown} of ${total} records</span><div class="bar"><span style="width:${pct}%"></span></div></div>`
}

function qtyCtrl(key, value) {
  const v = Math.max(0, Number(value) || 0)
  return `<div class="qty-ctrl" data-qty-key="${esc(key)}">
    <button type="button" data-qty="-1" aria-label="Decrease">-</button>
    <input type="number" class="qty-ctrl-input" min="0" step="1" inputmode="numeric" value="${v}" aria-label="Quantity" />
    <button type="button" data-qty="1" aria-label="Increase">+</button>
  </div>`
}

function modal(id, title, body, footer) {
  return `<div class="modal-backdrop" data-close-modal="${id}">
    <div class="modal" onclick="event.stopPropagation()">
      <div class="modal-h"><h2>${esc(title)}</h2><button class="icon-btn" data-close-modal="${id}">✕</button></div>
      <div class="modal-b">${body}</div>
      <div class="modal-f">${footer}</div>
    </div>
  </div>`
}

/** Hint shown next to Submit / Save buttons that respond to Ctrl/Cmd+S */
function ctrlSShortcutHtml() {
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '')
  const keys = mac ? '⌘S' : 'Ctrl+S'
  return `<span class="submit-shortcut" title="${keys} to save" aria-hidden="true">${keys.toLowerCase()} to save</span>`
}

/** Click the topmost visible [data-ctrl-s] button on Ctrl/Cmd+S */
function bindGlobalCtrlS() {
  if (window.__g360CtrlSBound) return
  window.__g360CtrlSBound = true
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || (e.key !== 's' && e.key !== 'S')) return
    const btns = [...document.querySelectorAll('[data-ctrl-s]')].filter((b) => {
      if (b.disabled || b.getAttribute('aria-disabled') === 'true') return false
      const r = b.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    })
    if (!btns.length) return
    e.preventDefault()
    e.stopPropagation()
    btns[btns.length - 1].click()
  }, true)
}

function showToast(message, kind = 'ok') {
  const stack = document.getElementById('toasts')
  const el = document.createElement('div')
  el.className = `toast ${kind}`
  el.textContent = message
  stack.appendChild(el)
  setTimeout(() => el.remove(), 3200)
}

/** Progress track stages: pickup = 6, counter = 4 */
function progressTrackStages(order) {
  if (order.channel === 'counter') {
    return ['Received', 'In Progress', 'Out for Delivery', 'Delivered']
  }
  return ['Pickup Requested', 'Collected', 'Received', 'In Progress', 'Out for Delivery', 'Delivered']
}

/** Progress mode cell: status pill + bar + next action (same order content) */
function orderProgressCellHtml(order, mode) {
  const track = progressTrackStages(order)
  const total = track.length
  const status = normalizeStatus(order.laundryStatus)
  const mapped = status === 'Ready' ? 'Out for Delivery' : status
  let idx = track.indexOf(mapped)
  if (idx < 0) idx = 0
  const stepNum = idx + 1
  const pct = Math.round((stepNum / total) * 100)
  const label = stageShortLabel(status)
  const tone = (() => {
    if (status === 'Delivered') return 'ok'
    if (status === 'Out for Delivery') return 'warn'
    if (status === 'In Progress' || status === 'Ready') return 'info'
    if (status === 'Received') return 'ok'
    if (status === 'Collected') return 'warn'
    if (status === 'Pickup Requested') return 'danger'
    return 'muted'
  })()
  const next = (() => {
    if (status === 'Pickup Requested') {
      return order.assignedDeliveryId
        ? { text: 'Collect', action: 'pickup-collect' }
        : { text: 'Assign', href: `#/orders/${order.id}` }
    }
    if (status === 'Collected') return { text: 'Receive', action: 'pickup-receive' }
    if (status === 'Received') return { text: 'Start Progress', action: 'order-progress' }
    if (status === 'In Progress' || status === 'Ready') return { text: 'Out for Del.', action: 'order-dispatch' }
    if (status === 'Out for Delivery') return { text: 'Deliver', action: 'order-dispatch' }
    if (status === 'Delivered') return { text: 'View', action: 'order-delivered' }
    return { text: 'Open', href: `#/orders/${order.id}` }
  })()
  const nextCtl = next.action
    ? `<button type="button" class="ord-progress-next" data-action="${esc(next.action)}" data-id="${esc(order.id)}">${esc(next.text)} ›
      <small>${stepNum}/${total}</small></button>`
    : `<a class="ord-progress-next" href="${esc(next.href)}">${esc(next.text)} ›
      <small>${stepNum}/${total}</small></a>`
  return `<div class="ord-progress">
    <span class="ord-progress-badge tone-${tone}">${esc(label)}</span>
    <div class="ord-progress-track" title="${stepNum}/${total}">
      <span class="ord-progress-fill tone-${tone}" style="width:${pct}%"></span>
    </div>
    ${nextCtl}
  </div>`
}

function orderFlowStepAttrs(order, mode, step, { canAdvance = false, openDrawer = false } = {}) {
  const isCollected = step.stage === 'Collected'
  const isReceived = step.stage === 'Received'
  const isInProgress = step.stage === 'In Progress'
  const isOutForDel = step.stage === 'Out for Delivery'
  const isDelivered = step.stage === 'Delivered'
  const canGo = canAdvance && (step.state === 'pending' || step.state === 'current') && canSkipTo(order, mode, step.stage)
  const canView = openDrawer && (step.state === 'current' || step.state === 'done')
  const collectedDone = isCollected && step.state === 'done'
  const collectedOpen = isCollected && (step.state === 'pending' || step.state === 'current') && (canAdvance || openDrawer)
  const receivedOpen = isReceived && (step.state === 'pending' || step.state === 'current' || step.state === 'done') && (canAdvance || openDrawer || step.state === 'done')
  const progressOpen = isInProgress && (step.state === 'pending' || step.state === 'current' || step.state === 'done') && (canAdvance || openDrawer || step.state === 'done')
  const dispatchOpen = isOutForDel && (step.state === 'pending' || step.state === 'current' || step.state === 'done') && (canAdvance || openDrawer || step.state === 'done')
  const deliveredOpen = isDelivered && (step.state === 'done' || step.state === 'current') && (canAdvance || openDrawer || true)
  const clickable = (isCollected || isReceived || isInProgress || isOutForDel || isDelivered)
    ? (collectedDone || collectedOpen || receivedOpen || progressOpen || dispatchOpen || deliveredOpen || canGo)
    : (canGo || canView)
  let attrs = ''
  if (isCollected && (collectedDone || collectedOpen || canGo)) {
    attrs = ` data-action="pickup-collect" data-id="${esc(order.id)}" type="button"`
  } else if (isReceived && (receivedOpen || canGo)) {
    attrs = ` data-action="pickup-receive" data-id="${esc(order.id)}" type="button"`
  } else if (isInProgress && (progressOpen || canGo)) {
    attrs = ` data-action="order-progress" data-id="${esc(order.id)}" type="button"`
  } else if (isOutForDel && (dispatchOpen || canGo)) {
    attrs = ` data-action="order-dispatch" data-id="${esc(order.id)}" type="button"`
  } else if (isDelivered && deliveredOpen) {
    attrs = ` data-action="order-delivered" data-id="${esc(order.id)}" type="button"`
  } else if (canGo) {
    attrs = ` data-action="stage" data-id="${esc(order.id)}" data-stage="${esc(step.stage)}" type="button"`
  } else if (canView) {
    attrs = ` data-action="order-drawer" data-id="${esc(order.id)}" data-stage="${esc(step.stage)}" data-step-state="${esc(step.state)}" type="button"`
  }
  return { clickable, attrs }
}

/** G360-style horizontal stage flow for an order row */
function orderFlowHtml(order, mode, { canAdvance = false, openDrawer = false } = {}) {
  const steps = flowStepStates(order, mode).filter((s) => s.stage !== 'Ready')
  const icon = { done: '✓', current: '●', pending: '', skipped: '–' }

  return `<div class="order-flow" title="Laundry stage flow">
    ${steps.map((step, i) => {
      const { clickable, attrs } = orderFlowStepAttrs(order, mode, step, { canAdvance, openDrawer })
      const cls = `order-flow-step ${step.state}${clickable ? ' clickable' : ''}`
      const tag = clickable ? 'button' : 'span'
      const prev = steps[i - 1]
      const lineCls = i > 0
        ? `order-flow-line ${prev && (prev.state === 'done' || prev.state === 'current') ? prev.state : ''}`
        : ''
      const line = i > 0 ? `<span class="${lineCls}" aria-hidden="true"></span>` : ''
      const ico = icon[step.state] || ''
      return `${line}<${tag} class="${cls}"${attrs}><span class="ico" aria-hidden="true">${ico}</span><span class="lbl">${esc(stageShortLabel(step.stage))}</span></${tag}>`
    }).join('')}
  </div>`
}

/** Modern card stepper — pickup 6 / counter 4, same stage actions; no Ready chip */
function orderModernFlowHtml(order, mode, { canAdvance = false, openDrawer = false } = {}) {
  const track = new Set(progressTrackStages(order).filter((s) => s !== 'Ready'))
  const steps = flowStepStates(order, mode).filter((s) => track.has(s.stage) && s.stage !== 'Ready')
  const icon = { done: '✓', current: '◷', pending: '○', skipped: '–' }
  return `<div class="modern-flow" title="Laundry stage flow">
    ${steps.map((step, i) => {
      const { clickable, attrs } = orderFlowStepAttrs(order, mode, step, { canAdvance, openDrawer })
      const cls = `modern-flow-step ${step.state}${clickable ? ' clickable' : ''}`
      const tag = clickable ? 'button' : 'span'
      const prev = steps[i - 1]
      const lineCls = i > 0
        ? `modern-flow-line ${prev && (prev.state === 'done' || prev.state === 'current') ? prev.state : ''}`
        : ''
      const line = i > 0 ? `<span class="${lineCls}" aria-hidden="true"></span>` : ''
      return `${line}<${tag} class="${cls}"${attrs}><span class="ico">${icon[step.state] || '○'}</span>${esc(stageShortLabel(step.stage))}</${tag}>`
    }).join('')}
  </div>`
}

function orderModernCardHtml(order, mode, { canAdvance = false, openDrawer = false, moneyFn, timeZone } = {}) {
  const dateLabel = formatDate(order.createdAt, timeZone, {
    month: 'short', day: 'numeric', year: 'numeric',
  })
  const icoCal = `<svg class="modern-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`
  const icoUser = `<svg class="modern-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 13.5c.6-2.4 2.4-3.5 5-3.5s4.4 1.1 5 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`
  const channelBadge = order.channel === 'counter'
    ? `<span class="badge badge-counter">Counter</span>`
    : badge('Pickup', 'info')
  return `<article class="modern-order-card">
    <div class="modern-order-top">
      <div class="modern-order-main">
        <a class="modern-order-id" href="#/orders/${order.id}">${esc(order.orderNumber)}</a>
        <span class="modern-meta">${icoCal}${esc(dateLabel)}</span>
        <span class="modern-meta">${icoUser}${esc(order.customerName)}</span>
        ${channelBadge}
        ${badge(order.paymentStatus)}
      </div>
      <div class="modern-order-end">
        <span class="modern-amt">${moneyFn(order.total)}</span>
        <span class="modern-amt muted">${moneyFn(orderDue(order))}</span>
        <a class="btn btn-sm btn-secondary modern-open" href="#/orders/${order.id}">Open ›</a>
      </div>
    </div>
    <div class="modern-order-flow">
      ${orderModernFlowHtml(order, mode, { canAdvance, openDrawer })}
    </div>
  </article>`
}
