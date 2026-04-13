import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { LeadStatusBadge, ActivityStatusBadge, PriorityBadge } from "@/components/StatusBadge";
import { ArrowLeft, Plus, Building2, Mail, Phone as PhoneIcon, Globe, DollarSign, User, Clock, FileText, MessageSquare } from "lucide-react";
import { Timeline, TimelineItem } from "@/components/ui/timeline";

interface LeadRow {
  id: string;
  name: string;
  company: string;
  industry: string;
  status: string;
  deal_value: number | null;
  email: string | null;
  phone: string | null;
  source: string | null;
  assigned_to: string | null;
  contact_person_name: string | null;
  contact_person_phone: string | null;
  contact_person_email: string | null;
  use_case_details: string | null;
  last_discussion: string | null;
  remarks: string | null;
}

interface ActivityRow {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  priority: string;
  date_time: string;
  assigned_to: string | null;
}

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState<LeadRow | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      const [leadRes, actRes, profRes] = await Promise.all([
        supabase.from("leads").select("*").eq("id", id).single(),
        supabase.from("activities").select("*").eq("lead_id", id).order("date_time", { ascending: false }),
        supabase.from("profiles").select("user_id, display_name"),
      ]);

      if (leadRes.data) setLead(leadRes.data);
      if (actRes.data) setActivities(actRes.data);
      if (profRes.data) {
        const map: Record<string, string> = {};
        profRes.data.forEach((p) => { map[p.user_id] = p.display_name || "Unknown"; });
        setProfiles(map);
      }
      setLoading(false);
    };

    fetchData();
  }, [id]);

  if (loading) {
    return (
      <AppLayout title="Loading...">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading lead details...</p>
        </div>
      </AppLayout>
    );
  }

  if (!lead) {
    return (
      <AppLayout title="Lead Not Found">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Lead not found</p>
        </div>
      </AppLayout>
    );
  }

  const totalActivities = activities.length;
  const doneActivities = activities.filter((a) => a.status === "completed").length;
  const missedActivities = activities.filter((a) => a.status === "missed").length;

  const getActivityIcon = (type: string) => {
    const icons: Record<string, string> = { call: "📞", meeting: "🤝", email: "✉️", demo: "🖥️", "follow-up": "↗️" };
    return icons[type] || "📋";
  };

  const getActivityBg = (type: string) => {
    const colors: Record<string, string> = {
      call: "bg-orange-100 text-orange-600",
      meeting: "bg-blue-100 text-blue-600",
      email: "bg-green-100 text-green-600",
      demo: "bg-purple-100 text-purple-600",
      "follow-up": "bg-red-100 text-red-600",
    };
    return colors[type] || "bg-primary/10 text-primary";
  };

  return (
    <AppLayout title={lead.name}>
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate("/leads")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Leads
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lead Info */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Lead Info</CardTitle>
                <LeadStatusBadge status={lead.status as any} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                  {lead.name.split(" ").map((n) => n[0]).join("")}
                </div>
                <div>
                  <p className="font-semibold">{lead.name}</p>
                  <p className="text-sm text-muted-foreground">{lead.company}</p>
                </div>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4" /> {lead.industry}
                </div>
                {lead.email && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" /> {lead.email}
                  </div>
                )}
                {lead.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <PhoneIcon className="h-4 w-4" /> {lead.phone}
                  </div>
                )}
                {lead.source && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Globe className="h-4 w-4" /> {lead.source}
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <DollarSign className="h-4 w-4" /> ${(lead.deal_value ?? 0).toLocaleString()}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User className="h-4 w-4" /> {lead.assigned_to ? profiles[lead.assigned_to] || "Unknown" : "—"}
                </div>
              </div>

              {/* Contact Person */}
              {(lead.contact_person_name || lead.contact_person_phone || lead.contact_person_email) && (
                <div className="border-t pt-4 mt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">Contact Person</p>
                  <div className="space-y-2 text-sm">
                    {lead.contact_person_name && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <User className="h-4 w-4" /> {lead.contact_person_name}
                      </div>
                    )}
                    {lead.contact_person_phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <PhoneIcon className="h-4 w-4" /> {lead.contact_person_phone}
                      </div>
                    )}
                    {lead.contact_person_email && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Mail className="h-4 w-4" /> {lead.contact_person_email}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Additional Details */}
              {(lead.use_case_details || lead.last_discussion || lead.remarks) && (
                <div className="border-t pt-4 mt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">Details</p>
                  <div className="space-y-3 text-sm">
                    {lead.use_case_details && (
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground mb-1"><FileText className="h-3 w-3" /> Use Case</div>
                        <p className="text-foreground">{lead.use_case_details}</p>
                      </div>
                    )}
                    {lead.last_discussion && (
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground mb-1"><MessageSquare className="h-3 w-3" /> Last Discussion</div>
                        <p className="text-foreground">{lead.last_discussion}</p>
                      </div>
                    )}
                    {lead.remarks && (
                      <div>
                        <div className="flex items-center gap-1 text-muted-foreground mb-1"><FileText className="h-3 w-3" /> Remarks</div>
                        <p className="text-foreground">{lead.remarks}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Activity Summary */}
              <div className="border-t pt-4 mt-4">
                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">Activity Summary</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md border p-2">
                    <p className="text-lg font-bold">{totalActivities}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-lg font-bold text-green-600">{doneActivities}</p>
                    <p className="text-xs text-muted-foreground">Done</p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-lg font-bold text-destructive">{missedActivities}</p>
                    <p className="text-xs text-muted-foreground">Missed</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base">Activity Timeline</CardTitle>
                  <span className="text-xs bg-muted rounded-full px-2 py-0.5">{totalActivities}</span>
                </div>
                <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Add Activity</Button>
              </div>
            </CardHeader>
            <CardContent>
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activities yet</p>
              ) : (
                <Timeline>
                  {activities.map((act) => (
                    <TimelineItem 
                      key={act.id} 
                      icon={<div className={`h-8 w-8 rounded-full flex items-center justify-center ${getActivityBg(act.type)}`}><span className="text-sm">{getActivityIcon(act.type)}</span></div>}
                    >
                      <div className="flex-1 pb-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{act.title}</p>
                            {act.description && (
                              <p className="text-xs text-muted-foreground mt-0.5">{act.description}</p>
                            )}
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <ActivityStatusBadge status={act.status as any} />
                            <PriorityBadge priority={act.priority as any} />
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          📅 {new Date(act.date_time).toLocaleDateString()} · 🕐 {new Date(act.date_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · <span className="capitalize">{act.type}</span> · {act.assigned_to ? profiles[act.assigned_to] || "Unknown" : "—"}
                        </p>
                      </div>
                    </TimelineItem>
                  ))}
                </Timeline>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
