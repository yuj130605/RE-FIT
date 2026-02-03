import { useRef, useEffect } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";

interface ScrollPickerProps {
    items: (string | number)[];
    value: string | number;
    onChange: (value: any) => void;
    className?: string;
}

export default function ScrollPicker({
    items,
    value,
    onChange,
    className = "",
}: ScrollPickerProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const lastValueRef = useRef(value);
    const itemHeight = 44; // iOS standard-ish height

    // Sync scroll position with value
    useEffect(() => {
        if (scrollRef.current && value !== lastValueRef.current) {
            const index = items.indexOf(value);
            if (index !== -1) {
                scrollRef.current.scrollTop = index * itemHeight;
                lastValueRef.current = value;
            }
        }
    }, [value, items]);

    // Initial scroll sync
    useEffect(() => {
        if (scrollRef.current) {
            const index = items.indexOf(value);
            if (index !== -1) {
                scrollRef.current.scrollTop = index * itemHeight;
            }
        }
    }, []);

    const handleScroll = () => {
        if (!scrollRef.current) return;

        const scrollContainer = scrollRef.current;

        const onScrollEnd = () => {
            const scrollTop = scrollContainer.scrollTop;
            const index = Math.round(scrollTop / itemHeight);
            const newValue = items[index];

            if (newValue !== undefined && newValue !== value) {
                lastValueRef.current = newValue;
                onChange(newValue);

                // Auto-snap
                scrollContainer.scrollTo({
                    top: index * itemHeight,
                    behavior: "smooth",
                });
            }
        };

        const timeoutId = (scrollContainer as any)._scrollTimeout;
        if (timeoutId) clearTimeout(timeoutId);
        (scrollContainer as any)._scrollTimeout = setTimeout(onScrollEnd, 100);
    };

    const handleIncrement = () => {
        const currentIndex = items.indexOf(value);
        const nextIndex = (currentIndex + 1) % items.length;
        onChange(items[nextIndex]);
    };

    const handleDecrement = () => {
        const currentIndex = items.indexOf(value);
        const prevIndex = (currentIndex - 1 + items.length) % items.length;
        onChange(items[prevIndex]);
    };

    return (
        <div className={`flex flex-col items-center select-none ${className}`}>
            {/* Minimal Arrow Above */}
            <button
                type="button"
                onClick={handleDecrement}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors active:scale-90"
            >
                <ChevronUp size={20} strokeWidth={2.5} />
            </button>

            {/* Picker Content */}
            <div className="relative h-[132px] w-full overflow-hidden flex flex-col items-center">
                <div
                    ref={scrollRef}
                    className="overflow-y-scroll h-full w-full snap-y snap-mandatory scrollbar-hide py-[44px]"
                    onScroll={handleScroll}
                >
                    {items.map((item, i) => {
                        const isSelected = value === item;
                        return (
                            <div
                                key={i}
                                className={`h-[44px] flex items-center justify-center snap-center transition-all duration-200 ${isSelected
                                    ? "text-gray-900 font-bold text-xl"
                                    : "text-gray-300 font-semibold text-lg opacity-40"
                                    }`}
                            >
                                {typeof item === "number"
                                    ? item.toString().padStart(2, "0")
                                    : item}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Minimal Arrow Below */}
            <button
                type="button"
                onClick={handleIncrement}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors active:scale-90"
            >
                <ChevronDown size={20} strokeWidth={2.5} />
            </button>
        </div>
    );
}
