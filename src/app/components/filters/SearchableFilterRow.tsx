"use client";

import { useMessages } from "@/app/components/LocaleProvider";
import type { KeyboardEvent } from "react";
import { memo, useEffect, useId, useMemo, useState } from "react";
import { chipActive, chipBase, toggleSet } from "./chips";
import { ResetButton } from "./FilterRow";

/**
 * Searchable multi-select filter: a text input with a list of matching items.
 *
 * Follows the WAI-ARIA combobox pattern with aria-activedescendant: focus always
 * stays in the input, and the arrow keys only move a highlight through the options.
 * Enter selects the highlighted option, Escape clears the search, and the list closes
 * when focus leaves the input. Options are pressed with the mouse without taking
 * focus (mousedown is prevented), so a click doesn't blur the input either.
 */
export const SearchableFilterRow = memo(function SearchableFilterRow({
  labelId,
  label,
  placeholder,
  items,
  selected,
  onItemsChange,
  notFoundMessage,
  resetLabel,
}: {
  labelId: string;
  label: string;
  placeholder: string;
  items: string[];
  selected?: Set<string>;
  onItemsChange?: (v: Set<string>) => void;
  notFoundMessage: string;
  resetLabel: string;
}) {
  const [searchText, setSearchText] = useState("");
  const [open, setOpen] = useState(false);
  // Index into availableItems of the highlighted option, or -1 for none.
  const [activeIndex, setActiveIndex] = useState(-1);
  const listboxId = useId();
  const optionIdPrefix = useId();
  const m = useMessages();
  const optionId = (index: number) => `${optionIdPrefix}-${index}`;

  const availableItems = useMemo(() => {
    const query = searchText.toLowerCase();
    return items.filter((item) => item.toLowerCase().includes(query) && !selected?.has(item));
  }, [items, searchText, selected]);
  const selectedList = useMemo(() => Array.from(selected ?? []), [selected]);

  const isListVisible = open && searchText.length > 0;
  const hasOptions = availableItems.length > 0;
  // The list can shrink while an option is highlighted (other filters changed).
  const activeItem = isListVisible ? availableItems[activeIndex] : undefined;

  // Keep the highlighted option visible when the list scrolls.
  useEffect(() => {
    if (activeIndex < 0) {
      return;
    }
    document.getElementById(`${optionIdPrefix}-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, optionIdPrefix]);

  const closeList = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const selectItem = (item: string) => {
    onItemsChange?.(toggleSet(selected, item));
    setSearchText("");
    closeList();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "Escape":
        if (searchText || open) {
          e.preventDefault();
          setSearchText("");
          closeList();
        }
        break;
      case "ArrowDown":
        if (!searchText) {
          return;
        }
        e.preventDefault();
        setOpen(true);
        setActiveIndex((i) => Math.min(i + 1, availableItems.length - 1));
        break;
      case "ArrowUp":
        if (!isListVisible) {
          return;
        }
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, -1));
        break;
      case "Home":
      case "End":
        // Only while an option is highlighted; otherwise Home/End move the caret.
        if (activeIndex < 0 || !hasOptions) {
          return;
        }
        e.preventDefault();
        setActiveIndex(e.key === "Home" ? 0 : availableItems.length - 1);
        break;
      case "Enter":
        if (!activeItem) {
          return;
        }
        e.preventDefault();
        selectItem(activeItem);
        break;
      default:
        break;
    }
  };

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-y-1.5 gap-x-4 items-start"
    >
      <div className="flex items-center gap-1.5 sm:pt-1">
        <span id={labelId} className="text-[13px] font-semibold text-rock-700 shrink-0">
          {label}
        </span>
        <ResetButton
          label={resetLabel}
          onReset={() => {
            onItemsChange?.(new Set());
            setSearchText("");
            closeList();
          }}
          visible={!!selected?.size}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="relative">
          <input
            type="text"
            placeholder={placeholder}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setOpen(e.target.value.length > 0);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              if (searchText) {
                setOpen(true);
              }
            }}
            onBlur={closeList}
            onKeyDown={handleKeyDown}
            className="w-full sm:max-w-sm px-3 py-2 bg-rock-100 rounded-md text-base sm:text-sm placeholder:text-sm placeholder:text-rock-500 focus:outline-none focus:ring-2 focus:ring-glacier-500 focus:bg-surface transition-colors"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isListVisible && hasOptions}
            aria-controls={isListVisible && hasOptions ? listboxId : undefined}
            aria-activedescendant={activeItem !== undefined ? optionId(activeIndex) : undefined}
            aria-labelledby={labelId}
          />

          {isListVisible && hasOptions && (
            <div
              id={listboxId}
              role="listbox"
              aria-labelledby={labelId}
              className="absolute top-full left-0 right-0 mt-1 bg-surface border border-rock-300 rounded-md shadow-md z-20 max-h-48 overflow-y-auto"
            >
              {availableItems.map((item, idx) => (
                // Keyboard use goes through the combobox input (aria-activedescendant),
                // so the options themselves are not focusable and handle only the mouse.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <div
                  key={item}
                  id={optionId(idx)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={idx === activeIndex}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectItem(item)}
                  className={`px-3 py-2 text-sm border-b border-rock-100 last:border-b-0 cursor-pointer transition-colors text-rock-700 ${
                    idx === activeIndex ? "bg-glacier-100" : "hover:bg-glacier-50"
                  }`}
                >
                  {item}
                </div>
              ))}
            </div>
          )}
          {isListVisible && !hasOptions && (
            <div
              role="status"
              className="absolute top-full left-0 right-0 mt-1 bg-surface border border-rock-300 rounded-md shadow-md z-20 px-3 py-2 text-sm text-rock-500 italic"
            >
              {notFoundMessage}
            </div>
          )}
        </div>

        {selectedList.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto whitespace-nowrap px-1 py-1 hide-scrollbar scrollable-chips sm:flex-wrap sm:overflow-visible sm:whitespace-normal">
            {selectedList.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={true}
                aria-label={m.filters.remove(item)}
                onClick={() => onItemsChange?.(toggleSet(selected, item))}
                className={`${chipBase} ${chipActive}`}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
