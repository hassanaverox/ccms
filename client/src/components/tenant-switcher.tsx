import { useState } from "react";
import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { Tenant } from "@shared/schema";

interface TenantSwitcherProps {
  tenants: Tenant[];
  currentTenant: Tenant | null;
  onSelect: (tenant: Tenant) => void;
  collapsed?: boolean;
}

export function TenantSwitcher({ tenants, currentTenant, onSelect, collapsed }: TenantSwitcherProps) {
  const [open, setOpen] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (collapsed) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            data-testid="button-tenant-switcher-collapsed"
          >
            <Building2 className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-0" align="start" side="right">
          <Command>
            <CommandInput placeholder="Search bank..." />
            <CommandList>
              <CommandEmpty>No bank found.</CommandEmpty>
              <CommandGroup heading="Banks">
                {tenants.map((tenant) => (
                  <CommandItem
                    key={tenant.id}
                    onSelect={() => {
                      onSelect(tenant);
                      setOpen(false);
                    }}
                    className="cursor-pointer"
                    data-testid={`tenant-option-${tenant.id}`}
                  >
                    <Avatar className="h-6 w-6 mr-2">
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {getInitials(tenant.shortName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex-1 truncate">{tenant.name}</span>
                    {currentTenant?.id === tenant.id && (
                      <Check className="h-4 w-4 text-primary" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between px-2 h-auto py-2"
          data-testid="button-tenant-switcher"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-8 w-8 flex-shrink-0">
              <AvatarFallback className="text-xs bg-primary/10 text-primary">
                {currentTenant ? getInitials(currentTenant.shortName) : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="text-left min-w-0">
              <p className="text-sm font-medium truncate">
                {currentTenant?.shortName || "Select Bank"}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {currentTenant?.name || "Choose organization"}
              </p>
            </div>
          </div>
          <ChevronsUpDown className="h-4 w-4 opacity-50 flex-shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Search bank..." />
          <CommandList>
            <CommandEmpty>No bank found.</CommandEmpty>
            <CommandGroup heading="Banks">
              {tenants.map((tenant) => (
                <CommandItem
                  key={tenant.id}
                  onSelect={() => {
                    onSelect(tenant);
                    setOpen(false);
                  }}
                  className="cursor-pointer"
                  data-testid={`tenant-option-${tenant.id}`}
                >
                  <Avatar className="h-6 w-6 mr-2">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getInitials(tenant.shortName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex-1 truncate">{tenant.name}</span>
                  {currentTenant?.id === tenant.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
