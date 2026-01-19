import { formatDate, formatDateTime } from "@/lib/utils";
import { Calendar, FileText, Gavel, MessageSquare, Upload, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimelineEvent {
  id: string;
  type: "hearing" | "document" | "note" | "status_change" | "alert";
  title: string;
  description?: string;
  date: Date | string;
  user?: string;
}

interface CaseTimelineProps {
  events: TimelineEvent[];
  className?: string;
}

const eventIcons = {
  hearing: Gavel,
  document: Upload,
  note: MessageSquare,
  status_change: AlertCircle,
  alert: Calendar,
};

const eventColors = {
  hearing: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
  document: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
  note: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
  status_change: "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400",
  alert: "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

export function CaseTimeline({ events, className }: CaseTimelineProps) {
  if (events.length === 0) {
    return (
      <div className={cn("text-center py-8 text-muted-foreground", className)}>
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No timeline events yet</p>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)}>
      <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
      
      <div className="space-y-6">
        {events.map((event, index) => {
          const Icon = eventIcons[event.type];
          const colorClass = eventColors[event.type];
          
          return (
            <div key={event.id} className="relative pl-10" data-testid={`timeline-event-${event.id}`}>
              <div 
                className={cn(
                  "absolute left-0 w-8 h-8 rounded-full flex items-center justify-center",
                  colorClass
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              
              <div className="pb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-sm">{event.title}</p>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(event.date)}
                  </span>
                </div>
                {event.description && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {event.description}
                  </p>
                )}
                {event.user && (
                  <p className="text-xs text-muted-foreground mt-1">
                    by {event.user}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
