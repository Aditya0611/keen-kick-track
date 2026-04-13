import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const industries = ["Bank", "NBFC", "Startup", "Insurance", "Payments", "Lending", "WealthTech", "RegTech"];
const sources = ["Website", "Referral", "LinkedIn", "Cold Call", "Conference", "Partner"];

interface AddLeadDialogProps {
  onLeadAdded: () => void;
}

export function AddLeadDialog({ onLeadAdded }: AddLeadDialogProps) {
  const { user, role } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reps, setReps] = useState<{ id: string; display_name: string | null }[]>([]);
  const [form, setForm] = useState({
    name: "",
    company: "",
    industry: "",
    email: "",
    phone: "",
    source: "",
    deal_value: "",
    contact_person_name: "",
    contact_person_phone: "",
    contact_person_email: "",
    use_case_details: "",
    remarks: "",
    assigned_to: "",
  });

  const canAssign = role === "admin" || role === "manager";

  useEffect(() => {
    if (canAssign && open) {
      // Fetch all reps for assignment
      const fetchReps = async () => {
        const { data } = await supabase
          .from("user_roles")
          .select("user_id, role");
        if (data) {
          const userIds = data.map((r) => r.user_id);
          const { data: profiles } = await supabase
            .from("profiles")
            .select("user_id, display_name")
            .in("user_id", userIds);
          if (profiles) setReps(profiles.map(p => ({ id: p.user_id, display_name: p.display_name })));
        }
      };
      fetchReps();
    }
  }, [canAssign, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.name || !form.company || !form.industry) {
      toast({ title: "Error", description: "Name, company, and industry are required.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const assignTo = canAssign && form.assigned_to ? form.assigned_to : user.id;
    const { error } = await supabase.from("leads").insert({
      name: form.name,
      company: form.company,
      industry: form.industry,
      email: form.email || null,
      phone: form.phone || null,
      source: form.source || null,
      deal_value: form.deal_value ? Number(form.deal_value) : 0,
      assigned_to: assignTo,
      created_by: user.id,
      status: "new",
      contact_person_name: form.contact_person_name || null,
      contact_person_phone: form.contact_person_phone || null,
      contact_person_email: form.contact_person_email || null,
      use_case_details: form.use_case_details || null,
      remarks: form.remarks || null,
    } as any);
    setLoading(false);
    if (error) {
      toast({ title: "Error adding lead", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Lead added successfully" });
      setForm({ name: "", company: "", industry: "", email: "", phone: "", source: "", deal_value: "", contact_person_name: "", contact_person_phone: "", contact_person_email: "", use_case_details: "", remarks: "", assigned_to: "" });
      setOpen(false);
      onLeadAdded();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-1" /> Add Lead
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh] pr-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Lead Name *</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Lead name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company">Company *</Label>
              <Input id="company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="industry">Industry *</Label>
              <Select value={form.industry} onValueChange={(v) => setForm({ ...form, industry: v })}>
                <SelectTrigger><SelectValue placeholder="Select industry" /></SelectTrigger>
                <SelectContent>
                  {industries.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {canAssign && (
              <div className="space-y-2">
                <Label htmlFor="assigned_to">Assign to Rep</Label>
                <Select value={form.assigned_to} onValueChange={(v) => setForm({ ...form, assigned_to: v })}>
                  <SelectTrigger><SelectValue placeholder="Select a rep" /></SelectTrigger>
                  <SelectContent>
                    {reps.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.display_name || "Unknown"}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="border-t pt-3">
              <p className="text-sm font-medium text-muted-foreground mb-3">Contact Person</p>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="cp_name">Contact Person Name</Label>
                  <Input id="cp_name" value={form.contact_person_name} onChange={(e) => setForm({ ...form, contact_person_name: e.target.value })} placeholder="Contact person name" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="cp_phone">Contact Person Phone</Label>
                    <Input id="cp_phone" value={form.contact_person_phone} onChange={(e) => setForm({ ...form, contact_person_phone: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cp_email">Contact Person Email</Label>
                    <Input id="cp_email" type="email" value={form.contact_person_email} onChange={(e) => setForm({ ...form, contact_person_email: e.target.value })} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="email">Lead Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Lead Phone</Label>
                <Input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                  <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                  <SelectContent>
                    {sources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deal_value">Deal Value</Label>
                <Input id="deal_value" type="number" value={form.deal_value} onChange={(e) => setForm({ ...form, deal_value: e.target.value })} placeholder="0" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="use_case">Use Case Details</Label>
              <Textarea id="use_case" value={form.use_case_details} onChange={(e) => setForm({ ...form, use_case_details: e.target.value })} placeholder="Describe the use case..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Textarea id="remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Any remarks..." rows={2} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Adding..." : "Add Lead"}</Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
