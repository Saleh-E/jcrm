"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import {
    Flame,
    TrendingUp,
    AlertTriangle,
    DollarSign,
    ArrowRight,
    Sparkles
} from "lucide-react";

interface DealData {
    name: string;
    organization: string | null;
    value: number;
    status: string;
    score: number;
    label: string;
    confidence: "high" | "medium" | "low" | "critical";
    risks: string[];
    days_since_modified: number;
}

interface AIDealsResponse {
    top_deals: DealData[];
    at_risk: DealData[];
    metrics: {
        total_active: number;
        avg_score: number;
        high_confidence: number;
    };
}

const confidenceColors = {
    high: "text-green-400 bg-green-500/20",
    medium: "text-blue-400 bg-blue-500/20",
    low: "text-yellow-400 bg-yellow-500/20",
    critical: "text-red-400 bg-red-500/20"
};

const flameIcons = {
    high: "🔥🔥🔥",
    medium: "🔥🔥",
    low: "🔥",
    critical: "❄️"
};

function formatCurrency(value: number): string {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value}`;
}

export function AIDealsWidget() {
    const { data, isLoading } = useQuery<AIDealsResponse>({
        queryKey: ["ai-deal-intelligence"],
        queryFn: async () => {
            const response = await frappe.call<{ message: AIDealsResponse }>({
                method: "jcrm.api.dashboard.get_ai_deal_intelligence",
            });
            return response.message;
        },
        refetchInterval: 30000, // Refresh every 30 seconds
    });

    if (isLoading) {
        return (
            <div className="glass p-6 rounded-xl animate-pulse h-full">
                <div className="h-6 w-48 bg-white/10 rounded mb-4"></div>
                <div className="space-y-3">
                    <div className="h-16 bg-white/5 rounded-lg"></div>
                    <div className="h-16 bg-white/5 rounded-lg"></div>
                </div>
            </div>
        );
    }

    const { top_deals = [], at_risk = [], metrics = { total_active: 0, avg_score: 0, high_confidence: 0 } } = data || {};

    return (
        <div className="glass p-6 rounded-xl h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    AI Deal Intelligence
                </h3>
                <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-1 rounded bg-white/10 font-mono">
                        {metrics.total_active} Active
                    </span>
                </div>
            </div>

            {/* Metrics Bar */}
            <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="text-center p-2 rounded-lg bg-white/5">
                    <p className="text-lg font-bold">{metrics.avg_score}</p>
                    <p className="text-[10px] text-white/40">Avg Score</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-green-500/10">
                    <p className="text-lg font-bold text-green-400">{metrics.high_confidence}</p>
                    <p className="text-[10px] text-white/40">Hot Deals</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-red-500/10">
                    <p className="text-lg font-bold text-red-400">{at_risk.length}</p>
                    <p className="text-[10px] text-white/40">At Risk</p>
                </div>
            </div>

            {/* Top Deals */}
            <div className="flex-1 space-y-2 overflow-y-auto">
                {top_deals.length === 0 ? (
                    <div className="text-center py-6 text-white/40">
                        <Flame className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No active deals</p>
                    </div>
                ) : (
                    top_deals.slice(0, 3).map((deal) => (
                        <div
                            key={deal.name}
                            className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm">{flameIcons[deal.confidence]}</span>
                                        <p className="font-medium truncate">
                                            {deal.organization || deal.name}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-white/40">{deal.status}</span>
                                        {deal.risks.length > 0 && (
                                            <span className="flex items-center gap-1 text-xs text-yellow-400">
                                                <AlertTriangle className="w-3 h-3" />
                                                {deal.risks[0]}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold">{formatCurrency(deal.value)}</p>
                                    <p className={`text-xs px-2 py-0.5 rounded ${confidenceColors[deal.confidence]}`}>
                                        {deal.score}/100
                                    </p>
                                </div>
                            </div>
                            <div className="mt-2 text-xs text-white/50 flex items-center justify-between">
                                <span>{deal.label}</span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-purple-400">
                                    View <ArrowRight className="w-3 h-3" />
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* At Risk Alert */}
            {at_risk.length > 0 && (
                <div className="mt-3 p-2 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="flex items-center gap-2 text-red-400 text-xs">
                        <AlertTriangle className="w-3 h-3" />
                        <span>{at_risk.length} deal(s) need attention</span>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AIDealsWidget;
