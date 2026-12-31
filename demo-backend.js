
/* Backend simulado da demonstração estática do Silvestre 2.
   Roda no navegador (página e Service Worker). Dados fictícios em localStorage. */
(function (root) {
  const DB_KEY = 'silvestre.static.db.v2';
  const CLIENT_KEY = 'silvestre.static.client';
  const ADMIN_KEY = 'silvestre.static.admin';
  const CHANNEL = 'silvestre-static-demo';

  function uuid() {
    if (root.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Math.random().toString(16).slice(2) + Date.now().toString(16);
  }
  function todayISO() {
    const d = new Date();
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  }
  function plus(day, n) {
    const d = new Date(day + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function nights(a, b) {
    return Math.max(1, Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000));
  }
  function overlaps(a1, a2, b1, b2) { return a1 < b2 && b1 < a2; }
  function code(prefix) { return prefix + '-' + Math.random().toString(16).slice(2, 10).toUpperCase(); }
  function now() { return new Date().toISOString(); }

  function appBase() {
    try {
      const path = (root.location && root.location.pathname) || '/';
      if (root.registration && root.registration.scope) {
        const u = new URL(root.registration.scope);
        return u.pathname.replace(/\/$/, '');
      }
      return path.endsWith('/') ? path.slice(0, -1) : path.slice(0, path.lastIndexOf('/'));
    } catch (e) { return ''; }
  }

  function seed() {
    const today = todayISO();
    const rooms = [];
    // Tipos de quarto como aparecem em silvestrepraiahotel.com. Numeração, preços e lotação são fictícios.
    const types = {
      'Quarto Single': { id: 'cat-single', capacity: 1 }, 'Quarto Casal': { id: 'cat-casal', capacity: 2 },
      'Quarto Duplo Twin': { id: 'cat-duplo-twin', capacity: 2 }, 'Quarto Triplo': { id: 'cat-triplo', capacity: 3 },
      'Quarto Quádruplo': { id: 'cat-quadruplo', capacity: 4 }, 'Suíte Luxo': { id: 'cat-luxo', capacity: 2 }
    };
    const floors = {
      1: ['Quarto Casal', 'Quarto Single', 'Quarto Duplo Twin', 'Suíte Luxo'],
      2: ['Quarto Casal', 'Quarto Casal', 'Quarto Triplo', 'Suíte Luxo'],
      3: ['Quarto Casal', 'Quarto Duplo Twin', 'Quarto Triplo', 'Suíte Luxo'],
      4: ['Quarto Casal', 'Quarto Triplo', 'Quarto Quádruplo', 'Suíte Luxo']
    };
    for (const floor of Object.keys(floors)) {
      for (let i = 1; i <= 4; i++) {
        const category = floors[floor][i - 1];
        const number = floor + String(i).padStart(2, '0');
        rooms.push({
          id: 'room-' + number,
          number,
          floor,
          category,
          category_id: types[category].id,
          capacity: types[category].capacity,
          amenities: 'Wi-Fi, ar-condicionado e frigobar',
          price: category === 'Suíte Luxo' ? 45000 : 32500,
          status: 'available',
          state: 'available'
        });
      }
    }
    rooms.find(r => r.number === '104').status = 'cleaning';
    rooms.find(r => r.number === '104').state = 'cleaning';
    rooms.find(r => r.number === '303').status = 'blocked';
    rooms.find(r => r.number === '303').state = 'blocked';

    const clientId = 'client-demo';
    const guestId = 'guest-demo';
    const bookingId = 'booking-demo';
    const room202 = rooms.find(r => r.number === '202');
    const bookings = [{
      id: bookingId,
      code: 'RS-9D6232AE',
      room_id: room202.id,
      number: '202',
      category: room202.category,
      check_in: plus(today, 2),
      check_out: plus(today, 4),
      checkin_time: '14:00',
      checkout_time: '12:00',
      adults: 2,
      children: 0,
      channel: 'Portal',
      status: 'confirmed',
      created_at: now(),
      updated_at: now(),
      guest_id: guestId,
      guest_name: 'Cliente de Demonstração',
      client_id: clientId,
      notes: 'Reserva fictícia da demonstração.',
      companions: [],
      total: 65000,
      precheckin: null
    }, {
      id: 'booking-other',
      code: 'RS-DEMO104',
      room_id: rooms.find(r => r.number === '101').id,
      number: '101',
      category: rooms.find(r => r.number === '101').category,
      check_in: today,
      check_out: plus(today, 2),
      checkin_time: '14:00',
      checkout_time: '12:00',
      adults: 2,
      children: 0,
      channel: 'Recepção',
      status: 'confirmed',
      created_at: now(),
      updated_at: now(),
      guest_id: 'guest-ana',
      guest_name: 'Ana Fictícia',
      client_id: null,
      notes: '',
      companions: [],
      total: 65000,
      precheckin: null
    }];

    return {
      today,
      rooms,
      bookings,
      holds: [],
      clients: [{
        id: clientId,
        name: 'Cliente de Demonstração',
        email: 'cliente.conta-teste@example.invalid',
        login: 'cliente',
        password: 'teste',
        guest_id: guestId,
        created_at: now(),
        last_activity: now()
      }],
      events: [{
        id: uuid(), kind: 'stay', detail: 'Reserva fictícia RS-9D6232AE', created_at: now(),
        booking_id: bookingId, name: 'Cliente de Demonstração', email: 'cliente.conta-teste@example.invalid', code: 'RS-9D6232AE'
      }],
      charges: [],
      documents: [],
      tasks: [{
        id: 'task-104', code: 'OS-DEMO104', room_id: rooms.find(r => r.number === '104').id, number: '104',
        title: 'Limpeza de saída', kind: 'cleaning', priority: 'high', assignee: 'Equipe fictícia',
        due_at: now(), notes: '', status: 'open', created_at: now(), completed_at: null, guest: false
      }],
      conversations: [{
        id: 'conv-demo', channel: 'portal', contact_id: clientId, contact_name: 'Cliente de Demonstração',
        status: 'open', unread: 0, last_message_at: now(), guest_id: guestId, guest_name: 'Cliente de Demonstração',
        booking_id: bookingId, booking_code: 'RS-9D6232AE', preview: 'Olá! Esta é uma conversa fictícia.',
        needs_human: false,
        messages: [{
          id: uuid(), direction: 'out', subject: '', body: 'Olá! Sou o assistente da demonstração. Posso ajudar com quartos, reservas e Pix simulado.',
          status: 'sent', suggestion: '', created_at: now(), automatic: true, author: 'Assistente',
          sender_label: 'Hotel / Assistente'
        }]
      }, {
        id: 'conv-wa', channel: 'whatsapp', contact_id: '5500000000000', contact_name: 'Hóspede fictício',
        status: 'open', unread: 1, last_message_at: now(), guest_id: null, guest_name: null,
        booking_id: null, booking_code: null, preview: 'Mensagem fictícia recebida pelo WhatsApp.',
        needs_human: false,
        messages: [{
          id: uuid(), direction: 'in', subject: '', body: 'Mensagem fictícia recebida pelo WhatsApp.',
          status: 'received', suggestion: '', created_at: now(), automatic: false, author: 'Hóspede fictício',
          sender_label: 'Você'
        }]
      }],
      automations: [
        { kind: 'booking_confirmed', enabled: true, days: 2 },
        { kind: 'precheckin_reminder', enabled: true, days: 2 },
        { kind: 'cleaning_done', enabled: true, days: 2 },
        { kind: 'nfse_checkout', enabled: true, days: 2 },
        { kind: 'suggested_reply', enabled: true, days: 2 }
      ],
      runs: []
    };
  }

  let memory = null;
  function storage() {
    try { return root.localStorage; } catch (e) { return null; }
  }

  const IDB_NAME = 'silvestre-static-demo';
  function idbOpen() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbGet(key) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('kv', 'readonly');
      const req = tx.objectStore('kv').get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSet(key, value) {
    const db = await idbOpen();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
  async function idbDelete(match) {
    const db = await idbOpen();
    return new Promise(resolve => {
      const tx = db.transaction('kv', 'readwrite');
      const range = match.endsWith('*') ? IDBKeyRange.bound(match.slice(0, -1), match.slice(0, -1) + '\uffff') : match;
      tx.objectStore('kv').delete(range);
      tx.oncomplete = tx.onerror = () => resolve();
    });
  }
  async function hydrate() {
    if (storage()) return;
    try {
      const db = await idbGet(DB_KEY);
      const client = await idbGet(CLIENT_KEY);
      const admin = await idbGet(ADMIN_KEY);
      if (db) memory = db;
      if (client) sessions[CLIENT_KEY] = client;
      if (admin) sessions[ADMIN_KEY] = admin;
    } catch (e) {}
  }
  async function persistIdb() {
    if (storage()) {
      try {
        await idbSet(DB_KEY, memory);
        await idbSet(CLIENT_KEY, session(CLIENT_KEY));
        await idbSet(ADMIN_KEY, session(ADMIN_KEY));
      } catch (e) {}
      return;
    }
    try {
      await idbSet(DB_KEY, memory);
      await idbSet(CLIENT_KEY, sessions[CLIENT_KEY] || '');
      await idbSet(ADMIN_KEY, sessions[ADMIN_KEY] || '');
    } catch (e) {}
  }

  function load() {
    const ls = storage();
    if (memory && !ls) return memory;
    try {
      const raw = ls && ls.getItem(DB_KEY);
      if (raw) { memory = JSON.parse(raw); return memory; }
    } catch (e) {}
    memory = seed();
    save(memory, false);
    return memory;
  }
  function save(db, notify) {
    memory = db;
    const ls = storage();
    try { if (ls) ls.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
    if (notify !== false) broadcast();
  }
  function broadcast() {
    try {
      const ch = new BroadcastChannel(CHANNEL);
      ch.postMessage({ type: 'update', at: Date.now() });
      ch.close();
    } catch (e) {}
  }
  const sessions = {};
  function session(key) {
    const ls = storage();
    try { if (ls) return ls.getItem(key) || ''; } catch (e) {}
    return sessions[key] || '';
  }
  function setSession(key, value) {
    sessions[key] = value || '';
    const ls = storage();
    try {
      if (!ls) return;
      if (value) ls.setItem(key, value);
      else ls.removeItem(key);
    } catch (e) {}
  }

  function roomById(db, id) { return db.rooms.find(r => r.id === id); }
  function activeBooking(b) { return ['confirmed', 'in_house'].includes(b.status); }
  function busy(db, roomId, checkIn, checkOut, ignoreHold) {
    const booked = db.bookings.some(b => b.room_id === roomId && activeBooking(b) && overlaps(checkIn, checkOut, b.check_in, b.check_out));
    const held = db.holds.some(h => h.room_id === roomId && h.token !== ignoreHold && h.expires > Date.now() && overlaps(checkIn, checkOut, h.check_in, h.check_out));
    const room = roomById(db, roomId);
    const blocked = room && (room.status === 'blocked' || room.status === 'maintenance');
    return booked || held || blocked;
  }
  function price(room, checkIn, checkOut) {
    return room.price * nights(checkIn, checkOut);
  }
  // Fotos do site do hotel (images/hotel/fotos.json) e fotos trocadas em "Escolher mídia".
  // As enviadas ficam no IndexedDB deste navegador: não cabem no localStorage.
  let catalog = null;
  const mediaUrls = new Map();
  async function loadMedia(db) {
    if (!catalog) {
      try { catalog = await (await fetch(appBase() + '/images/hotel/fotos.json')).json(); } catch (e) {}
    }
    const keys = Object.values(db.media || {}).flat().map(p => p.media)
      .concat(Object.values(db.plans || {}).map(p => p.media)).filter(Boolean);
    for (const key of keys) {
      if (mediaUrls.has(key)) continue;
      const blob = await idbGet(key).catch(() => null);
      if (blob) mediaUrls.set(key, URL.createObjectURL ? URL.createObjectURL(blob) : '');
    }
  }
  function photoList(db, target) {
    if (db.media && db.media[target]) return db.media[target];
    const [kind, id] = target.split(':');
    const source = kind === 'room'
      ? ((catalog && catalog.categories[(roomById(db, id) || {}).category]) || [])
      : (((catalog && catalog.areas.find(a => a.area === id)) || {}).photos || []);
    return source.map((p, i) => ({ ...p, id: target + '#' + i }));
  }
  function photosFor(db, target) {
    return photoList(db, target).map((p, i) => {
      const url = p.media ? mediaUrls.get(p.media) || '' : '';
      return {
        id: p.id, photo_type: p.photo_type, caption: p.caption, alt_text: p.caption,
        thumb: url || p.thumb, full: url || p.full, sort_order: i + 1, status: 'published',
        credit: p.media ? '' : (catalog && catalog.credit) || '', authorized_by_hotel: true, is_synthetic: false
      };
    }).filter(p => p.thumb);
  }
  function areas(db) {
    return ((catalog && catalog.areas) || []).map(a => ({ area: a.area, title: a.title, photos: photosFor(db, 'area:' + a.area) }));
  }
  function planFor(db, floor) {
    const p = (db.plans || {})[floor];
    if (!p || !mediaUrls.get(p.media)) return null;
    return { url: mediaUrls.get(p.media), width: p.width, height: p.height, fictitious: false,
      regions: p.regions.map(r => ({ room_id: r.room_id, label: (roomById(db, r.room_id) || {}).number, polygon: r.polygon })) };
  }

  const photoLimit = 12;
  async function changeMedia(body) {
    if (!adminUser()) return err(401, 'Entre na sua conta.');
    const db = load();
    const [kind, id] = String(body.target || '').split(':');
    const known = kind === 'room' ? roomById(db, id) : kind === 'area' ? catalog && catalog.areas.some(a => a.area === id)
      : kind === 'plan' ? db.rooms.some(r => r.floor === id) : false;
    if (!known) return err(404, 'Não encontrado.');
    let key = '';
    if (body.image) {
      let bytes;
      try { bytes = Uint8Array.from(atob(body.image), c => c.charCodeAt(0)); } catch (e) { return err(400, 'Imagem inválida.'); }
      if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return err(400, 'Envie uma imagem JPEG, PNG ou WebP.');
      if (bytes.length > (kind === 'plan' ? 1000000 : 200000)) return err(413, 'Imagem muito grande.');
      key = 'media:' + uuid();
      try { await idbSet(key, new Blob([bytes], { type: 'image/jpeg' })); } catch (e) { return err(507, 'O navegador não tem espaço para guardar a imagem.'); }
    }
    const drop = p => { if (p && p.media) { idbDelete(p.media); mediaUrls.delete(p.media); } };
    if (kind === 'plan') {
      db.plans = db.plans || {};
      const plan = db.plans[id];
      if (body.action === 'set' && key) {
        drop(plan);
        // Uma imagem nova não reaproveita as posições marcadas na anterior.
        db.plans[id] = { media: key, width: Number(body.width) || 1, height: Number(body.height) || 1, regions: [] };
      } else if (body.action === 'remove' && plan) {
        drop(plan); delete db.plans[id];
      } else if (body.action === 'region' && plan && Array.isArray(body.polygon) && roomById(db, body.room_id)) {
        plan.regions = plan.regions.filter(r => r.room_id !== body.room_id);
        if (body.polygon.length >= 3) plan.regions.push({ room_id: body.room_id, polygon: body.polygon });
      } else return err(400, 'Operação desconhecida.');
    } else {
      const target = kind + ':' + id;
      const list = photoList(db, target).slice();
      const at = list.findIndex(p => p.id === body.photo_id);
      const photo = () => ({ id: key, media: key, photo_type: body.photo_type || (at >= 0 ? list[at].photo_type : kind === 'area' ? 'area' : 'bedroom'),
        caption: String(body.caption || '').trim().slice(0, 200) || 'Foto enviada pelo hotel' });
      if (body.action === 'add' && key) {
        if (list.length >= photoLimit) return err(409, 'Limite de ' + photoLimit + ' fotos.');
        list.push(photo());
      } else if (body.action === 'replace' && key && at >= 0) {
        drop(list[at]); list[at] = photo();
      } else if (body.action === 'cover' && at >= 0) {
        list.unshift(...list.splice(at, 1));
      } else if (body.action === 'remove' && at >= 0) {
        drop(list[at]); list.splice(at, 1);
      } else return err(400, 'Operação desconhecida.');
      db.media = db.media || {};
      db.media[target] = list;
    }
    save(db);
    return json(200, { ok: true });
  }
  function coverFor(db, room) {
    const photos = photosFor(db, 'room:' + room.id);
    return photos.length ? { url: photos[0].thumb, alt: photos[0].caption, total: photos.length, credit: photos[0].credit } : null;
  }
  function clientPublic(c) {
    return { id: c.id, name: c.name, email: c.email };
  }
  function bookingRow(b) {
    return {
      id: b.id, code: b.code, status: b.status, check_in: b.check_in, check_out: b.check_out,
      adults: b.adults, children: b.children, total: b.total, number: b.number, category: b.category
    };
  }
  function currentClient(db) {
    const id = session(CLIENT_KEY);
    return db.clients.find(c => c.id === id) || null;
  }
  function adminUser() {
    if (session(ADMIN_KEY) !== 'admin') return null;
    return { id: 'admin-demo', name: 'Administrador de Demonstração', email: 'administrador.conta-teste@example.invalid' };
  }
  function adminProfile() {
    return {
      user: adminUser(),
      hotel: { id: 'hotel-demo', name: 'Silvestre Praia Hotel' },
      hotels: [{ id: 'hotel-demo', name: 'Silvestre Praia Hotel' }],
      role: 'Proprietário', permissions: ['pms.read', 'pms.write'], department: 'Administração',
      owner: true, local: false, platform: false, mfa: false
    };
  }
  function json(status, data) {
    return { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, body: JSON.stringify(data) };
  }
  function err(status, message) { return json(status, { error: message }); }

  function stayPayload(db, booking) {
    const paid = db.charges.filter(c => c.booking_id === booking.id && c.status === 'paid').reduce((s, c) => s + c.amount, 0);
    const payments = db.charges.filter(c => c.booking_id === booking.id).map(c => ({
      id: c.id, method: c.method, status: c.status, amount: c.amount,
      pix_code: c.pix_code || '', qr_code: c.qr_code || ''
    }));
    return {
      hotel: { name: 'Silvestre Praia Hotel' },
      booking_id: booking.id,
      booking: {
        code: booking.code, status: booking.status, check_in: booking.check_in, check_out: booking.check_out,
        adults: booking.adults, children: booking.children, checkin_time: '14:00', checkout_time: '12:00',
        total: booking.total, category: booking.category, number: booking.number,
        amenities: 'Wi-Fi, ar-condicionado e frigobar', paid, charges: 0, discount: 0,
        balance: Math.max(0, booking.total - paid), pending: false, rating: null
      },
      tickets: [], menu: [], orders: [], charges: [], payments, sandbox: true,
      policy: policy(), today: todayISO(), precheckin: booking.precheckin, changes: [],
      blocks: { checkin: false, change: false, cancel: false, checkout: false }
    };
  }
  function policy() {
    return { online_checkin: true, precheckin_review: true, cancel_days: 1, change_days: 1, hold_minutes: 10, checkin_time: '14:00', checkout_time: '12:00', rules: '' };
  }
  function addEvent(db, client, kind, detail, booking) {
    db.events.unshift({
      id: uuid(), kind, detail, created_at: now(), booking_id: booking ? booking.id : null,
      name: client ? client.name : 'Sistema', email: client ? client.email : '', code: booking ? booking.code : ''
    });
    if (client) client.last_activity = now();
  }
  function conversationFor(db, client) {
    let c = db.conversations.find(x => x.contact_id === client.id && x.channel === 'portal');
    if (!c) {
      c = {
        id: uuid(), channel: 'portal', contact_id: client.id, contact_name: client.name, status: 'open', unread: 0,
        last_message_at: now(), guest_id: client.guest_id, guest_name: client.name, booking_id: null, booking_code: null,
        preview: '', needs_human: false, messages: []
      };
      db.conversations.unshift(c);
    }
    return c;
  }
  function assistant(text) {
    const t = (text || '').toLowerCase();
    if (t.includes('pix') || t.includes('pag')) return 'O pagamento é simulado. Abra Pagamentos, gere o Pix e use “Simular Pagamento Aprovado”.';
    if (t.includes('reserva')) return 'Para reservar, escolha as datas em Quartos & Mapa 3D, selecione um quarto e confirme. A reserva aparece no painel ADM neste mesmo navegador.';
    if (t.includes('check')) return 'O pré-check-in fica em Minhas Reservas, no botão de abrir a estadia.';
    if (t.includes('humano') || t.includes('recep')) return 'Pedido registrado. A recepção fictícia responde pela Caixa Omnichannel.';
    return 'Recebi sua mensagem. Esta demonstração usa respostas automáticas por regras e dados fictícios.';
  }
  function qrData() {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  }

  function pms(db) {
    const today = todayISO();
    const rooms = db.rooms.map(r => {
      const occ = db.bookings.find(b => b.room_id === r.id && b.status === 'in_house');
      const state = occ ? 'occupied' : (r.status || 'available');
      return { ...r, state, status: r.status };
    });
    const occupied = rooms.filter(r => r.state === 'occupied').length;
    return {
      today, date: today,
      metrics: {
        rooms: rooms.length, available: rooms.filter(r => r.state === 'available').length, date: today,
        arrivals: db.bookings.filter(b => b.check_in === today && b.status === 'confirmed').length,
        departures: 0, checkedIn: occupied, checkedOut: 0, occupied,
        occupancy: rooms.length ? Math.round(occupied * 100 / rooms.length) : 0,
        revenue: 0, adr: 0, revpar: 0, trevpar: 0, cancellations: 0, noShows: 0, satisfaction: 0,
        future: db.bookings.filter(b => b.status === 'confirmed').length, avgNights: 2, returning: 0, productivity: 0, serviceMinutes: 0
      },
      trend: [],
      rooms,
      bookings: db.bookings.filter(b => !['held', 'expired'].includes(b.status)),
      categories: [...new Map(rooms.map(r => [r.category_id,
        { id: r.category_id, name: r.category, capacity: r.capacity, price: r.price, amenities: 'Wi-Fi' }])).values()],
      rates: [], guests: [], tasks: db.tasks
    };
  }

  function grid(db, daysCount) {
    const today = todayISO();
    const days = Array.from({ length: daysCount }, (_, i) => plus(today, i));
    const rooms = db.rooms.map(r => ({
      id: r.id, number: r.number, status: r.status, category: r.category, capacity: r.capacity, floor: r.floor,
      cells: days.map(day => {
        const b = db.bookings.find(x => x.room_id === r.id && activeBooking(x) && x.check_in <= day && day < x.check_out);
        if (b) return { status: b.status === 'in_house' ? 'occupied' : 'reserved', booking: b.id };
        if (r.status === 'cleaning') return { status: 'cleaning' };
        if (r.status === 'blocked') return { status: 'blocked' };
        return { status: 'available' };
      })
    }));
    return { today, start: today, days, rooms, bookings: db.bookings };
  }

  function map(db) {
    const floors = [];
    for (const room of db.rooms) {
      let f = floors.find(x => x.floor === room.floor);
      if (!f) { f = { floor: room.floor, plan: planFor(db, room.floor), rooms: [] }; floors.push(f); }
      const b = db.bookings.find(x => x.room_id === room.id && x.status === 'in_house');
      f.rooms.push({
        id: room.id, number: room.number, status: room.status, category: room.category, capacity: room.capacity,
        floor: room.floor, state: b ? 'occupied' : room.status, booking: b ? b.id : null
      });
    }
    return { today: todayISO(), date: todayISO(), floors };
  }

  function handle(method, url, bodyText) {
    const u = new URL(url, 'https://static.local/');
    let path = u.pathname;
    const base = appBase();
    if (base && path.startsWith(base + '/')) path = path.slice(base.length);
    if (!path.startsWith('/api/')) return null;
    let body = {};
    if (bodyText) { try { body = JSON.parse(bodyText); } catch (e) { return err(400, 'Envie dados em JSON.'); } }
    const db = load();
    db.holds = (db.holds || []).filter(h => h.expires > Date.now());

    if (path === '/api/demo' && method === 'GET') {
      return json(200, {
        demo: true,
        instructions: [
          'Administrador: entre em Usuário com login teste e senha ADM.',
          'Cliente: entre em Cliente com login cliente e senha teste, ou crie sua própria conta (e-mail terminando em @example.invalid).',
          'O cliente de demonstração já possui uma reserva fictícia. Dados fictícios.',
          'Demonstração estática: os dados ficam só neste navegador.'
        ]
      });
    }
    if (path === '/api/demo' && method === 'POST') {
      if (body.action === 'admin') { setSession(ADMIN_KEY, 'admin'); return json(200, { ok: true }); }
      return err(400, 'Operação desconhecida.');
    }

    if (path === '/api/auth' && method === 'GET') {
      const user = adminUser();
      return json(200, user ? adminProfile() : { user: null, local: false, mfa: false });
    }
    if (path === '/api/auth' && method === 'POST') {
      if (body.action === 'logout') { setSession(ADMIN_KEY, ''); return json(200, { ok: true }); }
      if (body.action === 'login') {
        const email = String(body.email || '').trim().toLowerCase();
        if ((email === 'teste' || email === 'administrador.conta-teste@example.invalid') && body.password === 'ADM') {
          setSession(ADMIN_KEY, 'admin');
          return json(200, adminProfile());
        }
        return err(401, 'Login ou senha inválidos.');
      }
      return err(400, 'Operação desconhecida.');
    }

    if (path === '/api/client' && method === 'GET') {
      const c = currentClient(db);
      if (!c) return err(401, 'Entre na sua conta de cliente.');
      return json(200, {
        ...clientPublic(c),
        bookings: db.bookings.filter(b => b.client_id === c.id && !['held', 'expired'].includes(b.status)).map(bookingRow),
        today: todayISO(),
        policy: policy()
      });
    }

    if (path === '/api/client' && method === 'POST') {
      const action = body.action;
      if (action === 'login') {
        const email = String(body.email || '').trim().toLowerCase();
        const c = db.clients.find(x => (x.login === email || x.email === email) && x.password === body.password);
        if (!c) return err(401, 'Login ou senha inválidos.');
        setSession(CLIENT_KEY, c.id);
        return json(200, clientPublic(c));
      }
      if (action === 'signup') {
        const email = String(body.email || '').trim().toLowerCase();
        const name = String(body.name || '').trim();
        const password = String(body.password || '');
        if (!email.endsWith('@example.invalid')) return err(400, 'Nesta demonstração use um e-mail fictício terminado em @example.invalid.');
        if (password.length < 8) return err(400, 'A senha deve ter pelo menos 8 caracteres.');
        if (!name) return err(400, 'Informe o nome.');
        if (db.clients.some(x => x.email === email)) return err(409, 'Já existe uma conta com este e-mail.');
        const c = { id: uuid(), name, email, login: email, password, guest_id: uuid(), created_at: now(), last_activity: now() };
        db.clients.push(c);
        setSession(CLIENT_KEY, c.id);
        addEvent(db, c, 'signup', 'Criou conta fictícia', null);
        save(db);
        return json(200, clientPublic(c));
      }
      if (action === 'logout') { setSession(CLIENT_KEY, ''); return json(200, { ok: true }); }

      const c = currentClient(db);
      if (!c) return err(401, 'Entre na sua conta de cliente.');

      if (action === 'availability') {
        const checkIn = body.check_in, checkOut = body.check_out;
        const rooms = db.rooms.filter(r => !busy(db, r.id, checkIn, checkOut)).map(r => ({
          id: r.id, number: r.number, category: r.category, capacity: r.capacity, floor: r.floor,
          amenities: r.amenities, total: price(r, checkIn, checkOut),
          description: r.category,
          cover: coverFor(db, r)
        }));
        const free = new Set(rooms.map(r => r.id));
        const plans = [...new Set(db.rooms.map(r => r.floor))].map(floor => ({ floor, ...planFor(db, floor) })).filter(p => p.url)
          .map(p => ({ ...p, regions: p.regions.map(g => ({ ...g, available: free.has(g.room_id) })) }));
        return json(200, { rooms, plans });
      }
      if (action === 'gallery') {
        const room = roomById(db, body.room_id);
        if (!room) return err(404, 'Não encontrado.');
        return json(200, { photos: photosFor(db, 'room:' + room.id) });
      }
      if (action === 'hold') {
        const room = roomById(db, body.room_id);
        if (!room) return err(404, 'Não encontrado.');
        if (busy(db, room.id, body.check_in, body.check_out, body.hold)) return err(409, 'Quarto indisponível neste período.');
        db.holds = db.holds.filter(h => h.token !== body.hold);
        db.holds.push({ token: body.hold, room_id: room.id, check_in: body.check_in, check_out: body.check_out, client_id: c.id, expires: Date.now() + 10 * 60000 });
        save(db);
        return json(200, { ok: true, hold: body.hold });
      }
      if (action === 'book') {
        const room = roomById(db, body.room_id);
        if (!room) return err(404, 'Não encontrado.');
        if (busy(db, room.id, body.check_in, body.check_out, body.hold)) return err(409, 'Quarto indisponível neste período.');
        const booking = {
          id: uuid(), code: code('RS'), room_id: room.id, number: room.number, category: room.category,
          check_in: body.check_in, check_out: body.check_out, checkin_time: '14:00', checkout_time: '12:00',
          adults: body.adults || 2, children: body.children || 0, channel: 'Portal', status: 'confirmed',
          created_at: now(), updated_at: now(), guest_id: c.guest_id, guest_name: c.name, client_id: c.id,
          notes: body.notes || '', companions: [], total: price(room, body.check_in, body.check_out), precheckin: null
        };
        db.bookings.push(booking);
        db.holds = db.holds.filter(h => h.token !== body.hold);
        addEvent(db, c, 'booking', 'Reserva ' + booking.code, booking);
        save(db);
        return json(200, { id: booking.id, code: booking.code, total: booking.total });
      }

      const own = id => db.bookings.find(b => b.id === id && b.client_id === c.id);
      if (action === 'stay') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        return json(200, stayPayload(db, b));
      }
      if (action === 'precheckin') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        b.precheckin = { status: 'pending', arrival_time: body.arrival_time || '14:00', notes: body.notes || '' };
        addEvent(db, c, 'booking', 'Pré-check-in enviado', b);
        save(db);
        return json(200, { ok: true });
      }
      if (action === 'checkin') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        b.status = 'in_house';
        const room = roomById(db, b.room_id);
        if (room) { room.status = 'occupied'; room.state = 'occupied'; }
        addEvent(db, c, 'booking', 'Check-in realizado', b);
        save(db);
        return json(200, { ok: true });
      }
      if (action === 'departure') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        b.status = 'completed';
        const room = roomById(db, b.room_id);
        if (room) { room.status = 'cleaning'; room.state = 'cleaning'; }
        db.documents.push({ number: String(db.documents.length + 1).padStart(4, '0'), code: b.code, amount: b.total, status: 'simulada' });
        save(db);
        return json(200, { ok: true });
      }
      if (action === 'cancel') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        b.status = 'cancelled';
        addEvent(db, c, 'booking', 'Reserva cancelada', b);
        save(db);
        return json(200, { ok: true });
      }
      if (action === 'pay') {
        const b = own(body.booking_id);
        if (!b) return err(404, 'Não encontrado.');
        const method = body.method === 'card' ? 'card' : 'pix';
        const charge = {
          id: uuid(), booking_id: b.id, provider: 'sandbox', method, amount: Number(body.amount) || b.total,
          status: 'pending', expires_at: new Date(Date.now() + 3600000).toISOString(), created_at: now(),
          origin: 'guest', payment_id: null, refunded: 0, card: null, code: b.code,
          pix_code: method === 'pix' ? '00020126SANDBOX-SILVESTRE-SEM-VALOR' : '',
          qr_code: method === 'pix' ? qrData() : ''
        };
        db.charges.push(charge);
        save(db);
        return json(200, { id: charge.id, status: charge.status });
      }
      if (action === 'simulate') {
        const charge = db.charges.find(x => x.id === body.id && x.booking_id === body.booking_id);
        if (!charge) return err(404, 'Não encontrado.');
        charge.status = body.outcome === 'paid' ? 'paid' : charge.status;
        save(db);
        return json(200, { ok: true, status: charge.status });
      }
      if (action === 'messages') {
        const conv = conversationFor(db, c);
        return json(200, {
          conversation: conv.id, needs_human: !!conv.needs_human,
          messages: conv.messages.map(m => ({ direction: m.direction, body: m.body, sender_label: m.sender_label }))
        });
      }
      if (action === 'message') {
        const conv = conversationFor(db, c);
        const text = String(body.text || '').trim();
        if (!text) return err(400, 'Escreva uma mensagem.');
        conv.messages.push({ id: uuid(), direction: 'in', body: text, sender_label: 'Você', created_at: now(), status: 'received', automatic: false, author: c.name, subject: '', suggestion: '' });
        const reply = assistant(text);
        conv.messages.push({ id: uuid(), direction: 'out', body: reply, sender_label: 'Hotel / Assistente', created_at: now(), status: 'sent', automatic: true, author: 'Assistente', subject: '', suggestion: '' });
        conv.preview = text; conv.last_message_at = now(); conv.unread = (conv.unread || 0) + 1;
        addEvent(db, c, 'message', 'Enviou mensagem', null);
        save(db);
        return json(200, { ok: true });
      }
      if (action === 'human') {
        const conv = conversationFor(db, c);
        conv.needs_human = true;
        save(db);
        return json(200, { needs_human: true });
      }
      return err(400, 'Operação desconhecida.');
    }

    if (path === '/api/media' && method === 'GET')
      return json(200, { credit: (catalog && catalog.credit) || '', areas: areas(db), plan_upload: true });

    if (!adminUser() && path.startsWith('/api/') && !path.startsWith('/api/photos')) {
      if (['/api/pms', '/api/clients', '/api/inbox', '/api/payments', '/api/automations', '/api/live'].some(p => path === p || path.startsWith(p + '/')))
        return err(401, 'Entre na sua conta.');
    }

    if (path === '/api/pms' && method === 'GET') return json(200, pms(db));
    if (path === '/api/pms' && method === 'POST') {
      if (body.action === 'status') {
        const room = roomById(db, body.id);
        if (!room) return err(404, 'Não encontrado.');
        room.status = body.status; room.state = body.status;
        save(db);
        return json(200, { ok: true });
      }
      if (['checkin', 'checkout', 'no_show'].includes(body.action)) {
        const b = db.bookings.find(x => x.id === body.id);
        if (!b) return err(404, 'Não encontrado.');
        if (body.action === 'checkin') b.status = 'in_house';
        if (body.action === 'checkout') {
          b.status = 'completed';
          db.documents.push({ number: String(db.documents.length + 1).padStart(4, '0'), code: b.code, amount: b.total, status: 'simulada' });
        }
        if (body.action === 'no_show') b.status = 'no_show';
        save(db);
        return json(200, { ok: true });
      }
      if (body.action === 'progress') {
        const t = db.tasks.find(x => x.id === body.id);
        if (!t) return err(404, 'Não encontrado.');
        t.status = body.status;
        if (t.status === 'done') t.completed_at = now();
        save(db);
        return json(200, { ok: true });
      }
      return err(400, 'Operação desconhecida.');
    }
    if (path === '/api/pms/grid' && method === 'GET') return json(200, grid(db, Number(u.searchParams.get('days') || 14)));
    if (path === '/api/pms/map' && method === 'GET') {
      const roomId = u.searchParams.get('room');
      if (!roomId) return json(200, map(db));
      const room = roomById(db, roomId);
      if (!room) return err(404, 'Não encontrado.');
      const current = db.bookings.find(b => b.room_id === room.id && b.status === 'in_house') || null;
      const next = db.bookings.find(b => b.room_id === room.id && b.status === 'confirmed') || null;
      return json(200, { room, current, next, photos: photosFor(db, 'room:' + room.id) });
    }
    if (path === '/api/pms/journey' && method === 'GET') {
      const pending = db.bookings.filter(b => b.precheckin && b.precheckin.status === 'pending').map(b => ({ booking_id: b.id, id: b.id, code: b.code, guest_name: b.guest_name }));
      return json(200, { pending });
    }
    if (path === '/api/pms/journey' && method === 'POST') {
      const b = db.bookings.find(x => x.id === body.booking_id);
      if (!b || !b.precheckin) return err(404, 'Não encontrado.');
      b.precheckin.status = body.status || 'approved';
      save(db);
      return json(200, { ok: true });
    }
    if (path === '/api/clients' && method === 'GET') {
      return json(200, {
        clients: db.clients.map(c => ({
          id: c.id, name: c.name, email: c.email, created_at: c.created_at, guest_id: c.guest_id,
          bookings: db.bookings.filter(b => b.client_id === c.id).length, last_activity: c.last_activity
        })),
        events: db.events
      });
    }
    if (path === '/api/payments' && method === 'GET') {
      return json(200, { sandbox: true, stripe: false, charges: db.charges, issues: [] });
    }
    if (path === '/api/payments' && method === 'POST') {
      const charge = db.charges.find(x => x.id === body.id);
      if (!charge) return err(404, 'Não encontrado.');
      if (body.action === 'simulate') charge.status = 'paid';
      save(db);
      return json(200, { ok: true });
    }
    if (path === '/api/inbox' && method === 'GET') {
      const id = u.searchParams.get('id');
      if (!id) return json(200, { conversations: db.conversations.map(c => ({ ...c, last_message: c.preview, messages: undefined })) });
      const conv = db.conversations.find(c => c.id === id);
      if (!conv) return err(404, 'Não encontrado.');
      conv.unread = 0;
      save(db, false);
      return json(200, { ...conv, conversation: conv });
    }
    if (path === '/api/inbox' && method === 'POST') {
      const conv = db.conversations.find(c => c.id === body.id);
      if (!conv) return err(404, 'Não encontrado.');
      const text = String(body.text || '').trim();
      conv.messages.push({ id: uuid(), direction: 'out', body: text, sender_label: 'Hotel / Assistente', created_at: now(), status: 'sent', automatic: false, author: 'Administrador', subject: '', suggestion: '' });
      conv.preview = text; conv.last_message_at = now();
      save(db);
      return json(200, { ok: true });
    }
    if (path === '/api/automations' && method === 'GET') {
      return json(200, {
        settings: db.automations,
        accounts: [
          { channel: 'email', external_id: 'hotel@sandbox.invalid', mode: 'sandbox', enabled: true },
          { channel: 'whatsapp', external_id: 'sbx_whatsapp', mode: 'sandbox', enabled: true }
        ],
        runs: db.runs,
        documents: db.documents
      });
    }
    if (path === '/api/automations' && method === 'POST') {
      if (body.action === 'set') {
        const s = db.automations.find(x => x.kind === body.kind);
        if (s) { s.enabled = !!body.enabled; if (body.days) s.days = body.days; }
      } else if (body.action === 'test' || body.action === 'process') {
        db.runs.unshift({ id: uuid(), kind: body.kind || 'process', status: 'done', detail: 'Execução simulada.', test: body.action === 'test', created_at: now(), finished_at: now(), code: '' });
      }
      save(db);
      return json(200, { ok: true });
    }
    if (path === '/api/live') {
      return { status: 200, headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }, body: ': static\n\n', sse: true };
    }
    return err(404, 'Não encontrado.');
  }

  async function reset() {
    memory = null;
    mediaUrls.clear();
    await idbDelete('media:*').catch(() => {});
    const ls = storage();
    try {
      if (ls) {
        ls.removeItem(DB_KEY);
        ls.removeItem(CLIENT_KEY);
        ls.removeItem(ADMIN_KEY);
      }
    } catch (e) {}
    sessions[CLIENT_KEY] = '';
    sessions[ADMIN_KEY] = '';
    save(seed(), true);
  }
  function reloadFromStorage() { memory = null; }

  async function handleAsync(method, url, body) {
    await hydrate();
    await loadMedia(load());
    let result;
    if (method === 'POST' && /\/api\/media$/.test(new URL(url, 'https://static.local/').pathname)) {
      try { result = await changeMedia(JSON.parse(body)); } catch (e) { result = err(400, 'Envie dados em JSON.'); }
      await loadMedia(load());
    } else result = handle(method, url, body);
    await persistIdb();
    return result;
  }
  root.SilvestreStatic = { handle, handleAsync, reset, reloadFromStorage, hydrate, CHANNEL, DB_KEY };
})(typeof self !== 'undefined' ? self : globalThis);
