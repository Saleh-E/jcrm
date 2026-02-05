"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { Ticket } from "lucide-react";

interface HelpdeskData {
    critical_count: number;
    my_open_count: number;
    active: boolean;
}

export function HelpdeskWidget() {
    const { data, isLoading } = useQuery({
        queryKey: ["connected-widgets"],
        queryFn: async () => {
            const data = await frappe.call<{ helpdesk: HelpdeskData }>({
                method: "jcrm.api.dashboard.get_connected_widget_data",
            });
            return data?.helpdesk;
        },
        refetchInterval: 30000,
    });

    if (isLoading) {
        return <div className="col-span-1 glass p-5 rounded-xl animate-pulse h-full bg-white/5"></div>;
    }

    const { critical_count = 0, my_open_count = 0, active = false } = data || {};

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
                <div className="p-2 rounded-lg bg-orange-500/20 text-orange-400">
                    <span className="font-bold text-lg">HD</span>
                </div>
                {critical_count > 0 && (
                    <span className="text-xs font-bold text-red-400 bg-red-500/10 px-2 py-1 rounded animate-pulse">
                        {critical_count} Critical
                    </span>
                )}
            </div>
            <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                    Helpdesk
                </h3>
                <p className="text-xs text-white/40 mt-1">
                    <span className="text-white font-mono text-base">{my_open_count}</span> Open Tickets Assigned
                </p>
            </div>
        </div>
    );
}
