"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chipActive, chipBase, toggleSet } from "./chips";
import { ResetButton } from "./FilterRow";

const SEARCHABLE_FILTER_BLUR_DELAY_MS = 200;

/**
 * Reusable searchable filter dropdown for multi-select filtering.
 * Features case-insensitive search, keyboard support (Escape), and accessible dropdown.
 * Memoized for performance since it receives many props and renders frequently.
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
  dropdownId,
}: {
  labelId: string;
  label: string;
  placeholder: string;
  items: string[];
  selected?: Set<string>;
  onItemsChange?: (v: Set<string>) => void;
  notFoundMessage: string;
  resetLabel: string;
  dropdownId: string;
}) {
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const searchTextRef = useRef("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dropdownButtonsRef = useRef(new Map<number, HTMLButtonElement>());

  // Clear blur timeout on unmount
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  // Keep searchTextRef in sync with searchText state for use in callbacks
  useEffect(() => {
    searchTextRef.current = searchText;
  }, [searchText]);

  const filteredItems = useMemo(
    () => items.filter((item) => item.toLowerCase().includes(searchText.toLowerCase())),
    [items, searchText],
  );

  const hasActive = !!selected?.size;
  const selectedList = useMemo(() => Array.from(selected ?? []), [selected]);
  const availableItems = useMemo(
    () => filteredItems.filter((item) => !selected?.has(item)),
    [filteredItems, selected],
  );
  const isDropdownVisible = showDropdown && searchText;

  // Clear button refs when available items change
  useEffect(() => {
    dropdownButtonsRef.current.clear();
  }, [availableItems]);

  const handleSearchChange = useCallback((value: string) => {
    setSearchText(value);
    setShowDropdown(value.length > 0);
    setFocusedIndex(-1);
  }, []);

  const handleItemSelect = useCallback(
    (item: string) => {
      onItemsChange?.(toggleSet(selected, item));
      setSearchText("");
      setShowDropdown(false);
      inputRef.current?.blur();
    },
    [selected, onItemsChange],
  );

  const handleReset = useCallback(() => {
    onItemsChange?.(new Set());
    setSearchText("");
    setShowDropdown(false);
  }, [onItemsChange]);

  const handleInputFocus = useCallback(() => {
    // Use ref to check current search text without creating dependency on searchText
    // This prevents callback recreation on every keystroke
    if (searchTextRef.current.length > 0) {
      setShowDropdown(true);
    }
  }, []);

  const handleInputBlur = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    const relatedTarget = e.relatedTarget as HTMLElement;
    // If focus is moving to a dropdown option, keep dropdown open for keyboard navigation
    if (relatedTarget?.getAttribute('role') === 'option') {
      return;
    }
    
    // Otherwise close dropdown with delay (allows time to click items with mouse)
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
    }
    blurTimeoutRef.current = setTimeout(
      () => setShowDropdown(false),
      SEARCHABLE_FILTER_BLUR_DELAY_MS,
    );
  }, []);

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setShowDropdown(false);
      setSearchText("");
      setFocusedIndex(-1);
      return;
    }

    // Keyboard navigation for listbox
    if (!isDropdownVisible) {
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocusedIndex((prev) => {
        const newIndex = prev + 1;
        if (newIndex < availableItems.length) {
          setTimeout(() => {
            dropdownButtonsRef.current.get(newIndex)?.focus();
          }, 0);
          return newIndex;
        }
        return prev;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocusedIndex((prev) => {
        if (prev > 0) {
          const newIndex = prev - 1;
          setTimeout(() => {
            dropdownButtonsRef.current.get(newIndex)?.focus();
          }, 0);
          return newIndex;
        } else if (prev === 0) {
          // Move focus back to input
          const inputElement = e.currentTarget as HTMLInputElement;
          inputElement.focus();
          return -1;
        }
        return prev;
      });
    } else if (e.key === "Enter" && focusedIndex >= 0) {
      e.preventDefault();
      // The list can shrink while an item is highlighted; never select a missing item.
      const item = availableItems[focusedIndex];
      if (item !== undefined) { handleItemSelect(item); }
      setFocusedIndex(-1);
    } else if (e.key === "Home") {
      e.preventDefault();
      setFocusedIndex(0);
      setTimeout(() => {
        dropdownButtonsRef.current.get(0)?.focus();
      }, 0);
    } else if (e.key === "End") {
      e.preventDefault();
      const lastIndex = availableItems.length - 1;
      setFocusedIndex(lastIndex);
      setTimeout(() => {
        dropdownButtonsRef.current.get(lastIndex)?.focus();
      }, 0);
    }
  }, [isDropdownVisible, availableItems, focusedIndex, handleItemSelect]);

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-y-1.5 gap-x-4 items-start"
    >
      <div className="flex items-center gap-1.5 sm:pt-1">
        <span
          id={labelId}
          className="text-[11px] font-semibold uppercase tracking-wider text-gray-600 shrink-0"
        >
          {label}
        </span>
        <ResetButton
          label={resetLabel}
          onReset={handleReset}
          visible={hasActive}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={searchText}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleInputKeyDown}
            className="w-full sm:max-w-sm px-3 py-2 bg-gray-100 rounded-md text-base sm:text-sm placeholder:text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isDropdownVisible ? "true" : "false"}
            aria-haspopup="listbox"
            aria-labelledby={labelId}
            aria-controls={dropdownId}
          />

          {isDropdownVisible && (
            <div
              id={dropdownId}
              role="listbox"
              className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-md shadow-md z-20 max-h-48 overflow-y-auto"
            >
              {availableItems.length > 0 ? (
                availableItems.map((item, idx) => (
                  <button
                    key={item}
                    ref={(el) => {
                      if (el) {
                        dropdownButtonsRef.current.set(idx, el);
                      }
                    }}
                    type="button"
                    role="option"
                    aria-selected={selected?.has(item) ?? false}
                    onFocus={() => setFocusedIndex(idx)}
                    onClick={() => handleItemSelect(item)}
                    onMouseDown={(e) => e.preventDefault()}
                    className={`w-full text-left px-3 py-2 text-sm border-b border-gray-100 last:border-b-0 cursor-pointer transition-colors ${
                      focusedIndex === idx ? "bg-blue-100" : "hover:bg-blue-50"
                    } text-gray-700`}
                  >
                    {item}
                  </button>
                ))
              ) : (
                <div role="status" className="px-3 py-2 text-sm text-gray-500 italic">
                  {notFoundMessage}
                </div>
              )}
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
                aria-label={`${item} entfernen`}
                onClick={() => handleItemSelect(item)}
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
