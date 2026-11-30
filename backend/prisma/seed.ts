import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting PasaHero database seed...');

  // 1. Clean existing records in reverse dependency order
  await prisma.discrepancyAlert.deleteMany();
  await prisma.passengerEvent.deleteMany();
  await prisma.gpsLog.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.fareConfig.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.route.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing database entries.');

  // 2. Hash default passwords
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('PasaHero2024!', salt);

  // 3. Seed Users (Admin, Operator, Driver, Conductor)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@pasahero.ph',
      password: passwordHash,
      firstName: 'Maria',
      lastName: 'Santos',
      phone: '+639171234567',
      role: 'ADMIN',
      isActive: true,
    },
  });

  const operator = await prisma.user.create({
    data: {
      email: 'operator@pasahero.ph',
      password: passwordHash,
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      phone: '+639181234567',
      role: 'OPERATOR',
      isActive: true,
    },
  });

  const driver = await prisma.user.create({
    data: {
      email: 'driver@pasahero.ph',
      password: passwordHash,
      firstName: 'Roberto',
      lastName: 'Reyes',
      phone: '+639191234567',
      role: 'DRIVER',
      isActive: true,
    },
  });

  const conductor = await prisma.user.create({
    data: {
      email: 'conductor@pasahero.ph',
      password: passwordHash,
      firstName: 'Eduardo',
      lastName: 'Mendoza',
      phone: '+639201234567',
      role: 'CONDUCTOR',
      isActive: true,
    },
  });

  console.log(`👤 Created 4 demo users: Admin (${admin.email}), Operator (${operator.email}), Driver (${driver.email}), Conductor (${conductor.email})`);

  // 4. Seed Routes
  const route1 = await prisma.route.create({
    data: {
      code: 'R01-QCTAF',
      name: 'Quezon Ave to Taft Ave via Espana',
      origin: 'Philcoa / QC Circle',
      destination: 'Taft Ave / Buendia',
      distanceKm: 16.5,
      stops: [
        { name: 'Philcoa', lat: 14.6538, lng: 121.0532, seq: 1 },
        { name: 'Quezon Ave MRT', lat: 14.6429, lng: 121.0384, seq: 2 },
        { name: 'Welcome Rotonda', lat: 14.6191, lng: 121.0016, seq: 3 },
        { name: 'UST Espana', lat: 14.6083, lng: 120.9897, seq: 4 },
        { name: 'Quiapo Church', lat: 14.5988, lng: 120.9837, seq: 5 },
        { name: 'City Hall Manila', lat: 14.5898, lng: 120.9818, seq: 6 },
        { name: 'Buendia Taft', lat: 14.5544, lng: 120.9972, seq: 7 },
      ],
      isActive: true,
    },
  });

  const route2 = await prisma.route.create({
    data: {
      code: 'R02-EDSA',
      name: 'EDSA Busway Carousel',
      origin: 'Monumento, Caloocan',
      destination: 'PITX, Paranaque',
      distanceKm: 28.0,
      stops: [
        { name: 'Monumento', lat: 14.6575, lng: 120.9836, seq: 1 },
        { name: 'North Ave', lat: 14.6534, lng: 121.0322, seq: 2 },
        { name: 'Cubao', lat: 14.6192, lng: 121.0514, seq: 3 },
        { name: 'Ortigas', lat: 14.5869, lng: 121.0578, seq: 4 },
        { name: 'Guadalupe', lat: 14.5671, lng: 121.0452, seq: 5 },
        { name: 'Ayala', lat: 14.5492, lng: 121.0278, seq: 6 },
        { name: 'PITX', lat: 14.5097, lng: 120.9917, seq: 7 },
      ],
      isActive: true,
    },
  });

  console.log(`🛣️  Created 2 routes: ${route1.name}, ${route2.name}`);

  // 5. Seed Vehicles
  const vehicle1 = await prisma.vehicle.create({
    data: {
      plateNumber: 'ABC-1234',
      model: 'Hino Modern PUV Class 2',
      capacity: 23,
      type: 'MODERN_JEEPNEY',
      currentLat: 14.6538,
      currentLng: 121.0532,
      lastLocationUpdate: new Date(),
      assignedDriverId: driver.id,
      isActive: true,
    },
  });

  const vehicle2 = await prisma.vehicle.create({
    data: {
      plateNumber: 'XYZ-9876',
      model: 'Yutong City Bus Low Floor',
      capacity: 55,
      type: 'BUS',
      currentLat: 14.6575,
      currentLng: 120.9836,
      lastLocationUpdate: new Date(),
      assignedDriverId: null,
      isActive: true,
    },
  });

  console.log(`🚌 Created 2 vehicles: ${vehicle1.plateNumber} (${vehicle1.type}), ${vehicle2.plateNumber} (${vehicle2.type})`);

  // 6. Seed Fare Configurations (LTFRB Philippine fare matrices)
  const fareTypes: Array<'REGULAR' | 'STUDENT' | 'SENIOR' | 'PWD'> = ['REGULAR', 'STUDENT', 'SENIOR', 'PWD'];

  for (const fareType of fareTypes) {
    const isDiscounted = fareType !== 'REGULAR';
    // Modern Jeepney fares
    await prisma.fareConfig.create({
      data: {
        routeId: route1.id,
        vehicleType: 'MODERN_JEEPNEY',
        fareType,
        baseFare: isDiscounted ? 12.0 : 15.0,
        baseDistanceKm: 4.0,
        perKmRate: isDiscounted ? 1.8 : 2.2,
        isActive: true,
      },
    });

    // Bus fares
    await prisma.fareConfig.create({
      data: {
        routeId: route2.id,
        vehicleType: 'BUS',
        fareType,
        baseFare: isDiscounted ? 12.0 : 15.0,
        baseDistanceKm: 5.0,
        perKmRate: isDiscounted ? 2.15 : 2.65,
        isActive: true,
      },
    });
  }

  console.log('💰 Seeded fare configurations for all fare classes.');
  console.log('✅ PasaHero database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
