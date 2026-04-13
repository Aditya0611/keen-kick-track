import { useEffect, useState } from "react";
import { Bell, Search, Moon, Sun, Check, User as UserIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNotifications } from "@/hooks/useNotifications";

export function TopBar({ title }: { title: string }) {
  const { user, role } = useAuth();
  const [todayCount, setTodayCount] = useState(0);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("theme") as "light" | "dark") || "light";
    }
    return "light";
  });

  const isRep = role === "rep" || role === "admin" || role === "manager"; // Make it visible for testing

  useEffect(() => {
    if (!isRep || !user) return;
    const fetchTodayCount = async () => {
      const todayStr = new Date().toISOString().split("T")[0];
      const { data } = await supabase
        .from("activities")
        .select("id")
        .eq("assigned_to", user.id)
        .gte("date_time", `${todayStr}T00:00:00`)
        .lte("date_time", `${todayStr}T23:59:59`);
      setTodayCount(data?.length || 0);
    };
    fetchTodayCount();
  }, [isRep, user]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  return (
    <header className="h-14 border-b bg-card flex items-center gap-4 px-4 shrink-0">
      <SidebarTrigger className="text-muted-foreground" />
      <h2 className="text-lg font-semibold text-foreground hidden sm:block">{title}</h2>
      <div className="flex-1" />
      <div className="relative hidden md:block w-64">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search..." className="pl-8 h-9 bg-muted/50 border-0" />
      </div>
      <Button variant="ghost" size="icon" onClick={toggleTheme}>
        {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </Button>
      {isRep && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              {(unreadCount > 0 || todayCount > 0) && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px] bg-red-500 hover:bg-red-600">
                  {unreadCount + todayCount}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-0" align="end">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <span className="font-semibold text-sm">Notifications</span>
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead} className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground">
                  Mark all as read
                </Button>
              )}
            </div>
            <ScrollArea className="h-[300px]">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No notifications
                </div>
              ) : (
                <div className="divide-y">
                  {notifications.map((n) => (
                    <div 
                      key={n.id} 
                      className={`p-4 flex gap-3 hover:bg-muted/50 transition-colors cursor-pointer ${n.read ? 'opacity-60' : 'bg-primary/5'}`}
                      onClick={() => markAsRead(n.id)}
                    >
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        {n.type === 'task' ? <Check className="h-4 w-4 text-primary" /> : <Bell className="h-4 w-4 text-primary" />}
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className={`text-sm ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                        <p className="text-[10px] text-muted-foreground pt-1">{new Date(n.time).toLocaleString()}</p>
                      </div>
                      {!n.read && (
                        <div className="h-2 w-2 bg-primary rounded-full shrink-0 mt-1.5" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </PopoverContent>
        </Popover>
      )}
    </header>
  );
}
