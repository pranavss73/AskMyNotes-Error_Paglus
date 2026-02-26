import { Plus } from 'lucide-react';

export default function EmptySlot({ onAdd, index }) {
    return (
        <button
            onClick={onAdd}
            className="w-full aspect-square hud-panel-angled flex flex-col items-center justify-center p-6 group transition-all duration-300 hover:shadow-[0_0_25px_var(--theme-glow)] hover:-translate-y-2 cursor-pointer border-dashed"
        >
            <div className="hud-angled-border opacity-50 group-hover:opacity-100 transition-opacity"></div>

            <div className="relative z-10 w-24 h-24 flex items-center justify-center mb-4">
                {/* Futuristic plus sign */}
                <div className="absolute inset-0 border-2 border-[var(--theme-dark)] rotate-45 opacity-20 group-hover:rotate-90 transition-transform duration-700"></div>
                <div className="absolute inset-2 border border-[var(--theme-base)] rotate-12 opacity-40"></div>
                <Plus className="w-16 h-16 text-[var(--theme-dark)] group-hover:text-[var(--theme-light)] transition-colors filter drop-shadow-[0_0_8px_var(--theme-glow)]" strokeWidth={1} />
            </div>

            <span className="text-xl tracking-widest uppercase font-semibold text-[var(--theme-dark)] group-hover:text-[var(--theme-light)] transition-colors">
                Add Subject
            </span>
            <span className="text-xs text-gray-500 mt-2 font-mono opacity-50">
                SLOT_{index}/3
            </span>
        </button>
    );
}
