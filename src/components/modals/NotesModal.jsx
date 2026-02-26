import Modal from './Modal';
import { PenTool, Plus } from 'lucide-react';

export default function NotesModal({ isOpen, onClose, subject }) {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Notes Archive // ${subject?.name || 'Unknown'}`}>
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl tracking-widest text-[var(--theme-light)] uppercase flex items-center gap-2">
                    <PenTool className="w-5 h-5 text-glow" /> Index
                </h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-[var(--theme-dark)]/40 border border-[var(--theme-dark)] hover:bg-[var(--theme-dark)]/80 hover:border-[var(--theme-light)] transition-all uppercase tracking-wider text-xs font-bold text-white group shadow-[0_0_10px_var(--theme-glow)]">
                    <Plus className="w-4 h-4 text-[var(--theme-light)] group-hover:rotate-90 transition-transform" />
                    New Entry
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Placeholder Notes Cards */}
                {[1, 2, 3].map((item) => (
                    <div key={item} className="hud-panel p-4 group hover:bg-[var(--theme-dark)]/10 transition-colors cursor-pointer w-full">
                        <h4 className="text-[var(--theme-light)] group-hover:text-white font-bold mb-2 uppercase tracking-wide">
                            Module {item}: Introduction
                        </h4>
                        <p className="text-sm text-gray-400 font-mono line-clamp-3">
                            Standard study material extraction. Key data points emphasize foundational concepts necessary for advanced analysis later in the curriculum.
                        </p>
                        <div className="mt-4 flex justify-between items-center border-t border-[var(--theme-dark)] pt-2 text-xs text-[var(--theme-dark)] font-mono">
                            <span>Date: 2026-02-26</span>
                            <span className="group-hover:text-[var(--theme-light)] transition-colors">Access &gt;&gt;</span>
                        </div>
                    </div>
                ))}
            </div>
        </Modal>
    );
}
