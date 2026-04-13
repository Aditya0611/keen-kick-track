import { useState } from "react";
import { MessageSquare, X, Phone, Mail, Calendar, Mic, FileText, Send, ChevronUp, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCRM } from "@/contexts/CRMContext";
import { toast } from "sonner";
import { ActivityType } from "@/lib/types";

export function ActivityBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<ActivityType>("note");
  const [leadId, setLeadId] = useState("");
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [metadata, setMetadata] = useState(""); // For transcripts
  
  const { leads, currentUser, addActivity } = useCRM();
  const [isExtracting, setIsExtracting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadId) {
      toast.error("Please select a Lead first.");
      return;
    }
    
    addActivity({
      title: title || `Logged ${type}`,
      description,
      type,
      leadId,
      assignedTo: currentUser.id,
      dateTime: new Date().toISOString(),
      status: "completed",
      priority: "medium",
      metadata
    });
    
    toast.success(`Successfully logged ${type}`);
    setDescription("");
    setTitle("");
    setMetadata("");
    setIsOpen(false);
  };

  const handleExtract = () => {
    if (!metadata.trim()) {
      toast.error("Please paste transcript or notes first.");
      return;
    }
    setIsExtracting(true);
    toast.info("Extracting insights via AI...");
    
    // Mocking an AI response after a short delay
    setTimeout(() => {
      let extractedSubject = "Follow-up Strategy";
      let extractedDetails = "- Discussed Q3 budget constraints.\n- Client requested a revised proposal.\n- Next step: Schedule technical demo.";
      
      if (metadata.toLowerCase().includes("pricing") || metadata.toLowerCase().includes("cost")) {
        extractedSubject = "Pricing Discussion";
        extractedDetails = "Client is concerned about the onboarding costs. Need to offer a 10% discount on the first year.";
      } else if (metadata.toLowerCase().includes("security")) {
        extractedSubject = "Security Compliance Review";
        extractedDetails = "Client requested SOC2 compliance documents. They have strict data residency requirements.";
      }
      
      setTitle(extractedSubject);
      setDescription(extractedDetails);
      setIsExtracting(false);
      toast.success("Extraction complete!");
    }, 2000);
  };

  const getIcon = () => {
    switch (type) {
      case "call": return <Phone className="h-4 w-4" />;
      case "email": return <Mail className="h-4 w-4" />;
      case "meeting": return <Calendar className="h-4 w-4" />;
      case "mom": return <FileText className="h-4 w-4" />;
      case "note": default: return <MessageSquare className="h-4 w-4" />;
    }
  };

  if (!isOpen) {
    return (
      <Button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-2xl overflow-hidden group transition-all duration-500 hover:scale-110 hover:-translate-y-1 pointer-events-auto z-50 bg-gradient-to-tr from-primary to-indigo-500 hover:from-primary hover:to-indigo-400 flex items-center justify-center p-0 border border-white/20"
      >
        <div className="absolute inset-0 bg-white/20 animate-ping rounded-full" />
        <MessageSquare className="h-7 w-7 text-white relative z-10 drop-shadow-md group-hover:rotate-12 transition-transform duration-300" />
      </Button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-[340px] md:w-[400px] bg-background/80 backdrop-blur-2xl border border-white/10 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.3)] dark:shadow-[0_8px_40px_-12px_rgba(255,255,255,0.05)] rounded-2xl overflow-hidden z-50 flex flex-col pointer-events-auto animate-in slide-in-from-bottom-5 fade-in zoom-in-95 duration-300 origin-bottom-right">
      <div className="bg-gradient-to-r from-primary to-indigo-600 p-4 text-white flex items-center justify-between border-b border-white/10 shadow-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay"></div>
        <div className="flex items-center gap-3 relative z-10">
          <div className="bg-white/20 p-2 rounded-full shadow-inner backdrop-blur-md">
            {getIcon()}
          </div>
          <div>
            <span className="font-bold tracking-tight text-lg drop-shadow-sm">Activity Bot</span>
            <p className="text-[10px] text-white/80 font-medium tracking-widest uppercase mt-0.5">Quick CRM Logger</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-white/80 hover:bg-white/20 hover:text-white rounded-full transition-colors relative z-10" onClick={() => setIsOpen(false)}>
          <X className="h-5 w-5" />
        </Button>
      </div>
      
      <form onSubmit={handleSubmit} className="p-5 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-5 gap-1.5 mb-2 bg-muted/50 p-1.5 rounded-xl shadow-inner border border-muted">
           <Button type="button" variant={type === "note" ? "default" : "ghost"} size="sm" className={`px-0 rounded-lg transition-all ${type === 'note' ? 'shadow-md scale-100' : 'hover:scale-105 scale-95 text-muted-foreground'}`} onClick={() => setType("note")}>Note</Button>
           <Button type="button" variant={type === "call" ? "default" : "ghost"} size="sm" className={`px-0 rounded-lg transition-all ${type === 'call' ? 'shadow-md scale-100' : 'hover:scale-105 scale-95 text-muted-foreground'}`} onClick={() => setType("call")}>Call</Button>
           <Button type="button" variant={type === "email" ? "default" : "ghost"} size="sm" className={`px-0 rounded-lg transition-all ${type === 'email' ? 'shadow-md scale-100' : 'hover:scale-105 scale-95 text-muted-foreground'}`} onClick={() => setType("email")}>Email</Button>
           <Button type="button" variant={type === "meeting" ? "default" : "ghost"} size="sm" className={`px-0 rounded-lg transition-all ${type === 'meeting' ? 'shadow-md scale-100' : 'hover:scale-105 scale-95 text-muted-foreground'}`} onClick={() => setType("meeting")}>Meet</Button>
           <Button type="button" variant={type === "mom" ? "default" : "ghost"} size="sm" className={`px-0 rounded-lg transition-all ${type === 'mom' ? 'shadow-md scale-100' : 'hover:scale-105 scale-95 text-muted-foreground'}`} onClick={() => setType("mom")}>MoM</Button>
        </div>

        <div className="space-y-2 group">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1 group-focus-within:text-primary transition-colors">Related Lead</label>
          <Select value={leadId} onValueChange={setLeadId}>
            <SelectTrigger className="bg-muted/30 border-muted-foreground/20 shadow-sm focus:ring-primary/30 transition-all rounded-xl h-11">
              <SelectValue placeholder="Select Lead..." />
            </SelectTrigger>
            <SelectContent className="rounded-xl shadow-xl backdrop-blur-xl bg-background/95">
              {leads.map(l => (
                <SelectItem key={l.id} value={l.id} className="rounded-lg">{l.name} - <span className="opacity-70">{l.company}</span></SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 group">
          <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1 group-focus-within:text-primary transition-colors">Subject</label>
          <Input placeholder="E.g., Discovery Call" value={title} onChange={(e) => setTitle(e.target.value)} required className="bg-muted/30 border-muted-foreground/20 shadow-sm focus:ring-primary/30 transition-all rounded-xl h-11" />
        </div>

        <div className="space-y-2 group">
           <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1 group-focus-within:text-primary transition-colors">Details</label>
           <Textarea 
             placeholder={type === "email" ? "Email content..." : type === "call" ? "Call summary..." : "Notes..."} 
             value={description} 
             onChange={(e) => setDescription(e.target.value)} 
             className="min-h-[100px] resize-none bg-muted/30 border-muted-foreground/20 shadow-sm focus:ring-primary/30 transition-all rounded-xl"
             required
           />
        </div>

        {(type === "call" || type === "mom") && (
          <div className="space-y-2 group animate-in slide-in-from-top-2 fade-in duration-300">
            <div className="flex items-center justify-between">
               <label className="text-[11px] font-bold text-indigo-500/80 uppercase tracking-widest pl-1 group-focus-within:text-indigo-600 transition-colors">
                {type === "call" ? "Teams Transcript" : "Full MoM Content"}
              </label>
              <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px] text-indigo-600 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-700 px-3 rounded-full transition-all shadow-sm flex items-center" onClick={handleExtract} disabled={isExtracting}>
                {isExtracting ? <div className="h-3 w-3 mr-1.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" /> : <Mic className="h-3 w-3 mr-1.5 animate-pulse" />} 
                {isExtracting ? "Extracting..." : "AI Extract"}
              </Button>
            </div>
            <Textarea 
              placeholder="Paste raw transcript or notes here..." 
              value={metadata} 
              onChange={(e) => setMetadata(e.target.value)} 
              className="font-mono text-xs h-28 bg-indigo-50/30 border-indigo-100 focus:border-indigo-300 focus:ring-indigo-300/30 shadow-inner transition-all rounded-xl"
              disabled={isExtracting}
            />
          </div>
        )}

        <Button type="submit" className="w-full mt-4 h-12 rounded-xl bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 font-bold text-white shadow-[0_4px_14px_0_rgba(79,70,229,0.39)] hover:shadow-[0_6px_20px_rgba(79,70,229,0.23)] active:scale-[0.98] transition-all duration-200">
          <Send className="h-5 w-5 mr-2 drop-shadow-sm" /> 
          <span className="drop-shadow-sm tracking-wide">Log {type.charAt(0).toUpperCase() + type.slice(1)}</span>
        </Button>
      </form>
    </div>
  );
}
