"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { formatMoney } from "@/lib/utils";

interface IncentiveData {
    earned: number;
    target: number;
    active: boolean;
}

export function IncentiveWidget() {
    const { data, isLoading } = useQuery({
        queryKey: ["connected-widgets"],
        queryFn: async () => {
            const data = await frappe.call<{ incentive: IncentiveData }>({
                method: "jcrm.api.dashboard.get_connected_widget_data",
            });
            return data?.incentive;
        },
        refetchInterval: 30000,
    });

    if (isLoading) {
        return <div className="col-span-1 glass p-5 rounded-xl animate-pulse h-full bg-white/5"></div>;
    }

    const { earned = 0, target = 5000, active = false } = data || {};
    const percent = Math.min((earned / target) * 100, 100);

    return (
        <div className="col-span-1 glass p-5 rounded-xl flex flex-col justify-between group h-full relative overflow-hidden">
            {!active && (
                <div className="absolute inset-0 bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                    <span className="text-xs font-mono text-white/50 border border-white/10 px-2 py-1 rounded-md">
                        Not Connected
                    </span>
                </div>
            )}

            <div className="flex justify-between items-start">
                <div className="p-2 rounded-lg bg-pink-500/20 text-pink-400">
                    <span className="font-bold text-lg">HR</span>
                </div>
                <span className="text-xs font-bold text-white/60 bg-white/5 px-2 py-1 rounded">
                    Target: {formatMoney(target).replace('.00', '')}
                </span>
            </div>

            <div>
                <div className="flex justify-between items-end mb-1">
                    <h3 className="text-lg font-semibold">Incentive</h3>
                    <span className="text-sm font-bold text-green-400">{formatMoney(earned)}</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all duration-1000"
                        style={{ width: `${percent}%` }}
                    />
                </div>
            </div>
        </div>
    );
}
