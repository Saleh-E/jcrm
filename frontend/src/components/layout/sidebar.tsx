"use client";

import { motion } from "framer-motion";
import {
    LayoutDashboard,
    Users,
    Briefcase,
    Phone,
    MessageSquare,
    Calendar,
    BarChart3,
    Settings,
    Menu,
    X,
    Ticket,
    DollarSign
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";

const navigation = [
    { name: "Dashboard", href: "/jcrm", icon: LayoutDashboard },
    { name: "Leads", href: "/jcrm/leads", icon: Users },
    { name: "Deals", href: "/jcrm/deals", icon: Briefcase },
    { name: "Contacts", href: "/jcrm/contacts", icon: Users },
    { name: "Calls", href: "/jcrm/calls", icon: Phone },
    { name: "Messages", href: "/jcrm/messages", icon: MessageSquare },
    { name: "Tickets", href: "/jcrm/tickets", icon: Ticket },
    { name: "Incentives", href: "/jcrm/incentives", icon: DollarSign },
    { name: "Calendar", href: "/jcrm/calendar", icon: Calendar },
    { name: "Analytics", href: "/jcrm/analytics", icon: BarChart3 },
    { name: "Settings", href: "/jcrm/settings", icon: Settings },
];

export function Sidebar() {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);
    const [currentPath, setCurrentPath] = useState("");

    // Detect actual URL path on client side
    useEffect(() => {
        const updatePath = () => setCurrentPath(window.location.pathname);
        updatePath();
        window.addEventListener("popstate", updatePath);
        return () => window.removeEventListener("popstate", updatePath);
    }, []);

    // Helper to check if nav item is active
    const isNavActive = (href: string) => {
        const path = currentPath || pathname;
        if (href === "/jcrm") {
            return path === "/jcrm" || path === "/jcrm/";
        }
        return path.includes(href.replace("/jcrm", ""));
    };

    return (
        <motion.aside
            initial={{ width: 256 }}
            animate={{ width: collapsed ? 80 : 256 }}
            className="h-screen glass border-r border-white/10 flex flex-col relative z-20 transition-all duration-300"
        >
            {/* Logo & Toggle */}
            <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between px-4"} py-4 h-16`}>
                {!collapsed && (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg gradient-accent flex items-center justify-center">
                            <span className="text-white font-bold">J</span>
                        </div>
                        <span className="font-bold text-xl tracking-tight">JCRM</span>
                    </div>
                )}
                {collapsed && (
                    <div className="w-8 h-8 rounded-lg gradient-accent flex items-center justify-center">
                        <span className="text-white font-bold">J</span>
                    </div>
                )}

                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors absolute -right-3 top-5 glass border border-white/10 shadow-lg"
                >
                    {collapsed ? <Menu className="w-3 h-3" /> : <X className="w-3 h-3" />}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto scrollbar-hide">
                {navigation.map((item) => {
                    const isActive = isNavActive(item.href);
                    return (
                        <a
                            key={item.name}
                            href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group relative ${isActive
                                ? "bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white shadow-lg shadow-indigo-500/10 border-l-2 border-indigo-500"
                                : "text-white/60 hover:bg-white/5 hover:text-white"
                                }`}
                        >
                            <item.icon className={`w-5 h-5 ${isActive ? "text-indigo-400" : "group-hover:text-white transition-colors"}`} />

                            {!collapsed && (
                                <motion.span
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="text-sm font-medium"
                                >
                                    {item.name}
                                </motion.span>
                            )}

                            {/* Active indicator dot */}
                            {isActive && !collapsed && (
                                <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                            )}

                            {/* Tooltip for collapsed state */}
                            {collapsed && (
                                <div className="absolute left-full ml-4 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                                    {item.name}
                                </div>
                            )}
                        </a>
                    );
                })}
            </nav>

            {/* Storage/User Section */}
            <div className="p-4 mt-auto">
                {!collapsed ? (
                    <div className="glass p-4 rounded-xl border border-white/5">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-orange-500 flex items-center justify-center text-xs font-bold text-black">
                                SA
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-sm font-medium truncate">Saleh Admin</p>
                                <p className="text-xs text-white/40 truncate">saleh@example.com</p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-center">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-yellow-400 to-orange-500 flex items-center justify-center text-xs font-bold text-black cursor-pointer">
                            SA
                        </div>
                    </div>
                )}
            </div>
        </motion.aside>
    );
}
