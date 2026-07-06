"use client";

import { useEffect, useState } from "react";
import { AdminDashboardView } from "@/components/admin/admin-dashboard-view";
import {
  getDashboardData,
  type DashboardRange,
  type DashboardResponse,
} from "@/lib/admin-dashboard";

type DataByRange = Record<DashboardRange, DashboardResponse>;

export default function AdminDashboardPage() {
  const [dataByRange, setDataByRange] = useState<DataByRange | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [todayData, sevenDayData, thirtyDayData] = await Promise.all([
          getDashboardData("today"),
          getDashboardData("7d"),
          getDashboardData("30d"),
        ]);

        setDataByRange({
          today: todayData,
          "7d": sevenDayData,
          "30d": thirtyDayData,
        });
        setError(null);
      } catch (err: any) {
        console.error("Dashboard data fetch error:", err);
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-charcoal mx-auto mb-4"></div>
          <p className="text-charcoal/60">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  if (error || !dataByRange) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-600 mb-2">Erreur de chargement</p>
          <p className="text-charcoal/60 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return <AdminDashboardView initialRange="7d" dataByRange={dataByRange} />;
}
