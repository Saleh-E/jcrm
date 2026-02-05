"use client";

import { Bell, Search, Command } from "lucide-react";
import { useEffect, useState } from "react";

export function Header({ onSearchClick }: { onSearchClick: () => void }) {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <header
            className={`sticky top-0 z-10 flex items-center justify-between px-6 py-4 transition-all duration-300 ${scrolled ? "glass border-b border-white/10 shadow-lg" : "bg-transparent"
                }`}
        >
            <div>
                <h1 className="text-xl font-semibold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                    Command Center
                </h1>
                <p className="text-xs text-white/40">Welcome back, Saleh</p>
            </div>

            <div className="flex items-center gap-4">
                {/* Search Trigger */}
                <button
                    onClick={onSearchClick}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20 transition-all group"
                >
                    <Search className="w-4 h-4 text-white/40 group-hover:text-white transition-colors" />
                    <span className="text-sm text-white/40 group-hover:text-white transition-colors">
                        Search...
                    </span>
                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/20 text-[10px] text-white/40 font-mono ml-4">
                        <Command className="w-3 h-3" />
                        <span>K</span>
                    </div>
                </button>

                {/* Notifications */}
                <button className="relative p-2 rounded-lg hover:bg-white/10 transition-colors">
                    <Bell className="w-5 h-5 text-white/70" />
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 border-2 border-[#09090b]" />
                </button>
            </div>
        </header>
    );
}
