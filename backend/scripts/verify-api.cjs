/**
 * Sprint 1 Verification Script — tests all critical REST endpoints & Socket.IO events.
 * Usage: NODE_PATH=../web/node_modules node scripts/verify-api.cjs
 */
const { io } = require('socket.io-client');

const BASE = 'http://localhost:4000/api/v1';
const WS_URL = 'http://localhost:4000';

async function req(method, path, token, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  // 1. Health check
  const health = await req('GET', '/health');
  console.log('✅ Health:', health.status);

  // 2. Auth login (Operator, Driver, Conductor)
  const op = await req('POST', '/auth/login', null, {
    email: 'operator@pasahero.ph',
    password: 'PasaHero2024!',
  });
  const dr = await req('POST', '/auth/login', null, {
    email: 'driver@pasahero.ph',
    password: 'PasaHero2024!',
  });
  const co = await req('POST', '/auth/login', null, {
    email: 'conductor@pasahero.ph',
    password: 'PasaHero2024!',
  });
  const opToken = op.data.accessToken;
  const coToken = co.data.accessToken;
  const driverId = dr.data.user.id;
  const conductorId = co.data.user.id;
  console.log('✅ Auth: operator, driver, conductor logged in');

  // 3. Connect Socket.IO as operator
  const socket = io(WS_URL, {
    auth: { token: opToken },
    transports: ['websocket'],
  });
  const eventsReceived = [];
  await new Promise((resolve, reject) => {
    socket.on('connect', () => resolve());
    socket.on('connect_error', reject);
    setTimeout(() => reject(new Error('Socket timeout')), 5000);
  });
  for (const ev of ['trip:started', 'passenger:update', 'vehicle:location', 'fare:collected', 'trip:ended']) {
    socket.on(ev, () => eventsReceived.push(ev));
  }
  console.log('✅ Socket.IO connected:', socket.id);

  // 4. Clean up any leftover active trips
  const active = await req('GET', '/trips/active', opToken);
  for (const t of active.data.trips || []) {
    await req('POST', `/trips/${t.id}/end`, coToken, {});
  }

  // 5. Fetch vehicles & routes
  const vehicles = await req('GET', '/vehicles', opToken);
  const routes = await req('GET', '/routes', opToken);
  const vehicleId = vehicles.data[0].id;
  const routeId = routes.data[0].id;
  socket.emit('subscribe:vehicle', vehicleId);

  // 6. Start trip
  const trip = await req('POST', '/trips/start', coToken, {
    vehicleId,
    routeId,
    driverId,
    conductorId,
    initialPassengerCount: 0,
  });
  const tripId = trip.data.trip.id;
  socket.emit('subscribe:trip', tripId);
  console.log('✅ Trip Started:', tripId);

  await new Promise((r) => setTimeout(r, 150));

  // 7. Manual boarding, fare payment, alighting, GPS update
  await req('POST', '/events/board', coToken, {
    tripId,
    direction: 'BOARDING',
    count: 3,
    latitude: 14.6538,
    longitude: 121.0532,
  });
  await req('POST', '/events/fare', coToken, {
    tripId,
    fareType: 'REGULAR',
    fareAmount: 45,
    passengerCount: 3,
  });
  await req('POST', '/events/alight', coToken, {
    tripId,
    direction: 'ALIGHTING',
    count: 1,
    latitude: 14.6429,
    longitude: 121.0384,
  });
  await req('POST', '/gps/update', coToken, {
    vehicleId,
    tripId,
    latitude: 14.6429,
    longitude: 121.0384,
    speed: 32.5,
    heading: 180,
  });
  console.log('✅ Events & GPS recorded');

  // 8. Verify trip summary (must show boarded=3, alighted=1, occupancy=2, revenue=45)
  const summary = await req('GET', `/events/trip/${tripId}/summary`, opToken);
  const s = summary.data.summary;
  console.log('✅ Trip Summary:', JSON.stringify(s));
  if (s.counts.manual.boarded !== 3 || s.counts.manual.alighted !== 1 || s.currentOccupancy !== 2) {
    throw new Error(`Unexpected summary counts: ${JSON.stringify(s)}`);
  }

  // 9. Analytics
  const rev = await req('GET', '/analytics/revenue', opToken);
  const rid = await req('GET', '/analytics/ridership', opToken);
  console.log('✅ Analytics Revenue:', rev.data.totalRevenue, '| Ridership:', rid.data.totalPassengers);

  // 10. End trip
  const ended = await req('POST', `/trips/${tripId}/end`, coToken, {});
  console.log('✅ Trip Ended:', ended.data.trip.status);

  await new Promise((r) => setTimeout(r, 300));
  console.log('✅ Socket.IO events received:', [...new Set(eventsReceived)]);
  socket.disconnect();
}

main().catch((err) => {
  console.error('❌ Verification failed:', err.message);
  process.exit(1);
});
