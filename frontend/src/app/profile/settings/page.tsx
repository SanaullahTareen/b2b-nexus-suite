"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
    User, Shield, Bell, Globe, CreditCard, MapPin, Palette,
    Key, Building2, FileText, Users, Truck, DollarSign,
    Settings as SettingsIcon, Lock, Smartphone, Mail, Phone,
    Eye, EyeOff, Download, Trash2, Save, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export default function SettingsPage() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("profile");
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || "",
        email: user?.email || "",
        phone: "",
        company: "",
        jobTitle: "",
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
        twoFactorEnabled: false,
        emailNotifications: true,
        smsNotifications: false,
        pushNotifications: true,
        orderUpdates: true,
        promotions: false,
        theme: "system",
        language: "en",
        timezone: "UTC",
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSave = () => {
        console.log("Saving settings:", formData);
        // Add API call here
    };

    const tabs = [
        { id: "profile", label: "Profile", icon: User, roles: ["customer", "vendor", "admin"] },
        { id: "security", label: "Security", icon: Shield, roles: ["customer", "vendor", "admin"] },
        { id: "notifications", label: "Notifications", icon: Bell, roles: ["customer", "vendor", "admin"] },
        { id: "addresses", label: "Addresses", icon: MapPin, roles: ["customer", "vendor", "admin"] },
        { id: "payments", label: "Payment Methods", icon: CreditCard, roles: ["customer", "vendor"] },
        { id: "business", label: "Business Profile", icon: Building2, roles: ["vendor", "admin"] },
        { id: "team", label: "Team Management", icon: Users, roles: ["vendor", "admin"] },
        { id: "compliance", label: "Compliance", icon: FileText, roles: ["vendor", "admin"] },
        { id: "shipping", label: "Shipping", icon: Truck, roles: ["vendor"] },
        { id: "payouts", label: "Payouts", icon: DollarSign, roles: ["vendor"] },
        { id: "platform", label: "Platform Settings", icon: SettingsIcon, roles: ["admin"] },
        { id: "preferences", label: "Preferences", icon: Palette, roles: ["customer", "vendor", "admin"] },
        { id: "privacy", label: "Privacy & Data", icon: Lock, roles: ["customer", "vendor", "admin"] },
    ].filter(tab => tab.roles.includes(user?.role || "customer"));

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Settings</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Manage your account settings and preferences
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Sidebar */}
                    <div className="lg:col-span-1">
                        <Card className="p-4">
                            <nav className="space-y-1">
                                {tabs.map((tab) => {
                                    const Icon = tab.icon;
                                    return (
                                        <button
                                            key={tab.id}
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id
                                                ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                                                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                }`}
                                        >
                                            <Icon className="w-5 h-5" />
                                            <span className="flex-1 text-left">{tab.label}</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </button>
                                    );
                                })}
                            </nav>
                        </Card>
                    </div>

                    {/* Content */}
                    <div className="lg:col-span-3">
                        <Card className="p-6">
                            {/* Profile Tab */}
                            {activeTab === "profile" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Profile Information</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Update your account profile information</p>
                                    </div>

                                    <div className="flex items-center gap-6">
                                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-3xl font-bold">
                                            {user?.name?.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <Button variant="outline" size="sm">Change Avatar</Button>
                                            <p className="text-xs text-slate-500 mt-2">JPG, PNG or GIF. Max 2MB</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input
                                            label="Full Name"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleInputChange}
                                            leftIcon={<User className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="Email Address"
                                            name="email"
                                            type="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            leftIcon={<Mail className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="Phone Number"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            leftIcon={<Phone className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="Company"
                                            name="company"
                                            value={formData.company}
                                            onChange={handleInputChange}
                                            leftIcon={<Building2 className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="Job Title"
                                            name="jobTitle"
                                            value={formData.jobTitle}
                                            onChange={handleInputChange}
                                        />
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                Role
                                            </label>
                                            <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-900 dark:text-white capitalize">
                                                {user?.role}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Save Changes
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Security Tab */}
                            {activeTab === "security" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Security Settings</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Manage your password and security preferences</p>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Change Password</h3>
                                        <Input
                                            label="Current Password"
                                            name="currentPassword"
                                            type={showPassword ? "text" : "password"}
                                            value={formData.currentPassword}
                                            onChange={handleInputChange}
                                            leftIcon={<Lock className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="New Password"
                                            name="newPassword"
                                            type={showPassword ? "text" : "password"}
                                            value={formData.newPassword}
                                            onChange={handleInputChange}
                                            leftIcon={<Key className="w-4 h-4" />}
                                        />
                                        <Input
                                            label="Confirm New Password"
                                            name="confirmPassword"
                                            type={showPassword ? "text" : "password"}
                                            value={formData.confirmPassword}
                                            onChange={handleInputChange}
                                            leftIcon={<Key className="w-4 h-4" />}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-2"
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            {showPassword ? "Hide" : "Show"} passwords
                                        </button>
                                    </div>

                                    <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Two-Factor Authentication</h3>
                                        <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <Smartphone className="w-5 h-5 text-blue-600" />
                                                <div>
                                                    <p className="font-medium text-slate-900 dark:text-white">2FA Status</p>
                                                    <p className="text-sm text-slate-500">
                                                        {formData.twoFactorEnabled ? "Enabled" : "Disabled"}
                                                    </p>
                                                </div>
                                            </div>
                                            <Button variant="outline" size="sm">
                                                {formData.twoFactorEnabled ? "Disable" : "Enable"} 2FA
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Active Sessions</h3>
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                                <div>
                                                    <p className="font-medium text-slate-900 dark:text-white">Current Session</p>
                                                    <p className="text-sm text-slate-500">Windows • Chrome • Your Location</p>
                                                </div>
                                                <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 rounded-full">
                                                    Active
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Update Security
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Notifications Tab */}
                            {activeTab === "notifications" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Notification Preferences</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Manage how you receive notifications</p>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Channels</h3>
                                            <div className="space-y-3">
                                                {[
                                                    { name: "emailNotifications", label: "Email Notifications", icon: Mail },
                                                    { name: "smsNotifications", label: "SMS Notifications", icon: Smartphone },
                                                    { name: "pushNotifications", label: "Push Notifications", icon: Bell }
                                                ].map(({ name, label, icon: Icon }) => (
                                                    <label key={name} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                                        <div className="flex items-center gap-3">
                                                            <Icon className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                                                            <span className="font-medium text-slate-900 dark:text-white">{label}</span>
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            name={name}
                                                            checked={formData[name as keyof typeof formData] as boolean}
                                                            onChange={handleInputChange}
                                                            className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
                                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Notification Types</h3>
                                            <div className="space-y-3">
                                                {[
                                                    { name: "orderUpdates", label: "Order Updates", description: "Get notified about your order status" },
                                                    { name: "promotions", label: "Promotions & Offers", description: "Receive promotional emails and special offers" }
                                                ].map(({ name, label, description }) => (
                                                    <label key={name} className="flex items-start justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                                        <div>
                                                            <p className="font-medium text-slate-900 dark:text-white">{label}</p>
                                                            <p className="text-sm text-slate-500 mt-1">{description}</p>
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            name={name}
                                                            checked={formData[name as keyof typeof formData] as boolean}
                                                            onChange={handleInputChange}
                                                            className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-1"
                                                        />
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Save Preferences
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Preferences Tab */}
                            {activeTab === "preferences" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Appearance & Preferences</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Customize your experience</p>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                Theme
                                            </label>
                                            <select
                                                name="theme"
                                                value={formData.theme}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                            >
                                                <option value="light">Light</option>
                                                <option value="dark">Dark</option>
                                                <option value="system">System</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                Language
                                            </label>
                                            <select
                                                name="language"
                                                value={formData.language}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                            >
                                                <option value="en">English</option>
                                                <option value="es">Spanish</option>
                                                <option value="fr">French</option>
                                                <option value="de">German</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                                Timezone
                                            </label>
                                            <select
                                                name="timezone"
                                                value={formData.timezone}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                            >
                                                <option value="UTC">UTC</option>
                                                <option value="America/New_York">Eastern Time</option>
                                                <option value="America/Chicago">Central Time</option>
                                                <option value="America/Denver">Mountain Time</option>
                                                <option value="America/Los_Angeles">Pacific Time</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Save Preferences
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Privacy & Data Tab */}
                            {activeTab === "privacy" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Privacy & Data</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Manage your data and privacy settings</p>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                                            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Export Your Data</h3>
                                            <p className="text-sm text-slate-500 mb-4">
                                                Download a copy of all your data in JSON format
                                            </p>
                                            <Button variant="outline" size="sm">
                                                <Download className="w-4 h-4 mr-2" />
                                                Export Data
                                            </Button>
                                        </div>

                                        <div className="p-4 border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/20 rounded-lg">
                                            <h3 className="font-semibold text-red-900 dark:text-red-400 mb-2">Delete Account</h3>
                                            <p className="text-sm text-red-700 dark:text-red-300 mb-4">
                                                Permanently delete your account and all associated data
                                            </p>
                                            <Button variant="outline" size="sm" className="border-red-300 text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950">
                                                <Trash2 className="w-4 h-4 mr-2" />
                                                Delete Account
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Business Profile (Vendor/Admin) */}
                            {activeTab === "business" && (user?.role === "vendor" || user?.role === "admin") && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Business Profile</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Manage your business information</p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input label="Legal Business Name" />
                                        <Input label="Registration Number" />
                                        <Input label="Tax ID / VAT Number" />
                                        <Input label="Business Email" type="email" />
                                        <Input label="Business Phone" />
                                        <Input label="Website" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                            Business Description
                                        </label>
                                        <textarea
                                            rows={4}
                                            className="w-full px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                                            placeholder="Describe your business..."
                                        />
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Update Business Profile
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {/* Addresses Tab */}
                            {activeTab === "addresses" && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Addresses</h2>
                                            <p className="text-slate-500 dark:text-slate-400">Manage your shipping and billing addresses</p>
                                        </div>
                                        <Button variant="premium" size="sm">Add Address</Button>
                                    </div>

                                    <div className="text-center py-12">
                                        <MapPin className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                        <p className="text-slate-500 dark:text-slate-400">No addresses saved yet</p>
                                    </div>
                                </div>
                            )}

                            {/* Payment Methods (Customer/Vendor) */}
                            {activeTab === "payments" && (user?.role === "customer" || user?.role === "vendor") && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Payment Methods</h2>
                                            <p className="text-slate-500 dark:text-slate-400">Manage your payment methods</p>
                                        </div>
                                        <Button variant="premium" size="sm">Add Payment Method</Button>
                                    </div>

                                    <div className="text-center py-12">
                                        <CreditCard className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                        <p className="text-slate-500 dark:text-slate-400">No payment methods added yet</p>
                                    </div>
                                </div>
                            )}

                            {/* Team Management (Vendor/Admin) */}
                            {activeTab === "team" && (user?.role === "vendor" || user?.role === "admin") && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Team Management</h2>
                                            <p className="text-slate-500 dark:text-slate-400">Manage team members and permissions</p>
                                        </div>
                                        <Button variant="premium" size="sm">Invite Member</Button>
                                    </div>

                                    <div className="text-center py-12">
                                        <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                                        <p className="text-slate-500 dark:text-slate-400">No team members yet</p>
                                    </div>
                                </div>
                            )}

                            {/* Platform Settings (Admin Only) */}
                            {activeTab === "platform" && user?.role === "admin" && (
                                <div className="space-y-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Platform Settings</h2>
                                        <p className="text-slate-500 dark:text-slate-400">Configure platform-wide settings</p>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                                            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Commission Rate</h3>
                                            <Input type="number" placeholder="5.0" suffix="%" />
                                        </div>

                                        <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg">
                                            <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Minimum Order Value</h3>
                                            <Input type="number" placeholder="50.00" prefix="$" />
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-3 pt-4">
                                        <Button variant="outline">Cancel</Button>
                                        <Button variant="premium" onClick={handleSave}>
                                            <Save className="w-4 h-4 mr-2" />
                                            Update Platform Settings
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
