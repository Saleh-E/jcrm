"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { TrendingUp, TrendingDown, Users, DollarSign, Briefcase, Phone, Loader2 } from "lucide-react";

interface KPIStat {
    label: string;
    value: string;
    change: string;
    trend: "up" | "down" | "neutral";
    icon: string;
    color: string;
    bg: string;
}

const iconMap: Record<string, any> = {
    Users,
    DollarSign,
    Briefcase,
    Phone
};

export function StatsGrid() {
    const { data: stats, isLoading } = useQuery({
        queryKey: ["kpi-stats"],
        queryFn: async () => {
            const response = await frappe.call<{ message: KPIStat[] }>({
                method: "jcrm.api.dashboard.get_kpi_stats"
            });
            return response.message || response as unknown as KPIStat[];
        },
        refetchInterval: 60000
    });

    if (isLoading) {
        return (
            <div className="grid grid-cols-4 gap-4 mb-6">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="glass p-5 rounded-xl h-32 animate-pulse flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-white/20" />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-4 gap-4 mb-6">
            {stats?.map((stat) => {
                const Icon = iconMap[stat.icon] || Users;
                return (
                    <div key={stat.label} className="glass p-5 rounded-xl hover:bg-white/5 transition-colors">
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-2.5 rounded-lg ${stat.bg}`}>
                                <Icon className={`w-5 h-5 ${stat.color}`} />
                            </div>
                            <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${stat.trend === "up" ? "bg-green-500/10 text-green-400" :
                                    stat.trend === "down" ? "bg-red-500/10 text-red-400" :
                                        "bg-white/10 text-white/60"
                                }`}>
                                {stat.trend === "up" ? <TrendingUp className="w-3 h-3" /> :
                                    stat.trend === "down" ? <TrendingDown className="w-3 h-3" /> : null}
                                {stat.change}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-2xl font-bold">{stat.value}</h3>
                            <p className="text-sm text-white/40">{stat.label}</p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
