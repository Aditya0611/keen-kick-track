import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Activity, CalendarCheck, Clock, DollarSign, Users, TrendingUp, TrendingDown, Target } from "lucide-react";

export default function Dashboard() {
  const { user, role } = useAuth();
  const [stats, setStats] = useState({
    totalLeads: 0,
    dealsInProgress: 0,
    dealsWon: 0,
    dealsLost: 0,
    pipelineValue: 0,
    wonValue: 0,
    todayActivities: 0,
    completedActivities: 0,
  });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [topDeals, setTopDeals] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [leadsRes, dealsRes, activitiesRes] = await Promise.all([
        supabase.from("leads").select("id, status, deal_value"),
        supabase.from("deals").select("id, name, value, status, stage"),
        supabase.from("activities").select("id, title, status, date_time, type"),
      ]);

      const leads = leadsRes.data || [];
      const deals = dealsRes.data || [];
      const activities = activitiesRes.data || [];

      const todayStr = new Date().toISOString().split("T")[0];
      const todayActs = activities.filter((a) => a.date_time.startsWith(todayStr));

      const openDeals = deals.filter((d) => d.status === "open");
      const wonDeals = deals.filter((d) => d.status === "won");
      const lostDeals = deals.filter((d) => d.status === "lost");

      setStats({
        totalLeads: leads.length,
        dealsInProgress: openDeals.length,
        dealsWon: wonDeals.length,
        dealsLost: lostDeals.length,
        pipelineValue: openDeals.reduce((s, d) => s + (Number(d.value) || 0), 0),
        wonValue: wonDeals.reduce((s, d) => s + (Number(d.value) || 0), 0),
        todayActivities: todayActs.length,
        completedActivities: todayActs.filter((a) => a.status === "completed").length,
      });

      setRecentActivities(
        [...activities].sort((a, b) => b.date_time.localeCompare(a.date_time)).slice(0, 6)
      );

      setTopDeals(
        openDeals.sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0)).slice(0, 5)
      );
    };
    fetchData();
  }, [user]);

  const fmt = (v: number) => {
    if (v >= 1_000_000) return `₹${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `₹${(v / 1_000).toFixed(0)}K`;
    return `₹${v}`;
  };

  const statusColor: Record<string, string> = {
    planned: "bg-blue-500",
    completed: "bg-emerald-500",
    missed: "bg-red-500",
  };

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Leads</CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.totalLeads}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Deals in Progress</CardTitle>
              <Target className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.dealsInProgress}</p>
              <p className="text-xs text-muted-foreground mt-1">Pipeline: {fmt(stats.pipelineValue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Deals Won</CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{stats.dealsWon}</p>
              <p className="text-xs text-muted-foreground mt-1">Revenue: {fmt(stats.wonValue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Deals Lost</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400">{stats.dealsLost}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Today's Activities</CardTitle>
              <Activity className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.todayActivities}</p>
              <p className="text-xs text-muted-foreground mt-1">{stats.completedActivities} completed</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Win Rate</CardTitle>
              <CalendarCheck className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {stats.dealsWon + stats.dealsLost > 0
                  ? `${Math.round((stats.dealsWon / (stats.dealsWon + stats.dealsLost)) * 100)}%`
                  : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stats.dealsWon} won / {stats.dealsWon + stats.dealsLost} closed</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Activities</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activities yet</p>
              ) : (
                recentActivities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className={`h-3 w-3 rounded-full mt-1 shrink-0 ${statusColor[act.status] || "bg-muted"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{act.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{act.type} · {new Date(act.date_time).toLocaleDateString()}</p>
                    </div>
                    <span className={`text-xs capitalize px-2 py-0.5 rounded-full ${act.status === "completed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : act.status === "missed" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"}`}>{act.status}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Deals in Pipeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topDeals.length === 0 ? (
                <p className="text-sm text-muted-foreground">No open deals</p>
              ) : (
                topDeals.map((deal) => (
                  <div key={deal.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{deal.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{deal.stage?.replace(/_/g, " ")}</p>
                    </div>
                    <p className="text-sm font-semibold">{fmt(Number(deal.value) || 0)}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
