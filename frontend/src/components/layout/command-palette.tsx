"use client";

import { useEffect, useState } from "react";
import { Command as CommandIcon, Search, User, Briefcase, Phone, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
    const [query, setQuery] = useState("");

    // Handle CMD+K
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                isOpen ? onClose() : null; // Logic handled in parent usually, but here checking state
            }
            if (e.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh] px-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -20 }}
                    className="relative w-full max-w-2xl glass border border-white/10 rounded-xl shadow-2xl overflow-hidden"
                >
                    {/* Input */}
                    <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
                        <Search className="w-5 h-5 text-white/40" />
                        <input
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search leads, deals, logs..."
                            className="flex-1 bg-transparent text-lg placeholder:text-white/20 focus:outline-none"
                        />
                        <button onClick={onClose} className="text-xs px-2 py-1 rounded bg-white/10 text-white/40">
                            ESC
                        </button>
                    </div>

                    {/* Results Area */}
                    <div className="max-h-[60vh] overflow-y-auto p-2">
                        {!query && (
                            <div className="px-4 py-8 text-center text-white/40">
                                <CommandIcon className="w-8 h-8 mx-auto mb-3 opacity-20" />
                                <p className="text-sm">Type to search across JCRM...</p>
                            </div>
                        )}

                        {query && (
                            <div className="space-y-4">
                                {/* Mock Results */}
                                <div>
                                    <h3 className="text-xs font-semibold text-white/40 px-2 mb-2 uppercase tracking-wider">Leads</h3>
                                    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer group">
                                        <div className="p-2 rounded bg-purple-500/20 text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition-colors">
                                            <User className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium">Ahmed Al-Saud</p>
                                            <p className="text-xs text-white/40">CEO at TechCorp</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
