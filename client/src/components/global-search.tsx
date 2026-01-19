import { useState, useEffect } from "react";
import { Search, X, FileText, Gavel, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useLocation } from "wouter";

interface SearchResult {
  id: string;
  type: "case" | "hearing" | "lawyer";
  title: string;
  subtitle: string;
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelect = (result: SearchResult) => {
    setOpen(false);
    if (result.type === "case") {
      setLocation(`/cases/${result.id}`);
    } else if (result.type === "hearing") {
      setLocation(`/calendar`);
    }
  };

  const mockResults: SearchResult[] = query.length >= 2 ? [
    { id: "1", type: "case", title: "HBL vs Muhammad Aslam", subtitle: "Case No: BC-2024-0123" },
    { id: "2", type: "case", title: "MCB Bank vs Allied Industries", subtitle: "Case No: HC-2024-0456" },
    { id: "3", type: "hearing", title: "Hearing - UBL vs Karachi Traders", subtitle: "25/01/2024 at Banking Court Karachi" },
  ] : [];

  return (
    <>
      <Button
        variant="outline"
        className="relative h-9 w-full justify-start text-sm text-muted-foreground sm:pr-12 md:w-64 lg:w-80"
        onClick={() => setOpen(true)}
        data-testid="button-global-search"
      >
        <Search className="mr-2 h-4 w-4" />
        <span className="hidden lg:inline-flex">Search cases, hearings...</span>
        <span className="inline-flex lg:hidden">Search...</span>
        <kbd className="pointer-events-none absolute right-1.5 top-1.5 hidden h-6 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-xs font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput 
          placeholder="Search cases, hearings, lawyers..." 
          value={query}
          onValueChange={setQuery}
          data-testid="input-global-search"
        />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          {mockResults.length > 0 && (
            <CommandGroup heading="Results">
              {mockResults.map((result) => (
                <CommandItem
                  key={result.id}
                  onSelect={() => handleSelect(result)}
                  className="cursor-pointer"
                  data-testid={`search-result-${result.id}`}
                >
                  {result.type === "case" && <FileText className="mr-2 h-4 w-4" />}
                  {result.type === "hearing" && <Gavel className="mr-2 h-4 w-4" />}
                  {result.type === "lawyer" && <User className="mr-2 h-4 w-4" />}
                  <div>
                    <p className="font-medium">{result.title}</p>
                    <p className="text-sm text-muted-foreground">{result.subtitle}</p>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
