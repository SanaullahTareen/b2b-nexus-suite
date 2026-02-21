"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MoreHorizontal, CheckCircle, XCircle, Shield, Edit, Trash2, Eye, Key, Ban, BarChart3, Star, FileText, Users } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";

interface User {
    _id: string;
    name: string;
    email: string;
    role: string;
    status?: string;
    verificationStatus?: string;
    createdAt: string;
}

export default function UsersPage() {
    const { token } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [roleFilter, setRoleFilter] = useState<'all' | 'vendor' | 'customer'>('all');
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (token) {
            fetchUsers();
        }
    }, [token]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await fetch("http://localhost:5000/api/users", {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error("Failed to fetch users:", error);
            setUsers([]);
        } finally {
            setLoading(false);
        }
    };

    const toggleMenu = (userId: string) => {
        setOpenMenuId(openMenuId === userId ? null : userId);
    };

    const filteredUsers = users
        .filter((user) => user.role !== 'admin') // Exclude admin users
        .filter((user) => {
            // Role filter
            if (roleFilter === 'vendor') return user.role === 'vendor';
            if (roleFilter === 'customer') return user.role === 'customer';
            return true; // 'all' shows both vendors and customers
        })
        .filter((user) =>
            // Search filter
            user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email?.toLowerCase().includes(searchTerm.toLowerCase())
        );

    const vendorCount = users.filter(u => u.role === 'vendor').length;
    const customerCount = users.filter(u => u.role === 'customer').length;

    const getStatus = (user: User) => {
        if (user.role === 'vendor') {
            return user.verificationStatus || 'pending';
        }
        return user.status || 'active';
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 dark:text-slate-400">Loading users...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
                    <p className="text-slate-500 dark:text-slate-400">Manage customers and vendors</p>
                </div>
                <Button className="bg-slate-900 text-white hover:bg-slate-800">
                    Add User
                </Button>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-4">
                    {/* Search Bar */}
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Search users..."
                                className="pl-9"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" size="sm">Export</Button>
                    </div>

                    {/* Role Filter Buttons */}
                    <div className="flex gap-2">
                        <Button
                            variant={roleFilter === 'all' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setRoleFilter('all')}
                            className={roleFilter === 'all' ? 'bg-slate-900 text-white' : ''}
                        >
                            All Users ({vendorCount + customerCount})
                        </Button>
                        <Button
                            variant={roleFilter === 'vendor' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setRoleFilter('vendor')}
                            className={roleFilter === 'vendor' ? 'bg-purple-600 hover:bg-purple-700 text-white' : ''}
                        >
                            <Shield className="w-3 h-3 mr-1" />
                            Vendors ({vendorCount})
                        </Button>
                        <Button
                            variant={roleFilter === 'customer' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setRoleFilter('customer')}
                            className={roleFilter === 'customer' ? 'bg-blue-600 hover:bg-blue-700 text-white' : ''}
                        >
                            <Users className="w-3 h-3 mr-1" />
                            Customers ({customerCount})
                        </Button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-900/50">
                            <tr>
                                <th className="px-6 py-3">User</th>
                                <th className="px-6 py-3">Role</th>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3">Joined</th>
                                <th className="px-6 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center">
                                        <div className="text-slate-400 dark:text-slate-500">
                                            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                            <p>No users found</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => {
                                    const status = getStatus(user);
                                    return (
                                        <tr key={user._id} className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                                                        {user.name?.charAt(0).toUpperCase() || '?'}
                                                    </div>
                                                    <div>
                                                        <div className="font-medium text-slate-900 dark:text-white">{user.name}</div>
                                                        <div className="text-xs text-slate-500">{user.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === 'vendor'
                                                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400'
                                                    : user.role === 'admin'
                                                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                                        : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                                                    }`}>
                                                    {user.role === 'vendor' && <Shield className="w-3 h-3" />}
                                                    <span className="capitalize">{user.role}</span>
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${status === 'active' || status === 'approved'
                                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                                    : status === 'pending'
                                                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                                                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                                    }`}>
                                                    {(status === 'active' || status === 'approved') ? <CheckCircle className="w-3 h-3" /> : status === 'blocked' ? <XCircle className="w-3 h-3" /> : null}
                                                    <span className="capitalize">{status}</span>
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {formatDate(user.createdAt)}
                                            </td>
                                            <td className="px-6 py-4 text-right relative">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => toggleMenu(user._id)}
                                                >
                                                    <MoreHorizontal className="w-4 h-4" />
                                                </Button>

                                                {openMenuId === user._id && (
                                                    <div
                                                        ref={menuRef}
                                                        className="absolute right-0 top-full mt-1 w-56 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-50"
                                                    >
                                                        {user.role === 'vendor' ? (
                                                            <>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <BarChart3 className="w-4 h-4" />
                                                                    View Report
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <FileText className="w-4 h-4" />
                                                                    View Stats
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <Star className="w-4 h-4" />
                                                                    View Ratings
                                                                </button>
                                                                <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>
                                                                {status === 'pending' && (
                                                                    <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-green-600 dark:text-green-400">
                                                                        <CheckCircle className="w-4 h-4" />
                                                                        Approve Vendor
                                                                    </button>
                                                                )}
                                                                {status === 'approved' && (
                                                                    <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-red-600 dark:text-red-400">
                                                                        <XCircle className="w-4 h-4" />
                                                                        Disapprove Vendor
                                                                    </button>
                                                                )}
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <Edit className="w-4 h-4" />
                                                                    Edit Details
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-orange-600 dark:text-orange-400">
                                                                    <Ban className="w-4 h-4" />
                                                                    Suspend Vendor
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <Eye className="w-4 h-4" />
                                                                    View Details
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <Edit className="w-4 h-4" />
                                                                    Edit User
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                                                    <Key className="w-4 h-4" />
                                                                    Reset Password
                                                                </button>
                                                                <div className="border-t border-slate-200 dark:border-slate-700 my-1"></div>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-orange-600 dark:text-orange-400">
                                                                    <Ban className="w-4 h-4" />
                                                                    Suspend User
                                                                </button>
                                                                <button className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-red-600 dark:text-red-400">
                                                                    <Trash2 className="w-4 h-4" />
                                                                    Delete User
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
