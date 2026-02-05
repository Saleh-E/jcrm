"use client";

import { useQuery } from "@tanstack/react-query";
import { frappe } from "@/lib/api/client";
import {
    Phone,
    Users,
    Clock,
    CheckCircle,
    XCircle,
    PhoneIncoming,
    PhoneOutgoing,
    TrendingUp,
    Trophy,
    Activity,
    X
} from "lucide-react";
import { useEffect, useState } from "react";

interface LiveMonitorData {
    kpis: {
        live_calls: number;
        queue_depth: number;
        total_today: number;
        answered: number;
        missed: number;
        answer_rate: number;
        avg_handle_time: number;
        service_level: number;
    };
    agents: Array<{
        user: string;
        name: string;
        status: "on_call" | "available" | "wrap_up" | "away";
        phone: string | null;
        duration: number;
    }>;
    active_calls: Array<{
        id: string;
        from: string;
        to: string;
        type: "Incoming" | "Outgoing";
        status: string;
        agent: string;
        duration: number;
    }>;
    leaderboard: Array<{
        rank: number;
        user: string;
        name: string;
        calls_today: number;
        avg_duration: number;
    }>;
    recent_calls: Array<{
        id: string;
        from: string;
        to: string;
        type: string;
        status: string;
        duration: number;
        end_time: string | null;
        agent: string | null;
    }>;
}

function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatTimeAgo(dateStr: string | null): string {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMins = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    return `${Math.floor(diffMins / 60)}h ago`;
}

const statusColors = {
    on_call: { bg: "bg-green-500/20", dot: "bg-green-500", text: "text-green-400" },
    available: { bg: "bg-blue-500/20", dot: "bg-blue-500", text: "text-blue-400" },
    wrap_up: { bg: "bg-yellow-500/20", dot: "bg-yellow-500", text: "text-yellow-400" },
    away: { bg: "bg-red-500/20", dot: "bg-red-500", text: "text-red-400" },
};

const statusLabels = {
    on_call: "On Call",
    available: "Available",
    wrap_up: "Wrap-up",
    away: "Away",
};

interface LiveMonitorProps {
    onClose: () => void;
}

export function LiveMonitor({ onClose }: LiveMonitorProps) {
    const [now, setNow] = useState(Date.now());

    // Update timer every second for live duration display
    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    const { data, isLoading } = useQuery<LiveMonitorData>({
        queryKey: ["live-monitor"],
        queryFn: async () => {
            const response = await frappe.call<{ message: LiveMonitorData }>({
                method: "jcrm.api.dashboard.get_live_monitor_data",
            });
            return response.message;
        },
        refetchInterval: 3000, // 3-second polling for real-time feel
    });

    const kpis = data?.kpis || {
        live_calls: 0,
        queue_depth: 0,
        total_today: 0,
        answered: 0,
        missed: 0,
        answer_rate: 0,
        avg_handle_time: 0,
        service_level: 0,
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0f0f11] border border-white/10 rounded-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                        <h2 className="text-xl font-bold">📞 Telephony Live Monitor</h2>
                        <span className="text-xs text-white/40 font-mono">LIVE</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    {/* KPI Bar */}
                    <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                        <KPICard
                            icon={<Activity className="w-4 h-4" />}
                            label="Live"
                            value={kpis.live_calls}
                            color="red"
                            pulse={kpis.live_calls > 0}
                        />
                        <KPICard
                            icon={<Clock className="w-4 h-4" />}
                            label="Queue"
                            value={kpis.queue_depth}
                            color="yellow"
                        />
                        <KPICard
                            icon={<Phone className="w-4 h-4" />}
                            label="Today"
                            value={kpis.total_today}
                            color="blue"
                        />
                        <KPICard
                            icon={<CheckCircle className="w-4 h-4" />}
                            label="Answered"
                            value={kpis.answered}
                            color="green"
                        />
                        <KPICard
                            icon={<XCircle className="w-4 h-4" />}
                            label="Missed"
                            value={kpis.missed}
                            color="red"
                        />
                        <KPICard
                            icon={<TrendingUp className="w-4 h-4" />}
                            label="Answer %"
                            value={`${kpis.answer_rate}%`}
                            color="purple"
                        />
                        <KPICard
                            icon={<Clock className="w-4 h-4" />}
                            label="Avg Time"
                            value={formatDuration(kpis.avg_handle_time)}
                            color="orange"
                        />
                        <KPICard
                            icon={<CheckCircle className="w-4 h-4" />}
                            label="SLA %"
                            value={`${kpis.service_level}%`}
                            color="cyan"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Active Calls */}
                        <div className="lg:col-span-2 glass rounded-xl overflow-hidden">
                            <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
                                <Activity className="w-4 h-4 text-red-400" />
                                <h3 className="font-semibold">Active Calls</h3>
                                {(data?.active_calls?.length || 0) > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-mono">
                                        {data?.active_calls.length}
                                    </span>
                                )}
                            </div>
                            <div className="p-3 space-y-2 max-h-48 overflow-y-auto">
                                {!data?.active_calls?.length ? (
                                    <div className="text-center py-6 text-white/40">
                                        <Phone className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p>No active calls</p>
                                    </div>
                                ) : (
                                    data.active_calls.map((call) => (
                                        <div
                                            key={call.id}
                                            className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                {call.type === "Incoming" ? (
                                                    <PhoneIncoming className="w-4 h-4 text-green-400" />
                                                ) : (
                                                    <PhoneOutgoing className="w-4 h-4 text-blue-400" />
                                                )}
                                                <div>
                                                    <p className="font-mono text-sm">{call.from}</p>
                                                    <p className="text-xs text-white/40">→ {call.agent}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-mono text-green-400 tabular-nums">
                                                    ⏱️ {formatDuration(call.duration)}
                                                </p>
                                                <p className="text-xs text-white/40">{call.status}</p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Leaderboard */}
                        <div className="glass rounded-xl overflow-hidden">
                            <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
                                <Trophy className="w-4 h-4 text-yellow-400" />
                                <h3 className="font-semibold">Today&apos;s Leaderboard</h3>
                            </div>
                            <div className="p-3 space-y-2">
                                {!data?.leaderboard?.length ? (
                                    <div className="text-center py-6 text-white/40">
                                        <Trophy className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                        <p>No calls today</p>
                                    </div>
                                ) : (
                                    data.leaderboard.map((entry) => (
                                        <div
                                            key={entry.user}
                                            className="flex items-center gap-3 p-2 rounded-lg bg-white/5"
                                        >
                                            <span className="text-lg">
                                                {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : `#${entry.rank}`}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium truncate">{entry.name}</p>
                                                <p className="text-xs text-white/40">
                                                    {entry.calls_today} calls · avg {formatDuration(entry.avg_duration)}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Agent Status Grid */}
                    <div className="glass rounded-xl overflow-hidden">
                        <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
                            <Users className="w-4 h-4 text-blue-400" />
                            <h3 className="font-semibold">Agent Status</h3>
                        </div>
                        <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {!data?.agents?.length ? (
                                <div className="col-span-full text-center py-6 text-white/40">
                                    <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p>No agents configured</p>
                                    <p className="text-xs mt-1">Users need the &quot;TP Agent&quot; role</p>
                                </div>
                            ) : (
                                data.agents.map((agent) => {
                                    const colors = statusColors[agent.status];
                                    return (
                                        <div
                                            key={agent.user}
                                            className={`p-3 rounded-xl ${colors.bg} border border-white/5 text-center`}
                                        >
                                            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-2 text-lg font-bold">
                                                {agent.name.charAt(0)}
                                            </div>
                                            <p className="font-medium text-sm truncate">{agent.name}</p>
                                            <div className="flex items-center justify-center gap-1 mt-1">
                                                <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
                                                <span className={`text-xs ${colors.text}`}>
                                                    {statusLabels[agent.status]}
                                                </span>
                                            </div>
                                            {agent.status === "on_call" && (
                                                <p className="text-xs font-mono mt-1 text-green-400">
                                                    ⏱️ {formatDuration(agent.duration)}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    {/* Recent Calls */}
                    <div className="glass rounded-xl overflow-hidden">
                        <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-white/60" />
                            <h3 className="font-semibold">Recent Calls</h3>
                        </div>
                        <div className="divide-y divide-white/5">
                            {!data?.recent_calls?.length ? (
                                <div className="text-center py-6 text-white/40">
                                    <Phone className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                    <p>No calls today</p>
                                </div>
                            ) : (
                                data.recent_calls.map((call) => (
                                    <div
                                        key={call.id}
                                        className="flex items-center justify-between p-3 hover:bg-white/5 transition-colors"
                                    >
                                        <div className="flex items-center gap-3">
                                            {call.status === "Completed" ? (
                                                <CheckCircle className="w-4 h-4 text-green-400" />
                                            ) : (
                                                <XCircle className="w-4 h-4 text-red-400" />
                                            )}
                                            <div>
                                                <p className="font-mono text-sm">{call.from}</p>
                                                <p className="text-xs text-white/40">
                                                    {call.type} · {call.agent || "Unassigned"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono text-sm">{formatDuration(call.duration)}</p>
                                            <p className="text-xs text-white/40">{formatTimeAgo(call.end_time)}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

interface KPICardProps {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    color: "red" | "yellow" | "blue" | "green" | "purple" | "orange" | "cyan";
    pulse?: boolean;
}

const colorClasses = {
    red: "bg-red-500/20 text-red-400",
    yellow: "bg-yellow-500/20 text-yellow-400",
    blue: "bg-blue-500/20 text-blue-400",
    green: "bg-green-500/20 text-green-400",
    purple: "bg-purple-500/20 text-purple-400",
    orange: "bg-orange-500/20 text-orange-400",
    cyan: "bg-cyan-500/20 text-cyan-400",
};

function KPICard({ icon, label, value, color, pulse }: KPICardProps) {
    return (
        <div className={`p-3 rounded-xl ${colorClasses[color]} text-center relative`}>
            {pulse && (
                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            )}
            <div className="flex items-center justify-center mb-1">{icon}</div>
            <p className="text-2xl font-bold tabular-nums">{value}</p>
            <p className="text-xs opacity-70">{label}</p>
        </div>
    );
}

export default LiveMonitor;
