#!/usr/bin/env node

/**
 * Admin Password Reset Script
 * 
 * This script allows you to reset the admin password directly in the database.
 * Run this script from the backend directory:
 * 
 * Usage:
 *   node scripts/resetAdminPassword.js <new-password>
 * 
 * Example:
 *   node scripts/resetAdminPassword.js MyNewSecurePassword123
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

const resetAdminPassword = async () => {
    try {
        // Get new password from command line argument
        const newPassword = process.argv[2];

        if (!newPassword) {
            console.error('❌ Error: Please provide a new password as an argument');
            console.log('\nUsage: node scripts/resetAdminPassword.js <new-password>');
            console.log('Example: node scripts/resetAdminPassword.js MyNewSecurePassword123');
            process.exit(1);
        }

        if (newPassword.length < 6) {
            console.error('❌ Error: Password must be at least 6 characters long');
            process.exit(1);
        }

        // Connect to MongoDB
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✓ Connected to MongoDB');

        // Get admin email from .env
        const adminEmail = process.env.AdminID;

        if (!adminEmail) {
            console.error('❌ Error: AdminID not found in .env file');
            process.exit(1);
        }

        // Find admin user in database
        const adminUser = await User.findOne({ email: adminEmail, role: 'admin' });

        if (!adminUser) {
            console.error(`❌ Error: Admin user not found in database with email: ${adminEmail}`);
            console.log('\nMake sure the admin has logged in at least once to create the database entry.');
            process.exit(1);
        }

        // Hash the new password
        console.log('Hashing new password...');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Update admin password in database
        adminUser.password = hashedPassword;
        await adminUser.save();

        console.log('\n✅ Admin password reset successfully!');
        console.log(`\nAdmin Email: ${adminEmail}`);
        console.log('New Password: ' + newPassword);
        console.log('\n⚠️  IMPORTANT: Update the AdminPassword in your .env file to match the new password');
        console.log(`Add this to .env: AdminPassword=${newPassword}`);
        console.log('\nYou can now login with the new credentials.');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error resetting admin password:', error.message);
        process.exit(1);
    }
};

// Run the script
resetAdminPassword();
