import { useEffect, useMemo, useRef, useState } from "react";

function SearchablePicker({
    items = [],
    value = "",
    onChange,
    getId = (item) => item._id,
    getLabel = (item) => String(item.name || ""),
    getSearchText = (item) => getLabel(item),
    placeholder = "Search or choose an item",
    required = false,
    className = "",
}) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    const selectedItem = useMemo(
        () => items.find((item) => String(getId(item)) === String(value)),
        [items, getId, value]
    );

    useEffect(() => {
        if (selectedItem) setQuery(getLabel(selectedItem));
        else if (!value) setQuery("");
    }, [selectedItem, value, getLabel]);

    useEffect(() => {
        const closeOnOutsideClick = (event) => {
            if (!containerRef.current?.contains(event.target)) setOpen(false);
        };
        document.addEventListener("mousedown", closeOnOutsideClick);
        return () => document.removeEventListener("mousedown", closeOnOutsideClick);
    }, []);

    const filteredItems = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return items;
        return items.filter((item) =>
            String(getSearchText(item)).toLowerCase().includes(needle)
        );
    }, [items, query, getSearchText]);

    const chooseItem = (item) => {
        onChange?.(getId(item));
        setQuery(getLabel(item));
        setOpen(false);
    };

    return (
        <div ref={containerRef} className={`relative ${className}`}>
            <input
                type="text"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                    onChange?.("");
                }}
                onFocus={() => setOpen(true)}
                placeholder={placeholder}
                required={required && !value}
                autoComplete="off"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-400"
            />
            {open && (
                <div className="absolute z-50 mt-2 max-h-72 w-full overflow-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
                    {filteredItems.length ? filteredItems.map((item) => (
                        <button
                            type="button"
                            key={getId(item)}
                            onClick={() => chooseItem(item)}
                            className="block w-full border-b border-white/5 px-4 py-3 text-left text-sm text-white last:border-0 hover:bg-cyan-500/10"
                        >
                            {getLabel(item)}
                        </button>
                    )) : (
                        <p className="px-4 py-3 text-sm text-slate-400">No matching item found</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default SearchablePicker;
