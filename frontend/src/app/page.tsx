"use client";

import { UnifiedFeed } from "@/components/dashboard/unified-feed";
import { SalesFunnel } from "@/components/dashboard/sales-funnel";
import { StatsGrid } from "@/components/dashboard/stats-grid";
import { TelephonyWidget } from "@/components/dashboard/telephony-widget";
import { WhatsappWidget } from "@/components/dashboard/whatsapp-widget";
import { HelpdeskWidget } from "@/components/dashboard/helpdesk-widget";
import { IncentiveWidget } from "@/components/dashboard/incentive-widget";
import { AIDealsWidget } from "@/components/dashboard/ai-deals-widget";
import { CommunicationHealthWidget } from "@/components/dashboard/communication-health-widget";

export default function DashboardPage() {
  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col">
      {/* Top Stats */}
      <StatsGrid />

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">

        {/* Left Column: Charts & Widgets (8 cols) */}
        <div className="col-span-8 flex flex-col gap-6 overflow-y-auto pr-2 scrollbar-hide">

          {/* Row 1: Funnel + Telephony */}
          <div className="grid grid-cols-2 gap-6 h-[350px]">
            <SalesFunnel />
            <TelephonyWidget />
          </div>

          {/* Row 2: AI Intelligence Widgets */}
          <div className="grid grid-cols-2 gap-6 h-[300px]">
            <AIDealsWidget />
            <CommunicationHealthWidget />
          </div>

          {/* Row 3: Connected Apps */}
          <div className="grid grid-cols-3 gap-6 h-[220px]">
            <WhatsappWidget />
            <HelpdeskWidget />
            <IncentiveWidget />
          </div>

        </div>

        {/* Right Column: Unified Feed (4 cols) */}
        <div className="col-span-4 h-full">
          <UnifiedFeed />
        </div>

      </div>
    </div>
  );
}
