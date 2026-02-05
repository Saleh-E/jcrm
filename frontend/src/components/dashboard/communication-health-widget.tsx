"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import {
    MessageSquare,
    TrendingUp,
    TrendingDown,
    Phone,
    MessageCircle,
    AlertCircle,
    ArrowRight,
    Minus
} from "lucide-react";

interface CommunicationHealthResponse {
    score: number;
    label: string;
    trend: "up" | "down" | "neutral";
    metrics: {
        response_rate: number;
        avg_response_time: number;
        calls_this_week: number;
        messages_this_week: number;
    };
    at_risk_leads: Array<{
        name: string;
        lead_name: string;
        organization: string | null;
        days_since_contact: number;
    }>;
    at_risk_count: number;
}

function TrendIcon({ trend }: { trend: "up" | "down" | "neutral" }) {
    if (trend === "up") return <TrendingUp className="w-4 h-4 text-green-400" />;
    if (trend === "down") return <TrendingDown className="w-4 h-4 text-red-400" />;
    return <Minus className="w-4 h-4 text-white/40" />;
}

const labelColors: Record<string, string> = {
    "Excellent": "text-green-400",
    "Healthy": "text-green-400",
    "Needs Attention": "text-yellow-400",
    "Critical": "text-red-400",
    "Unknown": "text-white/40"
};

const gaugeColors: Record<string, string> = {
    "Excellent": "from-green-500 to-emerald-500",
    "Healthy": "from-green-500 to-teal-500",
    "Needs Attention": "from-yellow-500 to-orange-500",
    "Critical": "from-red-500 to-pink-500",
    "Unknown": "from-gray-500 to-gray-600"
};

export function CommunicationHealthWidget() {
    const { data, isLoading } = useQuery<CommunicationHealthResponse>({
        queryKey: ["communication-health"],
        queryFn: async () => {
            const response = await frappe.call<{ message: CommunicationHealthResponse }>({
                method: "jcrm.api.dashboard.get_communication_health",
            });
            return response.message;
        },
        refetchInterval: 60000, // Refresh every minute
    });

    if (isLoading) {
        return (
            <div className="glass p-6 rounded-xl animate-pulse h-full">
                <div className="h-6 w-48 bg-white/10 rounded mb-4"></div>
                <div className="h-24 bg-white/5 rounded-lg"></div>
            </div>
        );
    }

    const {
        score = 0,
        label = "Unknown",
        trend = "neutral",
        metrics = { response_rate: 0, avg_response_time: 0, calls_this_week: 0, messages_this_week: 0 },
        at_risk_leads = [],
        at_risk_count = 0
    } = data || {};

    return (
        <div className="glass p-6 rounded-xl h-full flex flex-col">
            <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-blue-400" />
                    Communication Health
                </h3>
                <div className="flex items-center gap-1">
                    <TrendIcon trend={trend} />
                </div>
            </div>

            {/* Health Gauge */}
            <div className="text-center mb-4">
                <div className="relative inline-flex items-center justify-center">
                    {/* Background ring */}
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                        <circle
                            cx="50" cy="50" r="40"
                            fill="none"
                            stroke="rgba(255,255,255,0.1)"
                            strokeWidth="10"
                        />
                        <circle
                            cx="50" cy="50" r="40"
                            fill="none"
                            className={`stroke-current ${labelColors[label]}`}
                            strokeWidth="10"
                            strokeDasharray={`${score * 2.51} 251`}
                            strokeLinecap="round"
                        />
                    </svg>
                    {/* Score in center */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">{score}%</span>
                    </div>
                </div>
                <p className={`text-sm font-medium mt-2 ${labelColors[label]}`}>
                    {label === "Excellent" && "💚 "}
                    {label === "Healthy" && "💚 "}
                    {label === "Needs Attention" && "⚠️ "}
                    {label === "Critical" && "🚨 "}
                    {label}
                </p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-2 mb-4">
                <div className="p-2 rounded-lg bg-white/5 flex items-center gap-2">
                    <Phone className="w-4 h-4 text-white/40" />
                    <div>
                        <p className="text-sm font-bold">{metrics.calls_this_week}</p>
                        <p className="text-[10px] text-white/40">Calls /wk</p>
                    </div>
                </div>
                <div className="p-2 rounded-lg bg-white/5 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-white/40" />
                    <div>
                        <p className="text-sm font-bold">{metrics.messages_this_week}</p>
                        <p className="text-[10px] text-white/40">Messages /wk</p>
                    </div>
                </div>
            </div>

            {/* Response Rate */}
            {metrics.response_rate > 0 && (
                <div className="mb-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-white/60">Response Rate</span>
                        <span className="font-medium">{metrics.response_rate}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                            className={`h-full rounded-full bg-gradient-to-r ${gaugeColors[label]}`}
                            style={{ width: `${metrics.response_rate}%` }}
                        />
                    </div>
                </div>
            )}

            {/* At Risk Alert */}
            {at_risk_count > 0 && (
                <div className="mt-auto p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                    <div className="flex items-center gap-2 text-yellow-400 text-sm">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{at_risk_count} lead(s) need follow-up</span>
                    </div>
                    {at_risk_leads.length > 0 && (
                        <div className="mt-2 text-xs text-white/50">
                            {at_risk_leads.slice(0, 2).map((lead) => (
                                <p key={lead.name} className="truncate">
                                    • {lead.lead_name || lead.name} ({lead.days_since_contact}d ago)
                                </p>
                            ))}
                            {at_risk_count > 2 && (
                                <p className="text-yellow-400 cursor-pointer hover:underline flex items-center gap-1 mt-1">
                                    +{at_risk_count - 2} more <ArrowRight className="w-3 h-3" />
                                </p>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default CommunicationHealthWidget;
