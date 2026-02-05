"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { CommandPalette } from "./command-palette";
import dynamic from "next/dynamic";

// Dynamically import page components
const DashboardPage = dynamic(() => import("@/app/page"), { ssr: false });
const LeadsPage = dynamic(() => import("@/app/leads/page"), { ssr: false });
const DealsPage = dynamic(() => import("@/app/deals/page"), { ssr: false });
const ContactsPage = dynamic(() => import("@/app/contacts/page"), { ssr: false });

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const [isPaletteOpen, setIsPaletteOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState<string>("");

    useEffect(() => {
        // Detect page from URL path
        const detectPage = () => {
            const path = window.location.pathname;
            if (path.includes("/leads")) {
                setCurrentPage("leads");
            } else if (path.includes("/deals")) {
                setCurrentPage("deals");
            } else if (path.includes("/contacts")) {
                setCurrentPage("contacts");
            } else {
                setCurrentPage("dashboard");
            }
        };

        detectPage();

        // Listen for popstate (back/forward navigation)
        window.addEventListener("popstate", detectPage);
        return () => window.removeEventListener("popstate", detectPage);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                setIsPaletteOpen((prev) => !prev);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    // Render the appropriate page based on URL
    const renderPage = () => {
        switch (currentPage) {
            case "leads":
                return <LeadsPage />;
            case "deals":
                return <DealsPage />;
            case "contacts":
                return <ContactsPage />;
            default:
                return children;
        }
    };

    return (
        <div className="flex min-h-screen bg-[#09090b] text-white font-sans selection:bg-indigo-500/30">
            <Sidebar />

            <div className="flex-1 flex flex-col min-w-0 bg-dotted-pattern relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />

                <Header onSearchClick={() => setIsPaletteOpen(true)} />

                <main className="flex-1 p-6 overflow-y-auto relative z-0">
                    {renderPage()}
                </main>
            </div>

            <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
        </div>
    );
}
