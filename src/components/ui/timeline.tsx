import React from "react";
import { cn } from "@/lib/utils";

interface TimelineProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function Timeline({ children, className, ...props }: TimelineProps) {
  return (
    <div className={cn("relative border-l border-muted pl-6 ml-3 space-y-6", className)} {...props}>
      {children}
    </div>
  );
}

interface TimelineItemProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export function TimelineItem({ icon, children, className, ...props }: TimelineItemProps) {
  return (
    <div className={cn("relative", className)} {...props}>
      <div className="absolute -left-[39px] h-8 w-8 rounded-full bg-background border flex items-center justify-center text-muted-foreground shadow-sm">
        {icon}
      </div>
      <div>{children}</div>
    </div>
  );
}
