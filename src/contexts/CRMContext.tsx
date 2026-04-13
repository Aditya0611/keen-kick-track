import { createContext, useContext, useState, ReactNode } from "react";
import { activities as initialActivities, leads as initialLeads, users as initialUsers, currentUser } from "@/lib/mock-data";
import { Activity, Lead, User } from "@/lib/types";

interface CRMContextType {
  activities: Activity[];
  leads: Lead[];
  users: User[];
  currentUser: User;
  addActivity: (activity: Omit<Activity, "id">) => void;
  updateActivityStatus: (id: string, status: Activity["status"]) => void;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export function CRMProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>(initialActivities);
  const [leads] = useState<Lead[]>(initialLeads);
  const [users] = useState<User[]>(initialUsers);

  const addActivity = (activity: Omit<Activity, "id">) => {
    const newActivity = { ...activity, id: `a${Date.now()}` };
    setActivities((prev) => [...prev, newActivity]);
  };

  const updateActivityStatus = (id: string, status: Activity["status"]) => {
    setActivities((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  };

  return (
    <CRMContext.Provider value={{ activities, leads, users, currentUser, addActivity, updateActivityStatus }}>
      {children}
    </CRMContext.Provider>
  );
}

export function useCRM() {
  const context = useContext(CRMContext);
  if (context === undefined) {
    throw new Error("useCRM must be used within a CRMProvider");
  }
  return context;
}
