import { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ChevronLeft, ChevronRight } from "lucide-react";

type View = "day" | "week" | "month";

interface ActivityRow {
  id: string;
  title: string;
  status: string;
  date_time: string;
  type: string;
  priority: string;
}

export default function CalendarView() {
  const { user } = useAuth();
  const [view, setView] = useState<View>("day");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activities, setActivities] = useState<ActivityRow[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchActivities = async () => {
      const { data } = await supabase.from("activities").select("id, title, status, date_time, type, priority");
      if (data) setActivities(data);
    };
    fetchActivities();
  }, [user]);

  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const navigateDay = (offset: number) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + offset);
    setCurrentDate(d);
  };

  const navigateWeek = (offset: number) => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + offset * 7);
    setCurrentDate(d);
  };

  const navigateMonth = (offset: number) => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() + offset);
    setCurrentDate(d);
  };

  const navigate = (offset: number) => {
    if (view === "day") navigateDay(offset);
    else if (view === "week") navigateWeek(offset);
    else navigateMonth(offset);
  };

  const getWeekDates = () => {
    const start = new Date(currentDate);
    const day = start.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    start.setDate(start.getDate() + diff);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };

  const getActivitiesForDate = (date: Date) => {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return activities.filter((a) => a.date_time.startsWith(dateStr));
  };

  const isToday = (date: Date) =>
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();

  const statusColor: Record<string, string> = {
    planned: "bg-blue-500",
    completed: "bg-emerald-500",
    missed: "bg-red-500",
  };

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const headerLabel = () => {
    if (view === "day") {
      return currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    }
    if (view === "week") {
      const week = getWeekDates();
      const s = week[0];
      const e = week[6];
      return `${s.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${e.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    }
    return currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const weekDates = getWeekDates();

  // Month view: get calendar grid
  const getMonthGrid = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Mon=0
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(new Date(year, month, d));
    while (days.length % 7 !== 0) days.push(null);
    return days;
  };

  return (
    <AppLayout title="Calendar">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {(["day", "week", "month"] as View[]).map((v) => (
              <Button key={v} variant={view === v ? "default" : "outline"} size="sm" onClick={() => setView(v)} className="capitalize">
                {v}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => { setCurrentDate(new Date()); }}>Today</Button>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-sm font-medium min-w-[180px] text-center">{headerLabel()}</span>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigate(1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>

        {view === "day" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{headerLabel()}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {getActivitiesForDate(currentDate).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No activities for this day</p>
              ) : (
                getActivitiesForDate(currentDate).map((act) => (
                  <div key={act.id} className="flex items-center gap-3 p-3 rounded-lg border">
                    <div className={`h-3 w-3 rounded-full shrink-0 ${statusColor[act.status] || "bg-muted"}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{act.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(act.date_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · <span className="capitalize">{act.type}</span>
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${act.status === "completed" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : act.status === "missed" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"}`}>{act.status}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {view === "week" && (
          <div className="grid grid-cols-7 gap-2">
            {weekDates.map((date, i) => {
              const dayActivities = getActivitiesForDate(date);
              const todayHighlight = isToday(date);
              return (
                <Card key={i} className={todayHighlight ? "ring-2 ring-primary" : ""}>
                  <CardHeader className="p-3 pb-1">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      {dayNames[i]}{" "}
                      <span className={`ml-1 ${todayHighlight ? "text-primary font-bold" : ""}`}>{date.getDate()}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-2 space-y-1.5">
                    {dayActivities.map((act) => (
                      <div key={act.id} className="flex items-start gap-1.5 p-1.5 rounded bg-muted/50 text-xs">
                        <div className={`h-2 w-2 rounded-full mt-1 shrink-0 ${statusColor[act.status] || "bg-muted"}`} />
                        <div className="min-w-0">
                          <p className="font-medium truncate">{act.title}</p>
                          <p className="text-muted-foreground truncate">
                            {new Date(act.date_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))}
                    {dayActivities.length === 0 && (
                      <p className="text-xs text-muted-foreground/50 text-center py-2">—</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {view === "month" && (
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1">
                {dayNames.map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>
                ))}
                {getMonthGrid().map((date, i) => {
                  if (!date) return <div key={i} className="p-2 min-h-[60px]" />;
                  const dayActs = getActivitiesForDate(date);
                  const todayHighlight = isToday(date);
                  return (
                    <div key={i} className={`p-1 min-h-[60px] rounded border text-xs ${todayHighlight ? "ring-2 ring-primary bg-primary/5" : "border-border/50"}`}>
                      <p className={`font-medium mb-1 ${todayHighlight ? "text-primary" : "text-foreground"}`}>{date.getDate()}</p>
                      {dayActs.slice(0, 2).map((act) => (
                        <div key={act.id} className="flex items-center gap-1 truncate">
                          <div className={`h-1.5 w-1.5 rounded-full shrink-0 ${statusColor[act.status] || "bg-muted"}`} />
                          <span className="truncate">{act.title}</span>
                        </div>
                      ))}
                      {dayActs.length > 2 && <p className="text-muted-foreground">+{dayActs.length - 2} more</p>}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
