"use client";

import { Phone, Users, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { useState } from "react";
import { LiveMonitor } from "@/components/telephony/live-monitor";

interface TelephonyData {
    answer_rate: number;
    live_agents: number;
    active: boolean;
}

export function TelephonyWidget() {
    const [showMonitor, setShowMonitor] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ["connected-widgets"],
        queryFn: async () => {
            const data = await frappe.call<{ telephony: TelephonyData }>({
                method: "jcrm.api.dashboard.get_connected_widget_data",
            });
            return data?.telephony;
        },
        refetchInterval: 10000,
    });

    if (isLoading) {
        return (
            <div className="glass p-6 rounded-xl flex flex-col animate-pulse h-full">
                <div className="h-6 w-32 bg-white/10 rounded mb-4"></div>
                <div className="flex-1 grid grid-cols-2 gap-4">
                    <div className="bg-white/5 rounded-lg h-full"></div>
                    <div className="bg-white/5 rounded-lg h-full"></div>
                </div>
            </div>
        );
    }

    const { answer_rate = 0, live_agents = 0, active = false } = data || {};

    return (
        <>
            <div
                className="glass p-6 rounded-xl flex flex-col h-full relative overflow-hidden cursor-pointer group"
                onClick={() => active && setShowMonitor(true)}
            >
                {!active && (
                    <div className="absolute inset-0 bg-black/60 z-10 flex items-center justify-center backdrop-blur-[1px]">
                        <span className="text-xs font-mono text-white/50 border border-white/10 px-2 py-1 rounded-md">
                            App Not Installed
                        </span>
                    </div>
                )}

                {/* Hover expand indicator */}
                {active && (
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        <div className="flex items-center gap-1 text-xs text-white/50 bg-white/10 px-2 py-1 rounded">
                            <ExternalLink className="w-3 h-3" />
                            <span>Open Monitor</span>
                        </div>
                    </div>
                )}

                <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-white/60" />
                    Telephony Command
                </h3>

                <div className="flex-1 grid grid-cols-2 gap-4">
                    <div className="bg-white/5 rounded-lg p-4 flex flex-col justify-center items-center text-center group-hover:bg-white/10 transition-colors">
                        <div className={`w-16 h-16 rounded-full border-4 flex items-center justify-center text-2xl font-bold mb-2 ${answer_rate >= 80 ? "border-green-500/20 text-green-400" :
                            answer_rate >= 50 ? "border-yellow-500/20 text-yellow-400" :
                                "border-red-500/20 text-red-400"
                            }`}>
                            {answer_rate}%
                        </div>
                        <p className="text-sm font-medium">Answer Rate</p>
                        <p className="text-xs text-white/40">Today&apos;s Performance</p>

                    </div>

                    <div className="bg-white/5 rounded-lg p-4 flex flex-col justify-center items-center text-center group-hover:bg-white/10 transition-colors">
                        <div className="w-16 h-16 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center mb-2 relative">
                            {live_agents > 0 && (
                                <span className="absolute top-0 right-0 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                                </span>
                            )}
                            <Users className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-medium text-white">Live Monitor</p>
                        <p className={`text-xs flex items-center gap-1 ${live_agents > 0 ? 'text-green-400' : 'text-white/40'}`}>
                            {live_agents > 0 ? (
                                <><span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> {live_agents} Active Calls</>
                            ) : (
                                "No Active Calls"
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Live Monitor Modal */}
            {showMonitor && <LiveMonitor onClose={() => setShowMonitor(false)} />}
        </>
    );
}
