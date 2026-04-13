import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = ["hsl(231,65%,55%)", "hsl(152,60%,40%)", "hsl(0,72%,51%)", "hsl(38,92%,50%)", "hsl(280,65%,55%)", "hsl(200,65%,55%)"];

interface Profile { user_id: string; display_name: string | null }

export default function Reports() {
  const { user, role } = useAuth();
  const isRep = role === "rep";

  const [leads, setLeads] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [repFilter, setRepFilter] = useState("all");

  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      const [l, d, a, p] = await Promise.all([
        supabase.from("leads").select("id, status, deal_value, assigned_to, created_at"),
        supabase.from("deals").select("id, name, value, status, stage, assigned_to, created_at"),
        supabase.from("activities").select("id, status, type, assigned_to, date_time"),
        supabase.from("profiles").select("user_id, display_name"),
      ]);
      setLeads(l.data || []);
      setDeals(d.data || []);
      setActivities(a.data || []);
      setProfiles(p.data || []);
    };
    fetchAll();
  }, [user]);

  const getRepName = (uid: string) => profiles.find((p) => p.user_id === uid)?.display_name || "Unknown";

  // Filter data based on role and filter
  const filterByRep = <T extends { assigned_to?: string | null }>(data: T[]) => {
    if (isRep) return data.filter((d) => d.assigned_to === user?.id);
    if (repFilter !== "all") return data.filter((d) => d.assigned_to === repFilter);
    return data;
  };

  const filteredLeads = filterByRep(leads);
  const filteredDeals = filterByRep(deals);
  const filteredActivities = filterByRep(activities);

  // Lead Conversion: leads that have associated deals
  const leadsWithDeals = filteredLeads.length;
  const totalDealsFromLeads = filteredDeals.length;
  const conversionRate = leadsWithDeals > 0 ? Math.round((totalDealsFromLeads / leadsWithDeals) * 100) : 0;

  // Lead status breakdown
  const leadStatusData = ["new", "contacted", "qualified", "proposal", "closed_won", "closed_lost"].map((s) => ({
    name: s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    value: filteredLeads.filter((l) => l.status === s).length,
  })).filter((d) => d.value > 0);

  // Deal stage breakdown
  const dealStageData = ["prospect", "qualified", "discovery", "proposal", "negotiation", "commitment", "closed"].map((s) => ({
    name: s.charAt(0).toUpperCase() + s.slice(1),
    value: filteredDeals.filter((d) => d.stage === s).length,
  })).filter((d) => d.value > 0);

  // Deal status pie
  const dealStatusPie = [
    { name: "Open", value: filteredDeals.filter((d) => d.status === "open").length },
    { name: "Won", value: filteredDeals.filter((d) => d.status === "won").length },
    { name: "Lost", value: filteredDeals.filter((d) => d.status === "lost").length },
  ].filter((d) => d.value > 0);
  const dealStatusColors = ["hsl(231,65%,55%)", "hsl(152,60%,40%)", "hsl(0,72%,51%)"];

  // Activity completion
  const actCompleted = filteredActivities.filter((a) => a.status === "completed").length;
  const actPlanned = filteredActivities.filter((a) => a.status === "planned").length;
  const actMissed = filteredActivities.filter((a) => a.status === "missed").length;
  const actPieData = [
    { name: "Completed", value: actCompleted },
    { name: "Planned", value: actPlanned },
    { name: "Missed", value: actMissed },
  ].filter((d) => d.value > 0);
  const actPieColors = ["hsl(152,60%,40%)", "hsl(231,65%,55%)", "hsl(0,72%,51%)"];

  // Team performance (per rep) - only for admin/manager
  const repIds = [...new Set(leads.map((l) => l.assigned_to).filter(Boolean))];
  const teamPerformance = repIds.map((rid) => ({
    name: getRepName(rid),
    leads: leads.filter((l) => l.assigned_to === rid).length,
    deals: deals.filter((d) => d.assigned_to === rid).length,
    won: deals.filter((d) => d.assigned_to === rid && d.status === "won").length,
    revenue: deals.filter((d) => d.assigned_to === rid && d.status === "won").reduce((s, d) => s + (Number(d.value) || 0), 0),
  }));

  return (
    <AppLayout title="Reports">
      <div className="space-y-6">
        {/* Filters */}
        {!isRep && (
          <div className="flex items-center gap-3">
            <Select value={repFilter} onValueChange={setRepFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by rep" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reps</SelectItem>
                {profiles.map((p) => (
                  <SelectItem key={p.user_id} value={p.user_id}>{p.display_name || "Unknown"}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Total Leads</CardTitle>
            </CardHeader>
            <CardContent><p className="text-2xl font-bold">{filteredLeads.length}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Total Deals</CardTitle>
            </CardHeader>
            <CardContent><p className="text-2xl font-bold">{filteredDeals.length}</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Conversion Rate</CardTitle>
            </CardHeader>
            <CardContent><p className="text-2xl font-bold">{conversionRate}%</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Won Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">
                ₹{filteredDeals.filter((d) => d.status === "won").reduce((s, d) => s + (Number(d.value) || 0), 0).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Lead Funnel */}
          <Card>
            <CardHeader><CardTitle className="text-base">Lead Status Breakdown</CardTitle></CardHeader>
            <CardContent>
              {leadStatusData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No lead data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={leadStatusData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={90} className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="value" name="Leads" radius={[0, 4, 4, 0]}>
                      {leadStatusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Deal Status */}
          <Card>
            <CardHeader><CardTitle className="text-base">Deal Status Distribution</CardTitle></CardHeader>
            <CardContent>
              {dealStatusPie.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No deal data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={dealStatusPie} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value">
                      {dealStatusPie.map((_, i) => <Cell key={i} fill={dealStatusColors[i]} />)}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Deal Pipeline */}
          <Card>
            <CardHeader><CardTitle className="text-base">Deal Pipeline by Stage</CardTitle></CardHeader>
            <CardContent>
              {dealStageData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No deal data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dealStageData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(231,65%,55%)" name="Deals" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Activity Completion */}
          <Card>
            <CardHeader><CardTitle className="text-base">Activity Completion Rate</CardTitle></CardHeader>
            <CardContent>
              {actPieData.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No activity data</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={actPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={4} dataKey="value">
                      {actPieData.map((_, i) => <Cell key={i} fill={actPieColors[i]} />)}
                    </Pie>
                    <Legend />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Team Performance - admin/manager only */}
        {!isRep && (
          <Card>
            <CardHeader><CardTitle className="text-base">Team Sales Performance</CardTitle></CardHeader>
            <CardContent>
              {teamPerformance.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No team data</p>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teamPerformance}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="leads" fill="hsl(231,65%,55%)" name="Leads" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="deals" fill="hsl(38,92%,50%)" name="Deals" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="won" fill="hsl(152,60%,40%)" name="Won" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
