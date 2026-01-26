import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, FileText, Gavel, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

interface SearchResult {
  id: string;
  type: "case" | "hearing" | "lawyer";
  title: string;
  subtitle: string;
  caseId?: string;
}

interface SearchResponse {
  cases: SearchResult[];
  hearings: SearchResult[];
  lawyers: SearchResult[];
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [, setLocation] = useLocation();

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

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

  const { data: searchResults, isLoading } = useQuery<SearchResponse>({
    queryKey: ["/api/search", debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        return { cases: [], hearings: [], lawyers: [] };
      }
      const res = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`);
      if (!res.ok) throw new Error("Search failed");
      return res.json();
    },
    enabled: debouncedQuery.length >= 2,
  });

  const handleSelect = (result: SearchResult) => {
    setOpen(false);
    setQuery("");
    if (result.type === "case") {
      setLocation(`/cases/${result.id}`);
    } else if (result.type === "hearing") {
      setLocation(`/cases/${result.caseId || result.id}`);
    } else if (result.type === "lawyer") {
      setLocation(`/lawyers`);
    }
  };

  const allResults = [
    ...(searchResults?.cases || []),
    ...(searchResults?.hearings || []),
    ...(searchResults?.lawyers || []),
  ];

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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overflow-hidden p-0 shadow-lg">
          <Command shouldFilter={false} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5">
            <CommandInput 
              placeholder="Search cases, hearings, lawyers..." 
              value={query}
              onValueChange={setQuery}
              data-testid="input-global-search"
            />
            <CommandList>
              {isLoading && debouncedQuery.length >= 2 && (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Searching...</span>
                </div>
              )}
              {!isLoading && debouncedQuery.length >= 2 && allResults.length === 0 && (
                <CommandEmpty>No results found for "{debouncedQuery}"</CommandEmpty>
              )}
              {!isLoading && debouncedQuery.length < 2 && (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  Type at least 2 characters to search
                </div>
              )}
              {searchResults?.cases && searchResults.cases.length > 0 && (
                <CommandGroup heading="Cases">
                  {searchResults.cases.map((result) => (
                    <CommandItem
                      key={`case-${result.id}`}
                      value={`case-${result.id}`}
                      onSelect={() => handleSelect(result)}
                      className="cursor-pointer"
                      data-testid={`search-result-case-${result.id}`}
                    >
                      <FileText className="mr-2 h-4 w-4" />
                      <div>
                        <p className="font-medium">{result.title}</p>
                        <p className="text-sm text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {searchResults?.hearings && searchResults.hearings.length > 0 && (
                <CommandGroup heading="Hearings">
                  {searchResults.hearings.map((result) => (
                    <CommandItem
                      key={`hearing-${result.id}`}
                      value={`hearing-${result.id}`}
                      onSelect={() => handleSelect(result)}
                      className="cursor-pointer"
                      data-testid={`search-result-hearing-${result.id}`}
                    >
                      <Gavel className="mr-2 h-4 w-4" />
                      <div>
                        <p className="font-medium">{result.title}</p>
                        <p className="text-sm text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {searchResults?.lawyers && searchResults.lawyers.length > 0 && (
                <CommandGroup heading="Lawyers">
                  {searchResults.lawyers.map((result) => (
                    <CommandItem
                      key={`lawyer-${result.id}`}
                      value={`lawyer-${result.id}`}
                      onSelect={() => handleSelect(result)}
                      className="cursor-pointer"
                      data-testid={`search-result-lawyer-${result.id}`}
                    >
                      <User className="mr-2 h-4 w-4" />
                      <div>
                        <p className="font-medium">{result.title}</p>
                        <p className="text-sm text-muted-foreground">{result.subtitle}</p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
