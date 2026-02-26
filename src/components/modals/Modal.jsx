import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-2xl" }) {
    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                {/* Backdrop */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                />

                {/* Modal Content */}
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className={`relative w-full ${maxWidth} bg-[var(--color-hud-panel)] border border-[var(--theme-base)] shadow-[0_0_30px_var(--theme-glow)] overflow-hidden flex flex-col max-h-[90vh]`}
                >
                    {/* Cyberpunk corner cuts via border accents */}
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[var(--theme-light)] pointer-events-none"></div>
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[var(--theme-light)] pointer-events-none"></div>

                    {/* Header */}
                    <div className="flex items-center justify-between p-4 border-b border-[var(--theme-dark)]/50 bg-black/40">
                        <h2 className="text-xl font-bold tracking-widest text-[var(--theme-light)] uppercase flex items-center gap-3">
                            <span className="w-2 h-2 bg-[var(--theme-base)] shadow-[0_0_5px_var(--theme-glow)]"></span>
                            {title}
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-1 hover:bg-[var(--theme-dark)]/30 rounded text-gray-400 hover:text-[var(--theme-light)] transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-6 overflow-y-auto custom-scrollbar flex-1 relative">
                        {children}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
