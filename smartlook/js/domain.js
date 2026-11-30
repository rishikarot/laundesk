const ROLES = { ADMIN: 'admin', MANAGER: 'manager', DELIVERY: 'delivery', CUSTOMER: 'customer' }
const PAYMENT_METHODS = ['Cash', 'Card', 'Bank Transfer', 'Other']
const STORAGE_KEY = 'laundry-desk-g360-v2'
const THEME_KEY = 'laundry-desk-theme'
const LOGIN_ATTEMPTS_KEY = 'laundry-desk-login-attempts'

/** ISO 4217 currencies used across Business settings and money display */
const CURRENCIES = [
  { code: 'AED', name: 'UAE Dirham' },
  { code: 'AFN', name: 'Afghan Afghani' },
  { code: 'ALL', name: 'Albanian Lek' },
  { code: 'AMD', name: 'Armenian Dram' },
  { code: 'ANG', name: 'Netherlands Antillean Guilder' },
  { code: 'AOA', name: 'Angolan Kwanza' },
  { code: 'ARS', name: 'Argentine Peso' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'AWG', name: 'Aruban Florin' },
  { code: 'AZN', name: 'Azerbaijani Manat' },
  { code: 'BAM', name: 'Bosnia-Herzegovina Convertible Mark' },
  { code: 'BBD', name: 'Barbadian Dollar' },
  { code: 'BDT', name: 'Bangladeshi Taka' },
  { code: 'BGN', name: 'Bulgarian Lev' },
  { code: 'BHD', name: 'Bahraini Dinar' },
  { code: 'BIF', name: 'Burundian Franc' },
  { code: 'BMD', name: 'Bermudan Dollar' },
  { code: 'BND', name: 'Brunei Dollar' },
  { code: 'BOB', name: 'Bolivian Boliviano' },
  { code: 'BRL', name: 'Brazilian Real' },
  { code: 'BSD', name: 'Bahamian Dollar' },
  { code: 'BTN', name: 'Bhutanese Ngultrum' },
  { code: 'BWP', name: 'Botswanan Pula' },
  { code: 'BYN', name: 'Belarusian Ruble' },
  { code: 'BZD', name: 'Belize Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'CDF', name: 'Congolese Franc' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CLP', name: 'Chilean Peso' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'COP', name: 'Colombian Peso' },
  { code: 'CRC', name: 'Costa Rican Colón' },
  { code: 'CUP', name: 'Cuban Peso' },
  { code: 'CVE', name: 'Cape Verdean Escudo' },
  { code: 'CZK', name: 'Czech Koruna' },
  { code: 'DJF', name: 'Djiboutian Franc' },
  { code: 'DKK', name: 'Danish Krone' },
  { code: 'DOP', name: 'Dominican Peso' },
  { code: 'DZD', name: 'Algerian Dinar' },
  { code: 'EGP', name: 'Egyptian Pound' },
  { code: 'ERN', name: 'Eritrean Nakfa' },
  { code: 'ETB', name: 'Ethiopian Birr' },
  { code: 'EUR', name: 'Euro' },
  { code: 'FJD', name: 'Fijian Dollar' },
  { code: 'FKP', name: 'Falkland Islands Pound' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'GEL', name: 'Georgian Lari' },
  { code: 'GHS', name: 'Ghanaian Cedi' },
  { code: 'GIP', name: 'Gibraltar Pound' },
  { code: 'GMD', name: 'Gambian Dalasi' },
  { code: 'GNF', name: 'Guinean Franc' },
  { code: 'GTQ', name: 'Guatemalan Quetzal' },
  { code: 'GYD', name: 'Guyanaese Dollar' },
  { code: 'HKD', name: 'Hong Kong Dollar' },
  { code: 'HNL', name: 'Honduran Lempira' },
  { code: 'HRK', name: 'Croatian Kuna' },
  { code: 'HTG', name: 'Haitian Gourde' },
  { code: 'HUF', name: 'Hungarian Forint' },
  { code: 'IDR', name: 'Indonesian Rupiah' },
  { code: 'ILS', name: 'Israeli New Shekel' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'IQD', name: 'Iraqi Dinar' },
  { code: 'IRR', name: 'Iranian Rial' },
  { code: 'ISK', name: 'Icelandic Króna' },
  { code: 'JMD', name: 'Jamaican Dollar' },
  { code: 'JOD', name: 'Jordanian Dinar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'KES', name: 'Kenyan Shilling' },
  { code: 'KGS', name: 'Kyrgystani Som' },
  { code: 'KHR', name: 'Cambodian Riel' },
  { code: 'KMF', name: 'Comorian Franc' },
  { code: 'KPW', name: 'North Korean Won' },
  { code: 'KRW', name: 'South Korean Won' },
  { code: 'KWD', name: 'Kuwaiti Dinar' },
  { code: 'KYD', name: 'Cayman Islands Dollar' },
  { code: 'KZT', name: 'Kazakhstani Tenge' },
  { code: 'LAK', name: 'Laotian Kip' },
  { code: 'LBP', name: 'Lebanese Pound' },
  { code: 'LKR', name: 'Sri Lankan Rupee' },
  { code: 'LRD', name: 'Liberian Dollar' },
  { code: 'LSL', name: 'Lesotho Loti' },
  { code: 'LYD', name: 'Libyan Dinar' },
  { code: 'MAD', name: 'Moroccan Dirham' },
  { code: 'MDL', name: 'Moldovan Leu' },
  { code: 'MGA', name: 'Malagasy Ariary' },
  { code: 'MKD', name: 'Macedonian Denar' },
  { code: 'MMK', name: 'Myanmar Kyat' },
  { code: 'MNT', name: 'Mongolian Tugrik' },
  { code: 'MOP', name: 'Macanese Pataca' },
  { code: 'MRU', name: 'Mauritanian Ouguiya' },
  { code: 'MUR', name: 'Mauritian Rupee' },
  { code: 'MVR', name: 'Maldivian Rufiyaa' },
  { code: 'MWK', name: 'Malawian Kwacha' },
  { code: 'MXN', name: 'Mexican Peso' },
  { code: 'MYR', name: 'Malaysian Ringgit' },
  { code: 'MZN', name: 'Mozambican Metical' },
  { code: 'NAD', name: 'Namibian Dollar' },
  { code: 'NGN', name: 'Nigerian Naira' },
  { code: 'NIO', name: 'Nicaraguan Córdoba' },
  { code: 'NOK', name: 'Norwegian Krone' },
  { code: 'NPR', name: 'Nepalese Rupee' },
  { code: 'NZD', name: 'New Zealand Dollar' },
  { code: 'OMR', name: 'Omani Rial' },
  { code: 'PAB', name: 'Panamanian Balboa' },
  { code: 'PEN', name: 'Peruvian Sol' },
  { code: 'PGK', name: 'Papua New Guinean Kina' },
  { code: 'PHP', name: 'Philippine Peso' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'PLN', name: 'Polish Zloty' },
  { code: 'PYG', name: 'Paraguayan Guarani' },
  { code: 'QAR', name: 'Qatari Riyal' },
  { code: 'RON', name: 'Romanian Leu' },
  { code: 'RSD', name: 'Serbian Dinar' },
  { code: 'RUB', name: 'Russian Ruble' },
  { code: 'RWF', name: 'Rwandan Franc' },
  { code: 'SAR', name: 'Saudi Riyal' },
  { code: 'SBD', name: 'Solomon Islands Dollar' },
  { code: 'SCR', name: 'Seychellois Rupee' },
  { code: 'SDG', name: 'Sudanese Pound' },
  { code: 'SEK', name: 'Swedish Krona' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'SHP', name: 'Saint Helena Pound' },
  { code: 'SLE', name: 'Sierra Leonean Leone' },
  { code: 'SOS', name: 'Somali Shilling' },
  { code: 'SRD', name: 'Surinamese Dollar' },
  { code: 'SSP', name: 'South Sudanese Pound' },
  { code: 'STN', name: 'São Tomé and Príncipe Dobra' },
  { code: 'SYP', name: 'Syrian Pound' },
  { code: 'SZL', name: 'Swazi Lilangeni' },
  { code: 'THB', name: 'Thai Baht' },
  { code: 'TJS', name: 'Tajikistani Somoni' },
  { code: 'TMT', name: 'Turkmenistani Manat' },
  { code: 'TND', name: 'Tunisian Dinar' },
  { code: 'TOP', name: 'Tongan Paʻanga' },
  { code: 'TRY', name: 'Turkish Lira' },
  { code: 'TTD', name: 'Trinidad and Tobago Dollar' },
  { code: 'TWD', name: 'New Taiwan Dollar' },
  { code: 'TZS', name: 'Tanzanian Shilling' },
  { code: 'UAH', name: 'Ukrainian Hryvnia' },
  { code: 'UGX', name: 'Ugandan Shilling' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'UYU', name: 'Uruguayan Peso' },
  { code: 'UZS', name: 'Uzbekistani Som' },
  { code: 'VES', name: 'Venezuelan Bolívar' },
  { code: 'VND', name: 'Vietnamese Dong' },
  { code: 'VUV', name: 'Vanuatu Vatu' },
  { code: 'WST', name: 'Samoan Tala' },
  { code: 'XAF', name: 'Central African CFA Franc' },
  { code: 'XCD', name: 'East Caribbean Dollar' },
  { code: 'XOF', name: 'West African CFA Franc' },
  { code: 'XPF', name: 'CFP Franc' },
  { code: 'YER', name: 'Yemeni Rial' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'ZMW', name: 'Zambian Kwacha' },
  { code: 'ZWL', name: 'Zimbabwean Dollar' },
]

function currencyOptionsHtml(selected) {
  const sel = String(selected || 'AED').toUpperCase()
  const codes = new Set(CURRENCIES.map((c) => c.code))
  const extra = codes.has(sel) ? '' : `<option value="${esc(sel)}" selected>${esc(sel)} — Custom</option>`
  return extra + CURRENCIES.map((c) =>
    `<option value="${c.code}" ${c.code === sel ? 'selected' : ''}>${c.code} — ${esc(c.name)}</option>`
  ).join('')
}

function businessCurrency(stateOrBiz) {
  const biz = stateOrBiz?.business || stateOrBiz || {}
  return String(biz.currency || 'AED').toUpperCase() || 'AED'
}

/** Fallback IANA zones when Intl.supportedValuesOf is unavailable */
const TIMEZONES_FALLBACK = [
  'Africa/Cairo', 'Africa/Johannesburg', 'Africa/Lagos', 'Africa/Nairobi',
  'America/Argentina/Buenos_Aires', 'America/Bogota', 'America/Chicago', 'America/Denver',
  'America/Los_Angeles', 'America/Mexico_City', 'America/New_York', 'America/Sao_Paulo',
  'America/Toronto', 'America/Vancouver', 'Asia/Bangkok', 'Asia/Dubai', 'Asia/Hong_Kong',
  'Asia/Jakarta', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Kuwait', 'Asia/Manila',
  'Asia/Qatar', 'Asia/Riyadh', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore',
  'Asia/Tokyo', 'Atlantic/Reykjavik', 'Australia/Melbourne', 'Australia/Perth',
  'Australia/Sydney', 'Europe/Amsterdam', 'Europe/Berlin', 'Europe/Istanbul',
  'Europe/London', 'Europe/Madrid', 'Europe/Moscow', 'Europe/Paris', 'Pacific/Auckland',
  'Pacific/Fiji', 'Pacific/Honolulu', 'UTC',
]

function allTimeZones() {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      return Intl.supportedValuesOf('timeZone')
    }
  } catch { /* ignore */ }
  return TIMEZONES_FALLBACK
}

function businessTimeZone(stateOrBiz) {
  const biz = stateOrBiz?.business || stateOrBiz || {}
  const tz = String(biz.timeZone || biz.timezone || 'Asia/Dubai').trim()
  return tz || 'Asia/Dubai'
}

function timeZoneLabel(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
      hour: '2-digit',
    }).formatToParts(new Date())
    const off = parts.find((p) => p.type === 'timeZoneName')?.value || ''
    return off ? `${tz} (${off})` : tz
  } catch {
    return tz
  }
}

function timeZoneOptionsHtml(selected) {
  const sel = String(selected || 'Asia/Dubai').trim() || 'Asia/Dubai'
  const zones = allTimeZones()
  const set = new Set(zones)
  const extra = set.has(sel) ? '' : `<option value="${esc(sel)}" selected>${esc(timeZoneLabel(sel))}</option>`
  return extra + zones.map((tz) =>
    `<option value="${esc(tz)}" ${tz === sel ? 'selected' : ''}>${esc(timeZoneLabel(tz))}</option>`
  ).join('')
}

function formatDateTime(iso, timeZone) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  try {
    return d.toLocaleString(undefined, { timeZone: timeZone || undefined })
  } catch {
    return d.toLocaleString()
  }
}

function formatDate(iso, timeZone, opts = {}) {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  try {
    return d.toLocaleDateString(undefined, { timeZone: timeZone || undefined, ...opts })
  } catch {
    return d.toLocaleDateString(undefined, opts)
  }
}

function todayYmd(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function formatTime(iso, timeZone) {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  try {
    return d.toLocaleTimeString(undefined, {
      timeZone: timeZone || undefined,
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  }
}

/**
 * General laundry flow (common for all orders):
 * - Requested / Collected: home pickup path (skipped for shop / counter intake)
 * - Received: at shop (counter & direct drop-off start here)
 * - In Progress: any processing (wash, iron, dry clean, mix — not service-specific)
 * - Ready: finished, awaiting customer or dispatch
 * - Out for Delivery: home delivery (skipped for shop / direct collect)
 * - Delivered: handed over at shop or doorstep
 */
const GENERAL_STAGES = [
  'Pickup Requested',
  'Collected',
  'Received',
  'In Progress',
  'Ready',
  'Out for Delivery',
  'Delivered',
]
const QUICK_STAGES = GENERAL_STAGES
const DETAILED_STAGES = GENERAL_STAGES

const LANDING = {
  admin: '#/dashboard',
  manager: '#/dashboard',
  delivery: '#/dashboard',
  customer: '#/home',
}

function money(n, currency = 'AED') {
  const code = String(currency || 'AED').toUpperCase() || 'AED'
  return `${code} ${(Number(n) || 0).toFixed(2)}`
}

function getEffectiveRate(rates, garmentId, serviceId, asOf = new Date().toISOString().slice(0, 10)) {
  return rates
    .filter((r) => r.garmentId === garmentId && r.serviceId === serviceId && r.active !== false && r.effectiveDate <= asOf)
    .sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0] || null
}

function calcDiscountAmount(subtotal, discount) {
  if (!discount) return 0
  const sub = Number(subtotal) || 0
  if (discount.type === 'percentage') return Math.min(sub, (sub * (Number(discount.value) || 0)) / 100)
  return Math.min(sub, Number(discount.value) || 0)
}

function calcOrderTotals({ lines, discount }) {
  const subtotal = lines.reduce((s, l) => s + (Number(l.lineTotal) || 0), 0)
  const discountAmount = calcDiscountAmount(subtotal, discount)
  const total = Math.max(0, subtotal - discountAmount)
  const pieceCount = lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0)
  return { subtotal, discountAmount, total, pieceCount }
}

function orderPaid(order) {
  return (order.payments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0) + (Number(order.creditApplied) || 0)
}

function orderDue(order) {
  return Math.max(0, (Number(order.total) || 0) - orderPaid(order))
}

function derivePaymentStatus(order) {
  const due = orderDue(order)
  const paid = orderPaid(order)
  if (paid <= 0 && (Number(order.total) || 0) > 0) return 'Unpaid'
  if (due <= 0.001) return 'Paid'
  if (paid > 0) return 'Partially Paid'
  return 'Unpaid'
}

function customerAvailableCredit(ledger, customerId) {
  return (ledger || [])
    .filter((e) => e.customerId === customerId)
    .reduce((bal, e) => bal + (e.direction === 'credit' ? Number(e.amount) : -Number(e.amount)), 0)
}

function customerOutstandingDue(orders, customerId) {
  return (orders || []).filter((o) => o.customerId === customerId).reduce((s, o) => s + orderDue(o), 0)
}

function getStages(_mode) {
  return [...GENERAL_STAGES]
}

function isIronOnlyOrder(order) {
  const items = order.items || []
  return items.length > 0 && items.every((i) => i.serviceName === 'Iron Only' || i.serviceId === 'svc-iron')
}

/** Normalize legacy detailed statuses into the general flow */
function normalizeStatus(status) {
  if (status === 'Washing' || status === 'Ironing') return 'In Progress'
  return status
}

/** Common flow for every order — same stages in the UI */
function flowStagesForOrder(_order, _mode) {
  return [...GENERAL_STAGES]
}

function stageShortLabel(stage) {
  const map = {
    'Pickup Requested': 'Requested',
    Collected: 'Collected',
    Received: 'Received',
    'In Progress': 'In Progress',
    Washing: 'In Progress',
    Ironing: 'In Progress',
    Ready: 'Ready',
    'Out for Delivery': 'Out for Del.',
    Delivered: 'Delivered',
  }
  return map[stage] || stage
}

/** Display labels — keep stored keys lowercase; show Title Case in UI */
function channelLabel(channel) {
  const map = { pickup: 'Pickup', counter: 'Counter' }
  const key = String(channel || '').toLowerCase()
  if (map[key]) return map[key]
  if (!channel) return ''
  return String(channel).charAt(0).toUpperCase() + String(channel).slice(1)
}

function roleLabel(role) {
  const map = { admin: 'Admin', manager: 'Manager', delivery: 'Delivery', customer: 'Customer' }
  const key = String(role || '').toLowerCase()
  if (map[key]) return map[key]
  if (!role) return ''
  return String(role).charAt(0).toUpperCase() + String(role).slice(1)
}

function categoryLabel(category) {
  const map = {
    pickup_assigned: 'Pickup Assigned',
    status: 'Status',
    payment: 'Payment',
    order: 'Order',
    delivery: 'Delivery',
  }
  const key = String(category || '').toLowerCase()
  if (map[key]) return map[key]
  return titleCaseWords(category)
}

function paymentContextLabel(context) {
  const map = {
    counter: 'Counter',
    doorstep: 'Doorstep',
    handover: 'Handover',
    customer: 'Customer',
    advance: 'Advance',
  }
  const key = String(context || '').toLowerCase()
  if (map[key]) return map[key]
  return titleCaseWords(context)
}

function titleCaseWords(value) {
  return String(value || '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Build step states for the general flow UI.
 * Completed = timeline event (never fabricates skipped milestones).
 * Skipped = before current with no event (e.g. shop intake skips Requested/Collected;
 *           shop collect skips Out for Delivery).
 */
function flowStepStates(order, mode) {
  const stages = flowStagesForOrder(order, mode)
  const completed = new Set()
  ;(order.events || []).forEach((e) => {
    if (!e.to) return
    completed.add(normalizeStatus(e.to))
  })
  const current = normalizeStatus(order.laundryStatus)
  let currentIdx = stages.indexOf(current)
  if (currentIdx < 0) currentIdx = 0

  // After each submit: completed stage is green; next stage is orange (current) and actionable
  const requestedAssigned = current === 'Pickup Requested' && !!order.assignedDeliveryId
  const collectedSubmitted = current === 'Collected'
  const receivedSubmitted = current === 'Received'
  const readySubmitted = current === 'Ready'

  return stages.map((stage, i) => {
    if (requestedAssigned) {
      if (stage === 'Pickup Requested') return { stage, state: 'done' }
      if (stage === 'Collected') return { stage, state: 'current' }
    }
    if (collectedSubmitted) {
      if (stage === 'Collected') return { stage, state: 'done' }
      if (stage === 'Received') return { stage, state: 'current' }
    }
    if (receivedSubmitted) {
      if (stage === 'Received') return { stage, state: 'done' }
      if (stage === 'In Progress') return { stage, state: 'current' }
    }
    if (readySubmitted) {
      if (stage === 'Ready') return { stage, state: 'done' }
      if (stage === 'Out for Delivery') return { stage, state: 'current' }
    }
    if (stage === current) {
      if (current === 'Delivered') return { stage, state: 'done' }
      return { stage, state: 'current' }
    }
    if (completed.has(stage)) return { stage, state: 'done' }
    if (i < currentIdx) return { stage, state: 'skipped' }
    return { stage, state: 'pending' }
  })
}

function permittedNextStages(order, mode) {
  const stages = getStages(mode)
  const current = normalizeStatus(order.laundryStatus)
  const idx = stages.indexOf(current)
  if (idx < 0 || idx >= stages.length - 1) return []

  // From Ready: shop/direct collect → Delivered, or dispatch → Out for Delivery
  if (current === 'Ready') {
    return ['Out for Delivery', 'Delivered']
  }
  // From Out for Delivery only Delivered
  if (current === 'Out for Delivery') return ['Delivered']

  return [stages[idx + 1]]
}

function nextImmediateStage(order, mode) {
  return permittedNextStages(order, mode)[0] || null
}

function canSkipTo(order, mode, target) {
  return permittedNextStages(order, mode).includes(target)
}

/** True when order has reached or passed this stage (by status or timeline event). */
function stageReached(order, stage) {
  const stages = getStages()
  const cur = normalizeStatus(order.laundryStatus)
  const curIdx = stages.indexOf(cur)
  const stageIdx = stages.indexOf(normalizeStatus(stage))
  if (stageIdx >= 0 && curIdx >= stageIdx) return true
  return (order.events || []).some((e) => normalizeStatus(e.to) === normalizeStatus(stage))
}

function statusTone(status) {
  if (['Delivered', 'Paid', 'Ready'].includes(status)) return 'ok'
  if (['Partially Paid', 'Out for Delivery', 'In Progress', 'Washing', 'Ironing', 'Collected'].includes(status)) return 'warn'
  if (['Unpaid', 'Pickup Requested'].includes(status)) return 'danger'
  return 'muted'
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
