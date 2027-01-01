const dotenv = require('dotenv');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const User = require('./models/User');
const Site = require('./models/Site');
const Attendance = require('./models/Attendance');
const ProgressUpdate = require('./models/ProgressUpdate');
const MaterialLog = require('./models/MaterialLog');

dotenv.config();

const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatDate(d);
};

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing collections...');
  await Promise.all([
    Attendance.deleteMany({}),
    ProgressUpdate.deleteMany({}),
    MaterialLog.deleteMany({}),
    Site.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Creating users...');
  // Using User.create ensures the pre-save bcrypt hashing hook runs
  const admin = await User.create({
    name: 'Vikram Mehta',
    email: 'admin@sitepulse.com',
    password: 'password123',
    phone: '+91 98201 11001',
    role: 'admin',
  });

  const engineer = await User.create({
    name: 'Ananya Sharma',
    email: 'engineer@sitepulse.com',
    password: 'password123',
    phone: '+91 98201 22002',
    role: 'engineer',
  });

  const worker = await User.create({
    name: 'Ramesh Kumar',
    email: 'worker@sitepulse.com',
    password: 'password123',
    phone: '+91 98201 33003',
    role: 'worker',
  });

  const extraWorker1 = await User.create({
    name: 'Suresh Yadav',
    email: 'suresh.worker@sitepulse.com',
    password: 'password123',
    phone: '+91 98201 33004',
    role: 'worker',
  });

  const extraWorker2 = await User.create({
    name: 'Mahesh Verma',
    email: 'mahesh.worker@sitepulse.com',
    password: 'password123',
    phone: '+91 98201 33005',
    role: 'worker',
  });

  console.log('Creating construction sites...');
  const [skylineSite, harborSite, metroSite] = await Site.create([
    {
      name: 'Skyline Residency Tower A',
      location: 'Baner, Pune',
      coordinates: { lat: 18.559, lng: 73.7868 },
      geofenceRadiusMeters: 500,
      status: 'active',
      overallProgress: 64,
      engineers: [engineer._id],
      workers: [worker._id, extraWorker1._id],
      materials: [
        { name: 'Cement', unit: 'bags', stock: 340, minThreshold: 100 },
        { name: 'Steel Rods', unit: 'tons', stock: 18, minThreshold: 8 },
        { name: 'Sand', unit: 'cubic_m', stock: 95, minThreshold: 30 },
        { name: 'Bricks', unit: 'units', stock: 12000, minThreshold: 4000 },
      ],
    },
    {
      name: 'Harborview Commercial Plaza',
      location: 'Andheri West, Mumbai',
      coordinates: { lat: 19.1363, lng: 72.8277 },
      geofenceRadiusMeters: 500,
      status: 'delayed',
      overallProgress: 42,
      engineers: [engineer._id],
      workers: [extraWorker2._id],
      materials: [
        { name: 'Cement', unit: 'bags', stock: 65, minThreshold: 100 },
        { name: 'Steel Rods', unit: 'tons', stock: 6, minThreshold: 10 },
        { name: 'Sand', unit: 'cubic_m', stock: 40, minThreshold: 25 },
        { name: 'Aggregates', unit: 'tons', stock: 55, minThreshold: 20 },
      ],
    },
    {
      name: 'Metro North Logistics Hub',
      location: 'Whitefield, Bengaluru',
      coordinates: { lat: 12.9698, lng: 77.75 },
      geofenceRadiusMeters: 500,
      status: 'active',
      overallProgress: 81,
      engineers: [],
      workers: [],
      materials: [
        { name: 'Cement', unit: 'bags', stock: 210, minThreshold: 80 },
        { name: 'Steel Rods', unit: 'tons', stock: 14, minThreshold: 5 },
        { name: 'Sand', unit: 'cubic_m', stock: 60, minThreshold: 20 },
        { name: 'Bitumen', unit: 'drums', stock: 24, minThreshold: 10 },
      ],
    },
  ]);

  // Link site assignments back to users
  engineer.assignedSites = [skylineSite._id, harborSite._id];
  await engineer.save();

  worker.assignedSite = skylineSite._id;
  await worker.save();

  extraWorker1.assignedSite = skylineSite._id;
  await extraWorker1.save();

  extraWorker2.assignedSite = harborSite._id;
  await extraWorker2.save();

  const today = formatDate(new Date());
  const checkInBase = new Date();
  checkInBase.setHours(8, 30, 0, 0);

  console.log('Creating sample attendance records...');
  await Attendance.create([
    {
      site: skylineSite._id,
      worker: worker._id,
      date: today,
      status: 'present',
      checkInTime: checkInBase,
      checkOutTime: null,
      checkInLocation: {
        lat: 18.5594,
        lng: 73.7871,
        distanceMeters: 54,
      },
      markedBy: worker._id,
    },
    {
      site: skylineSite._id,
      worker: extraWorker1._id,
      date: today,
      status: 'half_day',
      checkInTime: new Date(checkInBase.getTime() + 45 * 60 * 1000),
      checkOutTime: new Date(checkInBase.getTime() + 5 * 60 * 60 * 1000),
      checkInLocation: {
        lat: 18.5586,
        lng: 73.7862,
        distanceMeters: 77,
      },
      checkOutLocation: {
        lat: 18.5591,
        lng: 73.7869,
        distanceMeters: 15,
      },
      markedBy: engineer._id,
    },
    {
      site: harborSite._id,
      worker: extraWorker2._id,
      date: today,
      status: 'present',
      checkInTime: new Date(checkInBase.getTime() + 15 * 60 * 1000),
      checkOutTime: null,
      checkInLocation: {
        lat: 19.1367,
        lng: 72.828,
        distanceMeters: 55,
      },
      markedBy: engineer._id,
    },
  ]);

  console.log('Creating sample progress updates...');
  await ProgressUpdate.create([
    {
      site: skylineSite._id,
      engineer: engineer._id,
      date: daysAgo(2),
      title: '6th Floor Slab Pouring Completed',
      description: 'M25 concrete pouring completed for Tower A wing east with proper vibration and curing.',
      progressPercent: 58,
      photoUrl: null,
    },
    {
      site: skylineSite._id,
      engineer: engineer._id,
      date: today,
      title: '7th Floor Column Rebar Binding',
      description: 'Structural steel reinforcement completed for 14 columns; shuttering scheduled tomorrow.',
      progressPercent: 64,
      photoUrl: null,
    },
    {
      site: harborSite._id,
      engineer: engineer._id,
      date: daysAgo(1),
      title: 'Basement Retaining Wall Waterproofing',
      description: 'Two coats applied on west section; awaiting cement restock to resume north wall plastering.',
      progressPercent: 42,
      photoUrl: null,
    },
    {
      site: metroSite._id,
      engineer: admin._id,
      date: today,
      title: 'Warehouse Bay Roofing Inspection',
      description: 'Truss alignment and sheet fastening passed structural QA inspection.',
      progressPercent: 81,
      photoUrl: null,
    },
  ]);

  console.log('Creating sample material logs...');
  await MaterialLog.create([
    {
      site: skylineSite._id,
      engineer: engineer._id,
      materialName: 'Cement',
      unit: 'bags',
      type: 'received',
      quantity: 200,
      notes: 'Delivery from UltraTech supplier - Batch #UT-402',
    },
    {
      site: skylineSite._id,
      engineer: engineer._id,
      materialName: 'Cement',
      unit: 'bags',
      type: 'used',
      quantity: 60,
      notes: 'Used for 6th floor slab curing and masonry work',
    },
    {
      site: harborSite._id,
      engineer: engineer._id,
      materialName: 'Steel Rods',
      unit: 'tons',
      type: 'used',
      quantity: 4,
      notes: 'Retaining wall reinforcement (low stock alert triggered)',
    },
    {
      site: metroSite._id,
      engineer: admin._id,
      materialName: 'Sand',
      unit: 'cubic_m',
      type: 'received',
      quantity: 35,
      notes: 'Washed river sand unloaded at Gate 2',
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('Demo Accounts (password: password123):');
  console.log('  Admin    -> admin@sitepulse.com');
  console.log('  Engineer -> engineer@sitepulse.com (2 assigned sites)');
  console.log('  Worker   -> worker@sitepulse.com (1 assigned site)');
  console.log('  Extras   -> suresh.worker@sitepulse.com, mahesh.worker@sitepulse.com');

  await mongoose.connection.close();
  process.exit(0);
};

seedDatabase().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.connection.close();
  process.exit(1);
});
