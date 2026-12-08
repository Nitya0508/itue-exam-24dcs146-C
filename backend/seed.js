require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const INITIAL_HUBS = [
  {
    name: 'Anand Central Dispatch',
    city: 'Anand',
    pincode: '388001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad West Freight Hub',
    city: 'Ahmedabad',
    pincode: '380015',
    isOperational: true,
  },
  {
    name: 'Vadodara Ring Road Depot',
    city: 'Vadodara',
    pincode: '390007',
    isOperational: true,
  },
  {
    name: 'Surat Textile Corridor Annex',
    city: 'Surat',
    pincode: '395002',
    isOperational: false,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required in .env to run the seed script.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const existingHubs = await Hub.countDocuments();
  if (existingHubs === 0) {
    await Hub.insertMany(INITIAL_HUBS);
    console.log('Seeded 4 hubs (including 1 non-operational hub).');
  } else {
    console.log(`Hubs collection already has ${existingHubs} document(s); skipping hub insert.`);
  }

  const demoAccounts = [
    {
      name: 'Aarav Patel',
      email: 'customer@swiftparcel.in',
      password: 'password123',
      phone: '9876543210',
      role: 'customer',
    },
    {
      name: 'Meera Desai (Dispatch Agent)',
      email: 'agent@swiftparcel.in',
      password: 'password123',
      phone: '9825012345',
      role: 'agent',
    },
    {
      name: 'Vikram Shah (System Admin)',
      email: 'admin@swiftparcel.in',
      password: 'password123',
      phone: '9825099999',
      role: 'admin',
    },
  ];

  for (const account of demoAccounts) {
    const exists = await Customer.findOne({ email: account.email });
    if (!exists) {
      const hashedPassword = await bcrypt.hash(account.password, 10);
      await Customer.create({
        ...account,
        password: hashedPassword,
      });
      console.log(`Seeded ${account.role}: ${account.email}`);
    } else {
      console.log(`Account already exists: ${account.email}`);
    }
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seed().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
