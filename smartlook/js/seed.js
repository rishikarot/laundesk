/** Fictional demo seed — never production credentials */

const daysAgo = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString()
}

function createSeed() {
  const business = {
    name: 'Laundry Desk Demo',
    address: 'Shop 12, Al Quoz Industrial Area 3, Dubai, UAE',
    phone: '+97144321000',
    currency: 'AED',
    timeZone: 'Asia/Dubai',
    receiptIdentity: 'Laundry Desk Demo LLC',
  }

  const settings = {
    workflowMode: 'general',
    confirmStageChange: false,
    orderSeq: 21,
    pieceSeq: 100,
  }

  const staff = [
    { id: 'u-admin', login: 'admin', mobile: '+971500000001', name: 'Admin User', role: 'admin', pin: '111111', enabled: true },
    { id: 'u-manager', login: 'manager', mobile: '+971500000002', name: 'Sara Manager', role: 'manager', pin: '222222', enabled: true },
    { id: 'u-driver', login: 'driver', mobile: '+971500000003', name: 'Omar Driver', role: 'delivery', pin: '333333', enabled: true },
    { id: 'u-driver2', login: 'driver2', mobile: '+971500000004', name: 'Layla Courier', role: 'delivery', pin: '555555', enabled: true },
  ]

  const customers = [
    { id: 'c1', code: 'C-1001', name: 'Ahmed Al Maktoum', mobile: '+971501234567', pin: '444444', area: 'JLT', building: 'Cluster X', door: '1204', notes: 'Call before arrival', accessEnabled: true, createdAt: daysAgo(40) },
    { id: 'c2', code: 'C-1002', name: 'Fatima Hassan', mobile: '+971502345678', pin: '444444', area: 'Marina', building: 'Marina Gate', door: '805', notes: '', accessEnabled: true, createdAt: daysAgo(35) },
    { id: 'c3', code: 'C-1003', name: 'John Peters', mobile: '+971503456789', pin: '444444', area: 'Downtown', building: 'Boulevard Point', door: '2101', notes: '', accessEnabled: true, createdAt: daysAgo(30) },
    { id: 'c4', code: 'C-1004', name: 'Priya Nair', mobile: '+971504567890', pin: '444444', area: 'JVC', building: 'District 13', door: 'B-402', notes: 'Landmark: Spinneys', accessEnabled: true, createdAt: daysAgo(28) },
    { id: 'c5', code: 'C-1005', name: 'Khalid Rahman', mobile: '+971505678901', pin: '444444', area: 'Al Quoz', building: 'Industrial 4', door: 'Warehouse 2', notes: '', accessEnabled: true, createdAt: daysAgo(25) },
    { id: 'c6', code: 'C-1006', name: 'Elena Rossi', mobile: '+971506789012', pin: '444444', area: 'Palm Jumeirah', building: 'Shoreline 8', door: 'Villa 18', notes: '', accessEnabled: true, createdAt: daysAgo(22) },
    { id: 'c7', code: 'C-1007', name: 'Mohammed Faris', mobile: '+971507890123', pin: '444444', area: 'Deira', building: 'Al Ghurair', door: '1102', notes: '', accessEnabled: false, createdAt: daysAgo(20) },
    { id: 'c8', code: 'C-1008', name: 'Sophie Chen', mobile: '+971508901234', pin: '444444', area: 'Business Bay', building: 'Bay Square', door: '7A', notes: '', accessEnabled: true, createdAt: daysAgo(18) },
    { id: 'c9', code: 'C-1009', name: 'Yousef Ibrahim', mobile: '+971509012345', pin: '444444', area: 'JLT', building: 'Cluster W', door: '903', notes: '', accessEnabled: true, createdAt: daysAgo(15) },
    { id: 'c10', code: 'C-1010', name: 'Amira Said', mobile: '+971501112233', pin: '444444', area: 'Marina', building: 'Pier 8', door: '1506', notes: '', accessEnabled: true, createdAt: daysAgo(12) },
    { id: 'c11', code: 'C-1011', name: 'Ravi Menon', mobile: '+971502223344', pin: '444444', area: 'JVC', building: 'Circle Mall Residences', door: '305', notes: '', accessEnabled: true, createdAt: daysAgo(10) },
    { id: 'c12', code: 'C-1012', name: 'Nora Al Suwaidi', mobile: '+971503334455', pin: '444444', area: 'Downtown', building: 'Opera Grand', door: '4201', notes: '', accessEnabled: true, createdAt: daysAgo(8) },
  ]

  const garments = [
    { id: 'g-shirt', name: 'Shirt', active: true, sort: 1 },
    { id: 'g-trouser', name: 'Trouser', active: true, sort: 2 },
    { id: 'g-dress', name: 'Dress', active: true, sort: 3 },
    { id: 'g-abaya', name: 'Abaya', active: true, sort: 4 },
    { id: 'g-suit', name: 'Suit', active: true, sort: 5 },
    { id: 'g-bedding', name: 'Bedding Set', active: true, sort: 6 },
    { id: 'g-curtain', name: 'Curtain', active: false, sort: 7 },
  ]

  const services = [
    { id: 'svc-wash', name: 'Wash Only', active: true, rules: {} },
    { id: 'svc-wi', name: 'Wash + Iron', active: true, rules: {} },
    { id: 'svc-iron', name: 'Iron Only', active: true, rules: { skipWashing: true } },
    { id: 'svc-dc', name: 'Dry Clean', active: true, rules: {} },
  ]

  const ratePairs = [
    ['g-shirt', 'svc-wash', 8], ['g-shirt', 'svc-wi', 12], ['g-shirt', 'svc-iron', 6], ['g-shirt', 'svc-dc', 18],
    ['g-trouser', 'svc-wash', 10], ['g-trouser', 'svc-wi', 15], ['g-trouser', 'svc-iron', 8], ['g-trouser', 'svc-dc', 22],
    ['g-dress', 'svc-wash', 18], ['g-dress', 'svc-wi', 25], ['g-dress', 'svc-iron', 12], ['g-dress', 'svc-dc', 35],
    ['g-abaya', 'svc-wash', 15], ['g-abaya', 'svc-wi', 22], ['g-abaya', 'svc-iron', 10], ['g-abaya', 'svc-dc', 30],
    ['g-suit', 'svc-wash', 30], ['g-suit', 'svc-wi', 40], ['g-suit', 'svc-iron', 20], ['g-suit', 'svc-dc', 55],
    ['g-bedding', 'svc-wash', 35], ['g-bedding', 'svc-wi', 45], ['g-bedding', 'svc-iron', 20], ['g-bedding', 'svc-dc', 60],
    ['g-curtain', 'svc-wash', 40], ['g-curtain', 'svc-wi', 50], ['g-curtain', 'svc-dc', 70],
  ]

  const rates = ratePairs.map(([garmentId, serviceId, amount], i) => ({
    id: `rate-${i + 1}`, garmentId, serviceId, amount, currency: 'AED', effectiveDate: '2025-01-01', active: true,
  }))

  const discounts = [
    { id: 'd1', name: 'Welcome AED 5', type: 'fixed', value: 5, active: true },
    { id: 'd2', name: '10% Loyalty', type: 'percentage', value: 10, active: true },
    { id: 'd3', name: 'VIP 15%', type: 'percentage', value: 15, active: false },
  ]

  const mkItem = (garmentId, garmentName, serviceId, serviceName, qty, unitRate) => ({
    id: `oi-${garmentId}-${serviceId}-${qty}-${unitRate}`,
    garmentId, garmentName, serviceId, serviceName, quantity: qty, unitRate, lineTotal: qty * unitRate,
  })

  let pieceSeq = 100
  const mkTags = (orderId, customerCode, items) => {
    const tags = []
    items.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        tags.push({
          id: `tag-${orderId}-${pieceSeq}`,
          orderId, itemId: item.id, customerCode,
          pieceNumber: pieceSeq,
          tagId: `P-${String(pieceSeq).padStart(5, '0')}`,
        })
        pieceSeq++
      }
    })
    return tags
  }

  const orders = []
  const pushOrder = (partial) => {
    const items = partial.items || []
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0)
    const discountAmount = partial.discountAmount || 0
    const total = Math.max(0, subtotal - discountAmount)
    const order = {
      creditApplied: 0, payments: [], events: [], notes: '', assignedDeliveryId: null,
      preferredTime: null, landmark: '', addressSnapshot: '', paymentStatus: 'Unpaid',
      ...partial, subtotal, discountAmount, total,
      tags: items.length ? mkTags(partial.id, partial.customerCode, items) : [],
    }
    orders.push(order)
    return order
  }

  pushOrder({
    id: 'o1', orderNumber: 'LD-00001', customerId: 'c1', customerCode: 'C-1001', customerName: 'Ahmed Al Maktoum',
    channel: 'counter', laundryStatus: 'Delivered', createdAt: daysAgo(14),
    addressSnapshot: 'Cluster X, Door 1204, JLT',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 2, 12), mkItem('g-trouser', 'Trouser', 'svc-wi', 'Wash + Iron', 1, 15)],
    events: [
      { id: 'e1a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(14), note: 'Counter intake' },
      { id: 'e1b', from: 'Received', to: 'Delivered', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(12), note: 'Handed at counter' },
    ],
    payments: [{ id: 'p1', orderId: 'o1', customerId: 'c1', amount: 39, method: 'Cash', context: 'counter', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(14) }],
    paymentStatus: 'Paid',
  })

  pushOrder({
    id: 'o2', orderNumber: 'LD-00002', customerId: 'c2', customerCode: 'C-1002', customerName: 'Fatima Hassan',
    channel: 'pickup', laundryStatus: 'Ready', createdAt: daysAgo(5), assignedDeliveryId: 'u-driver',
    addressSnapshot: 'Marina Gate, Door 805, Marina',
    items: [mkItem('g-dress', 'Dress', 'svc-dc', 'Dry Clean', 1, 35), mkItem('g-abaya', 'Abaya', 'svc-wi', 'Wash + Iron', 2, 22)],
    events: [
      { id: 'e2a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(5) },
      { id: 'e2b', from: 'Pickup Requested', to: 'Collected', actorId: 'u-driver', actorName: 'Omar Driver', at: daysAgo(4) },
      { id: 'e2c', from: 'Collected', to: 'Ready', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) },
    ],
  })

  pushOrder({
    id: 'o3', orderNumber: 'LD-00003', customerId: 'c3', customerCode: 'C-1003', customerName: 'John Peters',
    channel: 'counter', laundryStatus: 'In Progress', createdAt: daysAgo(2),
    addressSnapshot: 'Boulevard Point, Door 2101, Downtown',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wash', 'Wash Only', 3, 8), mkItem('g-suit', 'Suit', 'svc-dc', 'Dry Clean', 1, 55)],
    events: [
      { id: 'e3a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(2) },
      { id: 'e3b', from: 'Received', to: 'In Progress', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) },
    ],
    payments: [{ id: 'p3', orderId: 'o3', customerId: 'c3', amount: 40, method: 'Card', context: 'counter', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(2) }],
    paymentStatus: 'Partially Paid',
  })

  pushOrder({
    id: 'o4', orderNumber: 'LD-00004', customerId: 'c4', customerCode: 'C-1004', customerName: 'Priya Nair',
    channel: 'pickup', laundryStatus: 'Pickup Requested', createdAt: daysAgo(0),
    preferredTime: '17:00–19:00', landmark: 'Spinneys', notes: 'Ring bell twice',
    addressSnapshot: 'District 13, Door B-402, JVC', items: [],
    events: [{ id: 'e4a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) }],
  })

  pushOrder({
    id: 'o5', orderNumber: 'LD-00005', customerId: 'c5', customerCode: 'C-1005', customerName: 'Khalid Rahman',
    channel: 'pickup', laundryStatus: 'Pickup Requested', createdAt: daysAgo(1), assignedDeliveryId: 'u-driver',
    preferredTime: '09:00–11:00', addressSnapshot: 'Industrial 4, Warehouse 2, Al Quoz', items: [],
    events: [{ id: 'e5a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) }],
  })

  pushOrder({
    id: 'o6', orderNumber: 'LD-00006', customerId: 'c6', customerCode: 'C-1006', customerName: 'Elena Rossi',
    channel: 'counter', laundryStatus: 'In Progress', createdAt: daysAgo(3),
    addressSnapshot: 'Shoreline 8, Villa 18, Palm Jumeirah',
    items: [mkItem('g-shirt', 'Shirt', 'svc-iron', 'Iron Only', 4, 6)],
    events: [
      { id: 'e6a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(3) },
      { id: 'e6b', from: 'Received', to: 'In Progress', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(2), note: 'Iron Only / dry clean — generic processing' },
    ],
  })

  pushOrder({
    id: 'o7', orderNumber: 'LD-00007', customerId: 'c1', customerCode: 'C-1001', customerName: 'Ahmed Al Maktoum',
    channel: 'pickup', laundryStatus: 'Out for Delivery', createdAt: daysAgo(6), assignedDeliveryId: 'u-driver',
    addressSnapshot: 'Cluster X, Door 1204, JLT',
    items: [mkItem('g-bedding', 'Bedding Set', 'svc-wash', 'Wash Only', 1, 35)],
    events: [
      { id: 'e7a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(6) },
      { id: 'e7b', from: 'Ready', to: 'Out for Delivery', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) },
    ],
  })

  pushOrder({
    id: 'o8', orderNumber: 'LD-00008', customerId: 'c8', customerCode: 'C-1008', customerName: 'Sophie Chen',
    channel: 'counter', laundryStatus: 'Received', createdAt: daysAgo(0),
    addressSnapshot: 'Bay Square, Door 7A, Business Bay',
    discountAmount: 5, discountName: 'Welcome AED 5',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 2, 12), mkItem('g-trouser', 'Trouser', 'svc-wi', 'Wash + Iron', 1, 15)],
    events: [{ id: 'e8a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) }],
  })

  pushOrder({
    id: 'o9', orderNumber: 'LD-00009', customerId: 'c9', customerCode: 'C-1009', customerName: 'Yousef Ibrahim',
    channel: 'pickup', laundryStatus: 'Collected', createdAt: daysAgo(2), assignedDeliveryId: 'u-driver2',
    addressSnapshot: 'Cluster W, Door 903, JLT',
    items: [mkItem('g-abaya', 'Abaya', 'svc-dc', 'Dry Clean', 1, 30), mkItem('g-shirt', 'Shirt', 'svc-wash', 'Wash Only', 2, 8)],
    events: [
      { id: 'e9a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(2) },
      { id: 'e9b', from: 'Pickup Requested', to: 'Collected', actorId: 'u-driver2', actorName: 'Layla Courier', at: daysAgo(1) },
    ],
    payments: [{ id: 'p9', orderId: 'o9', customerId: 'c9', amount: 20, method: 'Cash', context: 'doorstep', actorId: 'u-driver2', actorName: 'Layla Courier', at: daysAgo(1) }],
    paymentStatus: 'Partially Paid',
  })

  pushOrder({
    id: 'o10', orderNumber: 'LD-00010', customerId: 'c10', customerCode: 'C-1010', customerName: 'Amira Said',
    channel: 'counter', laundryStatus: 'Ready', createdAt: daysAgo(4),
    addressSnapshot: 'Pier 8, Door 1506, Marina',
    items: [mkItem('g-dress', 'Dress', 'svc-wi', 'Wash + Iron', 1, 25)],
    events: [
      { id: 'e10a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(4) },
      { id: 'e10b', from: 'Received', to: 'Ready', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) },
    ],
  })

  pushOrder({
    id: 'o11', orderNumber: 'LD-00011', customerId: 'c11', customerCode: 'C-1011', customerName: 'Ravi Menon',
    channel: 'pickup', laundryStatus: 'In Progress', createdAt: daysAgo(3), assignedDeliveryId: 'u-driver',
    addressSnapshot: 'Circle Mall Residences, Door 305, JVC',
    items: [mkItem('g-trouser', 'Trouser', 'svc-wi', 'Wash + Iron', 3, 15)],
    events: [
      { id: 'e11a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(3) },
      { id: 'e11b', from: 'Collected', to: 'In Progress', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) },
    ],
  })

  pushOrder({
    id: 'o12', orderNumber: 'LD-00012', customerId: 'c12', customerCode: 'C-1012', customerName: 'Nora Al Suwaidi',
    channel: 'counter', laundryStatus: 'Delivered', createdAt: daysAgo(10),
    addressSnapshot: 'Opera Grand, Door 4201, Downtown',
    items: [mkItem('g-suit', 'Suit', 'svc-dc', 'Dry Clean', 1, 55)],
    events: [
      { id: 'e12a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(10) },
      { id: 'e12b', from: 'Ready', to: 'Delivered', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(8) },
    ],
  })

  pushOrder({
    id: 'o13', orderNumber: 'LD-00013', customerId: 'c2', customerCode: 'C-1002', customerName: 'Fatima Hassan',
    channel: 'pickup', laundryStatus: 'Pickup Requested', createdAt: daysAgo(0),
    preferredTime: '14:00–16:00', addressSnapshot: 'Marina Gate, Door 805, Marina', items: [],
    events: [{ id: 'e13a', from: null, to: 'Pickup Requested', actorId: 'c2', actorName: 'Fatima Hassan', at: daysAgo(0) }],
  })

  pushOrder({
    id: 'o14', orderNumber: 'LD-00014', customerId: 'c3', customerCode: 'C-1003', customerName: 'John Peters',
    channel: 'counter', laundryStatus: 'Delivered', createdAt: daysAgo(20),
    addressSnapshot: 'Boulevard Point, Door 2101, Downtown',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 5, 12)],
    events: [{ id: 'e14a', from: null, to: 'Delivered', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(18) }],
    payments: [{ id: 'p14', orderId: 'o14', customerId: 'c3', amount: 60, method: 'Cash', context: 'counter', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(20) }],
    paymentStatus: 'Paid',
  })

  pushOrder({
    id: 'o15', orderNumber: 'LD-00015', customerId: 'c4', customerCode: 'C-1004', customerName: 'Priya Nair',
    channel: 'pickup', laundryStatus: 'Ready', createdAt: daysAgo(7),
    addressSnapshot: 'District 13, Door B-402, JVC',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wash', 'Wash Only', 2, 8), mkItem('g-trouser', 'Trouser', 'svc-iron', 'Iron Only', 2, 8)],
    events: [{ id: 'e15a', from: null, to: 'Ready', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) }],
  })

  pushOrder({
    id: 'o16', orderNumber: 'LD-00016', customerId: 'c6', customerCode: 'C-1006', customerName: 'Elena Rossi',
    channel: 'counter', laundryStatus: 'Received', createdAt: daysAgo(1),
    addressSnapshot: 'Shoreline 8, Villa 18, Palm Jumeirah',
    items: [
      mkItem('g-shirt', 'Shirt', 'svc-wash', 'Wash Only', 1, 8),
      mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 1, 12),
      mkItem('g-shirt', 'Shirt', 'svc-iron', 'Iron Only', 1, 6),
      mkItem('g-dress', 'Dress', 'svc-dc', 'Dry Clean', 1, 35),
    ],
    events: [{ id: 'e16a', from: null, to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(1) }],
  })

  pushOrder({
    id: 'o17', orderNumber: 'LD-00017', customerId: 'c8', customerCode: 'C-1008', customerName: 'Sophie Chen',
    channel: 'pickup', laundryStatus: 'Delivered', createdAt: daysAgo(15), assignedDeliveryId: 'u-driver',
    addressSnapshot: 'Bay Square, Door 7A, Business Bay',
    items: [mkItem('g-abaya', 'Abaya', 'svc-wi', 'Wash + Iron', 1, 22)],
    events: [{ id: 'e17a', from: null, to: 'Delivered', actorId: 'u-driver', actorName: 'Omar Driver', at: daysAgo(13) }],
    payments: [{ id: 'p17', orderId: 'o17', customerId: 'c8', amount: 10, method: 'Cash', context: 'handover', actorId: 'u-driver', actorName: 'Omar Driver', at: daysAgo(13) }],
    paymentStatus: 'Partially Paid',
  })

  pushOrder({
    id: 'o18', orderNumber: 'LD-00018', customerId: 'c9', customerCode: 'C-1009', customerName: 'Yousef Ibrahim',
    channel: 'counter', laundryStatus: 'Ready', createdAt: daysAgo(2),
    addressSnapshot: 'Cluster W, Door 903, JLT',
    items: [mkItem('g-trouser', 'Trouser', 'svc-dc', 'Dry Clean', 2, 22)],
    events: [{ id: 'e18a', from: null, to: 'Ready', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) }],
  })

  pushOrder({
    id: 'o19', orderNumber: 'LD-00019', customerId: 'c10', customerCode: 'C-1010', customerName: 'Amira Said',
    channel: 'pickup', laundryStatus: 'In Progress', createdAt: daysAgo(0), assignedDeliveryId: 'u-driver2',
    preferredTime: '10:00–12:00', addressSnapshot: 'Pier 8, Door 1506, Marina',
    items: [
      mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 3, 12),
      mkItem('g-trouser', 'Trouser', 'svc-wash', 'Wash Only', 2, 10),
      mkItem('g-abaya', 'Abaya', 'svc-dc', 'Dry Clean', 1, 30),
      mkItem('g-dress', 'Dress', 'svc-iron', 'Iron Only', 1, 12),
    ],
    events: [
      { id: 'e19a', from: null, to: 'Pickup Requested', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) },
      { id: 'e19b', from: 'Pickup Requested', to: 'Collected', actorId: 'u-driver2', actorName: 'Layla Courier', at: daysAgo(0), note: 'Doorstep collection' },
      { id: 'e19c', from: 'Collected', to: 'Received', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) },
      { id: 'e19d', from: 'Received', to: 'In Progress', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(0) },
    ],
  })

  pushOrder({
    id: 'o20', orderNumber: 'LD-00020', customerId: 'c1', customerCode: 'C-1001', customerName: 'Ahmed Al Maktoum',
    channel: 'counter', laundryStatus: 'Delivered', createdAt: daysAgo(25),
    addressSnapshot: 'Cluster X, Door 1204, JLT',
    items: [mkItem('g-shirt', 'Shirt', 'svc-wi', 'Wash + Iron', 1, 12)],
    events: [{ id: 'e20a', from: null, to: 'Delivered', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(24) }],
    payments: [{ id: 'p20', orderId: 'o20', customerId: 'c1', amount: 12, method: 'Cash', context: 'counter', actorId: 'u-manager', actorName: 'Sara Manager', at: daysAgo(25) }],
    paymentStatus: 'Paid',
  })

  settings.pieceSeq = pieceSeq

  const creditLedger = [
    { id: 'cl1', customerId: 'c1', direction: 'credit', amount: 5, reference: 'Excess on LD-00020 demo', balanceAfter: 5, at: daysAgo(25) },
    { id: 'cl2', customerId: 'c2', direction: 'credit', amount: 15, reference: 'Advance payment', balanceAfter: 15, at: daysAgo(8) },
  ]

  const notifications = [
    { id: 'n1', recipientId: 'u-driver', category: 'pickup_assigned', title: 'Pickup assigned', body: 'LD-00005 Khalid Rahman — Al Quoz', relatedOrderId: 'o5', read: false, at: daysAgo(1) },
    { id: 'n2', recipientId: 'u-driver', category: 'delivery_assigned', title: 'Delivery assigned', body: 'LD-00007 ready for delivery', relatedOrderId: 'o7', read: false, at: daysAgo(0) },
    { id: 'n3', recipientId: 'u-manager', category: 'order_ready', title: 'Order ready', body: 'LD-00002 Fatima Hassan is Ready', relatedOrderId: 'o2', read: true, at: daysAgo(1) },
    { id: 'n4', recipientId: 'u-admin', category: 'pickup_created', title: 'Pickup requested', body: 'LD-00004 Priya Nair', relatedOrderId: 'o4', read: false, at: daysAgo(0) },
    { id: 'n5', recipientId: 'c1', category: 'order_ready', title: 'Your order is ready', body: 'LD-00007 Out for Delivery', relatedOrderId: 'o7', read: false, at: daysAgo(0) },
  ]

  return {
    business, settings, staff, customers, garments, services, rates, discounts,
    orders, creditLedger, notifications, session: null, theme: 'light', accent: '#1f9d57',
  }
}
