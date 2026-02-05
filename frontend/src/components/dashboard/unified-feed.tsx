"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import { motion } from "framer-motion";
import { MessageSquare, Phone, Ticket, DollarSign, ArrowRight, Loader2 } from "lucide-react";

// Types for our unified feed items
type FeedType = "chat" | "call" | "ticket" | "incentive" | "whatsapp";

interface FeedItem {
    id: string;
    type: FeedType;
    title: string;
    subtitle: string;
    time: string;
    timestamp: number;
    user?: string;
    amount?: number;
    status?: string;
}

export function UnifiedFeed() {
    const { data: feed, isLoading } = useQuery({
        queryKey: ["unified-feed"],
        queryFn: async () => {
            const response = await frappe.call<{ message: FeedItem[] }>({
                method: "jcrm.api.dashboard.get_unified_feed",
            });
            // The API returns the list directly or wrapped in message depending on call style
            // frappe.call helper usually extracts .message. Let's assume response IS the data or check
            // Actually my client.ts returns `data.message as T`. So response IS FeedItem[]
            return response.message || [];
        },
        refetchInterval: 30000,
    });

    return (
        <div className="glass p-0 rounded-xl overflow-hidden flex flex-col h-full relative">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                <h2 className="font-semibold text-lg flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Unified Pulse
                </h2>
                <span className="text-xs text-white/40 font-mono">LIVE</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin relative min-h-[200px]">
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-white/40" />
                    </div>
                )}

                {!isLoading && (!feed || feed.length === 0) && (
                    <div className="text-center text-white/40 py-10 flex flex-col items-center">
                        <MessageSquare className="w-8 h-8 opacity-20 mb-2" />
                        <p>No recent activity connected.</p>
                        <p className="text-xs mt-2 opacity-50">Check Raven, Helpdesk, or Telephony.</p>
                    </div>
                )}

                {feed?.map((item, index) => (
                    <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="group relative pl-4 pb-4 border-l border-white/10 last:border-0 last:pb-0"
                    >
                        {/* Timeline Dot */}
                        <div className={`absolute -left-[5px] top-0 w-2.5 h-2.5 rounded-full border-2 border-[#09090b] ${item.type === "chat" ? "bg-blue-500" :
                            item.type === "incentive" ? "bg-green-500" :
                                item.type === "call" ? "bg-red-500" :
                                    item.type === "ticket" ? "bg-orange-500" :
                                        "bg-purple-500"
                            }`} />

                        <div className="glass hover:bg-white/5 p-3 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-white/10">
                            <div className="flex items-start justify-between mb-1">
                                <div className="flex items-center gap-2">
                                    {item.type === "chat" && <MessageSquare className="w-3.5 h-3.5 text-blue-400" />}
                                    {item.type === "incentive" && <DollarSign className="w-3.5 h-3.5 text-green-400" />}
                                    {item.type === "call" && <Phone className="w-3.5 h-3.5 text-red-400" />}
                                    {item.type === "ticket" && <Ticket className="w-3.5 h-3.5 text-orange-400" />}
                                    {item.type === "whatsapp" && <MessageSquare className="w-3.5 h-3.5 text-purple-400" />}

                                    <span className="text-sm font-medium">{item.title}</span>
                                </div>
                                {/* Format timestamp from server to local time */}
                                <span className="text-[10px] text-white/40">
                                    {new Date(item.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>

                            <p className="text-xs text-white/60 line-clamp-2 mb-2">
                                {item.subtitle}
                            </p>

                            {item.amount && (
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs font-bold">
                                    +${item.amount}
                                </div>
                            )}

                            {item.status && (
                                <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${item.status === "Missed" ? "bg-red-500/20 text-red-400" : "bg-orange-500/20 text-orange-400"
                                    }`}>
                                    {item.status}
                                </div>
                            )}
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="p-3 border-t border-white/10 bg-white/5 text-center">
                <button className="text-xs text-white/40 hover:text-white transition-colors flex items-center justify-center gap-1 w-full">
                    View All History <ArrowRight className="w-3 h-3" />
                </button>
            </div>
        </div>
    );
}
