import { useState, useEffect, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Search, Plus, MoreHorizontal, Pencil, Trash2, DollarSign } from "lucide-react";

const stages = [
  { value: "prospect", label: "Prospect" },
  { value: "qualified", label: "Qualified" },
  { value: "discovery", label: "Discovery" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "commitment", label: "Commitment" },
  { value: "closed", label: "Closed" },
];

const dealStatuses = [
  { value: "open", label: "Open" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

interface DealRow {
  id: string;
  name: string;
  value: number | null;
  expected_closing_date: string | null;
  stage: string;
  status: string;
  lead_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  assigned_to: string | null;
  created_by: string | null;
}

export default function Deals() {
  const { user, role } = useAuth();
  const [search, setSearch] = useState("");
  const [deals, setDeals] = useState<DealRow[]>([]);
  const [leads, setLeads] = useState<{ id: string; name: string }[]>([]);
  const [contacts, setContacts] = useState<{ id: string; name: string }[]>([]);
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDeal, setEditDeal] = useState<DealRow | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<"list" | "pipeline">("list");

  const [form, setForm] = useState({
    name: "", value: "", expected_closing_date: "", stage: "prospect", status: "open",
    lead_id: "", contact_id: "", company_id: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [dealsRes, leadsRes, contactsRes, companiesRes, profRes] = await Promise.all([
      supabase.from("deals").select("*").order("created_at", { ascending: false }),
      supabase.from("leads").select("id, name"),
      supabase.from("contacts").select("id, name"),
      supabase.from("companies").select("id, name"),
      supabase.from("profiles").select("user_id, display_name"),
    ]);
    if (dealsRes.data) setDeals(dealsRes.data as any);
    if (leadsRes.data) setLeads(leadsRes.data as any);
    if (contactsRes.data) setContacts(contactsRes.data as any);
    if (companiesRes.data) setCompanies(companiesRes.data as any);
    if (profRes.data) {
      const map: Record<string, string> = {};
      profRes.data.forEach((p) => { map[p.user_id] = p.display_name || "Unknown"; });
      setProfiles(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const canEdit = (d: DealRow) => role === "admin" || role === "manager" || d.assigned_to === user?.id;
  const canDelete = () => role === "admin" || role === "manager";

  const resetForm = () => setForm({ name: "", value: "", expected_closing_date: "", stage: "prospect", status: "open", lead_id: "", contact_id: "", company_id: "" });

  const openAdd = () => { resetForm(); setEditDeal(null); setDialogOpen(true); };
  const openEdit = (d: DealRow) => {
    setForm({
      name: d.name, value: String(d.value ?? 0), expected_closing_date: d.expected_closing_date || "",
      stage: d.stage, status: d.status, lead_id: d.lead_id || "", contact_id: d.contact_id || "", company_id: d.company_id || "",
    });
    setEditDeal(d);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) { toast({ title: "Deal name is required", variant: "destructive" }); return; }
    setSaving(true);
    const payload = {
      name: form.name, value: form.value ? Number(form.value) : 0,
      expected_closing_date: form.expected_closing_date || null,
      stage: form.stage, status: form.status,
      lead_id: form.lead_id || null, contact_id: form.contact_id || null, company_id: form.company_id || null,
    };
    if (editDeal) {
      const { error } = await supabase.from("deals").update(payload as any).eq("id", editDeal.id);
      if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
      else toast({ title: "Deal updated" });
    } else {
      const { error } = await supabase.from("deals").insert({ ...payload, assigned_to: user?.id, created_by: user?.id } as any);
      if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
      else toast({ title: "Deal added" });
    }
    setSaving(false);
    setDialogOpen(false);
    fetchData();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const { error } = await supabase.from("deals").delete().eq("id", deleteId);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Deal deleted" });
    setDeleteId(null);
    fetchData();
  };

  const moveStage = async (dealId: string, newStage: string) => {
    const { error } = await supabase.from("deals").update({ stage: newStage } as any).eq("id", dealId);
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else fetchData();
  };

  const filtered = deals.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()));

  const getStatusColor = (status: string) => {
    if (status === "won") return "bg-green-100 text-green-800 border-green-200";
    if (status === "lost") return "bg-red-100 text-red-800 border-red-200";
    return "bg-blue-100 text-blue-800 border-blue-200";
  };

  const totalPipeline = filtered.filter(d => d.status === "open").reduce((sum, d) => sum + (d.value ?? 0), 0);

  return (
    <AppLayout title="Deals">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex gap-3 items-center flex-1">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search deals..." className="pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="text-sm text-muted-foreground hidden sm:block">
              Pipeline: <span className="font-semibold text-foreground">${totalPipeline.toLocaleString()}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Tabs value={view} onValueChange={(v) => setView(v as any)}>
              <TabsList className="h-8">
                <TabsTrigger value="list" className="text-xs px-3">List</TabsTrigger>
                <TabsTrigger value="pipeline" className="text-xs px-3">Pipeline</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4 mr-1" /> Add Deal</Button>
          </div>
        </div>

        {view === "list" ? (
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">Loading deals...</div>
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">No deals found.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Deal Name</TableHead>
                      <TableHead className="hidden md:table-cell">Value</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead className="hidden md:table-cell">Status</TableHead>
                      <TableHead className="hidden lg:table-cell">Expected Close</TableHead>
                      <TableHead className="hidden lg:table-cell">Assigned To</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{d.name}</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">${(d.value ?? 0).toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs capitalize">{d.stage}</Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <Badge variant="outline" className={`text-xs capitalize ${getStatusColor(d.status)}`}>{d.status}</Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">{d.expected_closing_date ? new Date(d.expected_closing_date).toLocaleDateString() : "—"}</TableCell>
                        <TableCell className="hidden lg:table-cell">{d.assigned_to ? profiles[d.assigned_to] || "Unknown" : "—"}</TableCell>
                        <TableCell>
                          {(canEdit(d) || canDelete()) && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {canEdit(d) && <DropdownMenuItem onClick={() => openEdit(d)}><Pencil className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>}
                                {canDelete() && <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(d.id)}><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {stages.map((stage) => {
              const stageDeals = filtered.filter((d) => d.stage === stage.value);
              const stageValue = stageDeals.reduce((s, d) => s + (d.value ?? 0), 0);
              return (
                <Card key={stage.value} className="min-h-[200px]">
                  <CardHeader className="pb-2 px-3 pt-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{stage.label}</CardTitle>
                      <span className="text-xs bg-muted rounded-full px-1.5">{stageDeals.length}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">${stageValue.toLocaleString()}</p>
                  </CardHeader>
                  <CardContent className="px-3 pb-3 space-y-2">
                    {stageDeals.map((d) => (
                      <Card key={d.id} className="p-2 cursor-pointer hover:shadow-sm transition-shadow">
                        <p className="text-sm font-medium truncate">{d.name}</p>
                        <p className="text-xs text-muted-foreground">${(d.value ?? 0).toLocaleString()}</p>
                        <div className="flex gap-1 mt-1">
                          <Badge variant="outline" className={`text-[10px] ${getStatusColor(d.status)}`}>{d.status}</Badge>
                        </div>
                        {canEdit(d) && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {stages.filter(s => s.value !== d.stage).slice(0, 2).map(s => (
                              <Button key={s.value} variant="ghost" size="sm" className="h-5 text-[10px] px-1.5" onClick={() => moveStage(d.id, s.value)}>
                                → {s.label}
                              </Button>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editDeal ? "Edit Deal" : "Add Deal"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Deal Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Deal name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Value</Label>
                <Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="0" />
              </div>
              <div className="space-y-2">
                <Label>Expected Closing Date</Label>
                <Input type="date" value={form.expected_closing_date} onChange={(e) => setForm({ ...form, expected_closing_date: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Stage</Label>
                <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{stages.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{dealStatuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="border-t pt-3">
              <p className="text-sm font-medium text-muted-foreground mb-3">Link to (optional)</p>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Lead</Label>
                  <Select value={form.lead_id} onValueChange={(v) => setForm({ ...form, lead_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select lead" /></SelectTrigger>
                    <SelectContent>{leads.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Contact</Label>
                  <Select value={form.contact_id} onValueChange={(v) => setForm({ ...form, contact_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select contact" /></SelectTrigger>
                    <SelectContent>{contacts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Company</Label>
                  <Select value={form.company_id} onValueChange={(v) => setForm({ ...form, company_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select company" /></SelectTrigger>
                    <SelectContent>{companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : editDeal ? "Save Changes" : "Add Deal"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Delete Deal</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure? This action cannot be undone.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
