"use client";

import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    Cell,
} from "recharts";

const data = [
    { name: "Leads", value: 400, color: "#8b5cf6" }, // Purple
    { name: "Qualified", value: 300, color: "#6366f1" }, // Indigo
    { name: "Proposal", value: 200, color: "#3b82f6" }, // Blue
    { name: "Negotiation", value: 100, color: "#0ea5e9" }, // Sky
    { name: "Won", value: 80, color: "#10b981" }, // Green
];

export function SalesFunnel() {
    return (
        <div className="glass p-6 rounded-xl h-full flex flex-col">
            <h3 className="font-semibold mb-4">Sales Funnel</h3>
            <div className="flex-1 w-full min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        layout="vertical"
                        data={data}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                        <XAxis type="number" hide />
                        <YAxis
                            dataKey="name"
                            type="category"
                            tick={{ fill: "#ffffff60", fontSize: 12 }}
                            width={80}
                            axisLine={false}
                            tickLine={false}
                        />
                        <Tooltip
                            cursor={{ fill: "transparent" }}
                            contentStyle={{
                                backgroundColor: "#09090b",
                                border: "1px solid #ffffff10",
                                borderRadius: "8px",
                            }}
                        />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}>
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
