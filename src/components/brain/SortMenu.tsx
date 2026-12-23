import { ArrowUpDown, Check } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { SORTS, type Sort } from './sort';

interface SortMenuProps {
  value: Sort;
  onChange: (sort: Sort) => void;
  /** A search is on. Its results are in the order of how well they answer it, so there is nothing to choose. */
  searching?: boolean;
}

/** What order the saves are in. On a phone the button is its icon alone. */
export function SortMenu({ value, onChange, searching = false }: SortMenuProps) {
  const now = searching ? 'Best match' : SORTS.find((sort) => sort.id === value)!.label;
  return (
    // Not modal: the page under an open menu still scrolls, and keeps its scrollbar
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        data-slot="sort-trigger"
        disabled={searching}
        aria-label={`Sort: ${now}`}
        title={`Sort: ${now}`}
        className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-earth/5 bg-[#957e5e]/5 px-2.5 text-[13px] font-medium text-[#4a3f35]/80 outline-none transition-colors duration-200 enabled:hover:bg-[#957e5e]/10 enabled:hover:text-[#4a3f35] focus-visible:ring-2 focus-visible:ring-[#957e5e]/50 disabled:text-[#4a3f35]/50 data-[state=open]:bg-[#957e5e]/10 sm:px-3"
      >
        <ArrowUpDown className="size-3.5 text-[#957e5e]" />
        <span className="hidden whitespace-nowrap sm:inline">{now}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="min-w-[200px] rounded-xl border-[#957e5e]/20 bg-[#fcfaf8] p-1.5 text-[#4a3f35] shadow-[0_18px_40px_-16px_rgba(60,45,30,0.4)]">
        <Menu.RadioGroup value={value} onValueChange={(next) => onChange(next as Sort)}>
          {SORTS.map((sort) => (
            <Menu.RadioItem
              key={sort.id}
              value={sort.id}
              data-slot="sort-option"
              data-sound="select"
              className="flex cursor-pointer select-none items-center justify-between gap-4 rounded-lg px-2.5 py-2 text-sm outline-none transition-colors duration-100 data-[highlighted]:bg-[#957e5e]/10 data-[state=checked]:font-medium"
            >
              <span>
                {sort.label}
                {'hint' in sort && <small className="block text-xs font-normal text-[#4a3f35]/55">{sort.hint}</small>}
              </span>
              <Menu.ItemIndicator><Check className="size-4 text-[#957e5e]" /></Menu.ItemIndicator>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
