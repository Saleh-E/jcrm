"use client";

import { MessageCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";

interface WhatsAppData {
    today_count: number;
    intensity: number[];
    active: boolean;
}

export function WhatsappWidget() {
    const { data, isLoading } = useQuery({
        queryKey: ["connected-widgets"],
        queryFn: async () => {
            // We reuse the same query key so React Query dedupes the call
            const data = await frappe.call<{ whatsapp: WhatsAppData }>({
                method: "jcrm.api.dashboard.get_connected_widget_data",
            });
            return data?.whatsapp;
        },
        refetchInterval: 30000,
    });

    if (isLoading) {
        return (
            <div className="col-span-1 glass p-5 rounded-xl animate-pulse h-full">
                <div className="h-8 w-8 bg-white/10 rounded-full mb-4"></div>
                <div className="h-4 w-24 bg-white/10 rounded"></div>
            </div>
        );
    }

    const { today_count = 0, intensity = [], active = false } = data || {};
    // Ensure we have 7 bars even if empty
    const normalizedIntensity = intensity.length ? intensity : [0, 0, 0, 0, 0, 0, 0];
    const maxVal = Math.max(...normalizedIntensity, 1); // Avoid div by zero

    return (
        <div className="col-span-1 glass p-5 rounded-xl flex flex-col justify-between relative overflow-hidden group h-full">
            {!active && (
                <div className="absolute inset-0 bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                    <span className="text-xs font-mono text-white/50 border border-white/10 px-2 py-1 rounded-md">
                        Not Connected
                    </span>
                </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

            <div className="flex justify-between items-start relative z-0">
                <div className="p-2 rounded-lg bg-green-500/20 text-green-400">
                    <MessageCircle className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono text-green-400 bg-green-500/10 px-2 py-1 rounded">+{today_count} today</span>
            </div>

            <div className="relative z-0">
                <h3 className="text-2xl font-bold text-white">WhatsApp</h3>
                <p className="text-xs text-white/40">7-Day Intensity</p>
            </div>

            {/* Heatmap bars */}
            <div className="flex gap-1 items-end h-8 mt-4 relative z-0">
                {normalizedIntensity.map((val: number, i: number) => (
                    <div
                        key={i}
                        className="flex-1 bg-green-500/30 rounded-t-sm transition-all duration-500 group-hover:bg-green-500/50"
                        style={{ height: `${(val / maxVal) * 100}%`, minHeight: '4px' }}
                    />
                ))}
            </div>
        </div>
    );
}
