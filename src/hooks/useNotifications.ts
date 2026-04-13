import { useState, useEffect } from "react";
import { useCRM } from "@/contexts/CRMContext";
import { toast } from "sonner";

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  time: string;
  activityId?: string;
  type: "task" | "alert" | "info";
}

export function useNotifications() {
  const { activities, currentUser } = useCRM();
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: "n1",
      title: "Welcome to FinCRM",
      message: "Your new dashboard is ready.",
      read: true,
      time: new Date().toISOString(),
      type: "info",
    }
  ]);

  // Evaluate upcoming tasks to trigger notifications
  useEffect(() => {
    const upcomingTasks = activities.filter((a) => {
      if (a.status !== "planned" || a.assignedTo !== currentUser.id) return false;
      const activityDate = new Date(a.dateTime);
      const now = new Date();
      // Check if task is due in the next 24 hours
      const diffMs = activityDate.getTime() - now.getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);
      return diffHrs > 0 && diffHrs <= 24;
    });

    upcomingTasks.forEach((task) => {
      const exists = notifications.some((n) => n.activityId === task.id);
      if (!exists) {
        const title = `Upcoming Task: ${task.title}`;
        const newNotif: Notification = {
            id: `n_${task.id}`,
            title,
            message: `You have a ${task.type} scheduled soon.`,
            read: false,
            time: new Date().toISOString(),
            activityId: task.id,
            type: "task"
        };
        setNotifications((prev) => [newNotif, ...prev]);
        toast(title, { description: newNotif.message });
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activities, currentUser.id]);

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  };
}
