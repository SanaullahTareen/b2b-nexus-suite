"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
    LayoutDashboard,
    Users,
    Package,
    ShoppingCart,
    Settings,
    LogOut,
    Building2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface SidebarProps {
    role: "admin" | "vendor";
}

export default function Sidebar({ role }: SidebarProps) {
    const pathname = usePathname();
    const { logout } = useAuth();

    const adminLinks = [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/users", label: "Users", icon: Users },
        { href: "/admin/products", label: "Products", icon: Package },
        { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
        { href: "/admin/settings", label: "Settings", icon: Settings },
    ];

    const vendorLinks = [
        { href: "/vendor", label: "Dashboard", icon: LayoutDashboard },
        { href: "/vendor/products", label: "My Products", icon: Package },
        { href: "/vendor/orders", label: "Orders", icon: ShoppingCart },
        { href: "/vendor/settings", label: "Settings", icon: Settings },
    ];

    const links = role === "admin" ? adminLinks : vendorLinks;

    return (
        <div className="flex flex-col h-screen w-64 bg-slate-900 text-white border-r border-slate-800 relative overflow-hidden">
            {/* Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 z-0"></div>
            <div className="absolute top-0 left-0 w-full h-32 bg-blue-500/10 blur-3xl rounded-full -translate-y-1/2 z-0"></div>

            <div className="p-6 border-b border-slate-800/50 relative z-10">
                <div className="flex items-center gap-3 font-bold text-xl tracking-tight">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                        <Building2 className="w-5 h-5" />
                    </div>
                    <span>Senel Express</span>
                </div>
                <div className="mt-4 px-3 py-1 bg-slate-800/50 rounded-full text-xs text-slate-400 uppercase tracking-wider font-semibold text-center border border-slate-700/50">
                    {role} Workspace
                </div>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto relative z-10">
                {links.map((link) => {
                    const Icon = link.icon;
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 text-sm font-medium group relative overflow-hidden",
                                isActive
                                    ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-900/20"
                                    : "text-slate-400 hover:bg-slate-800/50 hover:text-white"
                            )}
                        >
                            <Icon className={cn("w-5 h-5 transition-transform group-hover:scale-110", isActive ? "text-white" : "text-slate-500 group-hover:text-blue-600")} />
                            <span className="relative z-10">{link.label}</span>
                            {isActive && <div className="absolute inset-0 bg-white/10 mix-blend-overlay"></div>}
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-800/50 relative z-10">
                <button
                    onClick={logout}
                    className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-slate-400 hover:bg-red-950/30 hover:text-red-400 transition-colors text-sm font-medium group"
                >
                    <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    Sign Out
                </button>
            </div>
        </div>
    );
}
