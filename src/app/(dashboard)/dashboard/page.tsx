"use client"

import DashboardLayout from "@/components/layout/dashboard-layout"
import { StatsCards } from "@/components/dashboard/stats-cards"
import { DailyMetricsChart } from "@/components/dashboard/daily-metrics-chart"

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Stats Cards */}
        <StatsCards />

        {/* Daily Metrics Chart */}
        <DailyMetricsChart />
      </div>
    </DashboardLayout>
  )
}