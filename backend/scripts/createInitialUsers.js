require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const bcrypt = require('bcryptjs');

const createInitialUsers = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected...');

        // Check if users already exist
        const vendorExists = await User.findOne({ email: 'vendor@test.com' });
        const customerExists = await User.findOne({ email: 'customer@test.com' });

        // Create Vendor user
        if (!vendorExists) {
            const hashedPassword = await bcrypt.hash('vendor123', 10);
            await User.create({
                name: 'Test Vendor',
                email: 'vendor@test.com',
                password: hashedPassword,
                role: 'vendor',
                isVerified: true,
                verificationStatus: 'approved',
                status: 'active',
                businessDetails: {
                    companyName: 'Test Trading Co.',
                    taxId: 'TAX123456',
                    address: '123 Business Street',
                    phone: '+1234567890'
                }
            });
            console.log('✓ Vendor user created: vendor@test.com / vendor123');
        } else {
            console.log('✓ Vendor user already exists: vendor@test.com');
        }

        // Create Customer user
        if (!customerExists) {
            const hashedPassword = await bcrypt.hash('customer123', 10);
            await User.create({
                name: 'Test Customer',
                email: 'customer@test.com',
                password: hashedPassword,
                role: 'customer',
                isVerified: true,
                status: 'active'
            });
            console.log('✓ Customer user created: customer@test.com / customer123');
        } else {
            console.log('✓ Customer user already exists: customer@test.com');
        }

        console.log('\n✅ Initial test users setup complete!');
        console.log('\nYou can now login with:');
        console.log('Admin: admin@gmail.com / admin123 (from .env)');
        console.log('Vendor: vendor@test.com / vendor123');
        console.log('Customer: customer@test.com / customer123');

        process.exit(0);
    } catch (error) {
        console.error('Error creating users:', error);
        process.exit(1);
    }
};

createInitialUsers();
