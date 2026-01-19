import { useState } from "react";
import { Bell, Check, X, Calendar, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { formatDateTime, cn } from "@/lib/utils";
import type { AlertWithDetails } from "@shared/schema";

interface NotificationCenterProps {
  alerts: AlertWithDetails[];
  onMarkRead?: (id: string) => void;
  onDismiss?: (id: string) => void;
  onMarkAllRead?: () => void;
}

const alertTypeIcons = {
  hearing_reminder: Calendar,
  deadline: AlertCircle,
  custom: FileText,
};

const alertTypeColors = {
  hearing_reminder: "text-blue-600 dark:text-blue-400",
  deadline: "text-amber-600 dark:text-amber-400",
  custom: "text-muted-foreground",
};

export function NotificationCenter({ alerts, onMarkRead, onDismiss, onMarkAllRead }: NotificationCenterProps) {
  const [open, setOpen] = useState(false);
  const unreadCount = alerts.filter(a => !a.isRead && !a.isDismissed).length;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
              variant="destructive"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
          <h4 className="font-semibold">Notifications</h4>
          {unreadCount > 0 && onMarkAllRead && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onMarkAllRead}
              data-testid="button-mark-all-read"
            >
              Mark all read
            </Button>
          )}
        </div>
        
        <ScrollArea className="h-80">
          {alerts.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No notifications</p>
            </div>
          ) : (
            <div className="divide-y">
              {alerts.filter(a => !a.isDismissed).map((alert) => {
                const Icon = alertTypeIcons[alert.alertType as keyof typeof alertTypeIcons] || FileText;
                const colorClass = alertTypeColors[alert.alertType as keyof typeof alertTypeColors] || alertTypeColors.custom;
                
                return (
                  <div
                    key={alert.id}
                    className={cn(
                      "p-4 hover:bg-muted/50 transition-colors",
                      !alert.isRead && "bg-primary/5"
                    )}
                    data-testid={`notification-${alert.id}`}
                  >
                    <div className="flex gap-3">
                      <Icon className={cn("h-5 w-5 flex-shrink-0 mt-0.5", colorClass)} />
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm font-medium", !alert.isRead && "font-semibold")}>
                          {alert.title}
                        </p>
                        {alert.message && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {alert.message}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDateTime(alert.alertDate)}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        {!alert.isRead && onMarkRead && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => onMarkRead(alert.id)}
                            data-testid={`button-mark-read-${alert.id}`}
                          >
                            <Check className="h-3 w-3" />
                          </Button>
                        )}
                        {onDismiss && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => onDismiss(alert.id)}
                            data-testid={`button-dismiss-${alert.id}`}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
