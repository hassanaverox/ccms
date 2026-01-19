import { Badge } from "@/components/ui/badge";
import { cn, getStatusColor, getPriorityColor, getLitigationStatusColor } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  type?: "case" | "priority" | "litigation";
  className?: string;
}

export function StatusBadge({ status, type = "case", className }: StatusBadgeProps) {
  const getColor = () => {
    switch (type) {
      case "priority":
        return getPriorityColor(status);
      case "litigation":
        return getLitigationStatusColor(status);
      default:
        return getStatusColor(status);
    }
  };

  const formatLabel = (s: string) => {
    return s.split("_").map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(" ");
  };

  return (
    <Badge 
      variant="secondary" 
      className={cn("font-medium text-xs", getColor(), className)}
      data-testid={`badge-status-${status}`}
    >
      {formatLabel(status)}
    </Badge>
  );
}
