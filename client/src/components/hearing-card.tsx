import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, MapPin, User, FileText, MoreVertical } from "lucide-react";
import { formatDate, getRelativeTime, getDaysUntil, cn } from "@/lib/utils";
import type { HearingWithCase } from "@shared/schema";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HearingCardProps {
  hearing: HearingWithCase;
  onEdit?: () => void;
  onAddNotes?: () => void;
  onViewCase?: () => void;
  compact?: boolean;
}

export function HearingCard({ hearing, onEdit, onAddNotes, onViewCase, compact }: HearingCardProps) {
  const daysUntil = getDaysUntil(hearing.hearingDate);
  const isUrgent = daysUntil >= 0 && daysUntil <= 2;
  const isPast = daysUntil < 0;

  return (
    <Card 
      className={cn(
        "hover-elevate transition-all",
        isUrgent && !isPast && "border-l-4 border-l-amber-500",
        isPast && hearing.isCompleted && "opacity-75"
      )}
      data-testid={`card-hearing-${hearing.id}`}
    >
      <CardContent className={cn("p-4", compact && "p-3")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge 
                variant="secondary" 
                className={cn(
                  "text-xs",
                  isUrgent && !isPast && "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
                  isPast && "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                )}
              >
                {getRelativeTime(hearing.hearingDate)}
              </Badge>
              {hearing.isCompleted && (
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-xs">
                  Completed
                </Badge>
              )}
            </div>

            {hearing.case && (
              <p className="font-medium mt-2 truncate" title={hearing.case.title}>
                {hearing.case.caseNumber} - {hearing.case.title}
              </p>
            )}

            <div className="flex flex-col gap-1 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{formatDate(hearing.hearingDate)}</span>
                {hearing.courtRoom && (
                  <>
                    <span className="text-muted-foreground/50">|</span>
                    <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                    <span>{hearing.courtRoom}</span>
                  </>
                )}
              </div>
              {hearing.judgeName && (
                <div className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>Judge {hearing.judgeName}</span>
                </div>
              )}
              {hearing.purpose && !compact && (
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                  <span className="truncate">{hearing.purpose}</span>
                </div>
              )}
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" data-testid={`button-hearing-menu-${hearing.id}`}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {onViewCase && (
                <DropdownMenuItem onClick={onViewCase}>
                  View Case
                </DropdownMenuItem>
              )}
              {onEdit && (
                <DropdownMenuItem onClick={onEdit}>
                  Edit Hearing
                </DropdownMenuItem>
              )}
              {onAddNotes && (
                <DropdownMenuItem onClick={onAddNotes}>
                  Add Notes
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
