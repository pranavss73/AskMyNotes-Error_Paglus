import { useState } from 'react';
import { MessageSquare, FileText, BookOpen, MoreVertical, Edit2, Share2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SubjectCard({ subject, onDelete, onOpenModal }) {
    const [showOptions, setShowOptions] = useState(false);

    // Corner button component
    const CornerButton = ({ icon: Icon, position, onClick, delay }) => {
        const posClasses = {
            'top-left': 'top-2 left-2',
            'top-right': 'top-2 right-2',
            'bottom-left': 'bottom-2 left-2',
            'bottom-right': 'bottom-2 right-2'
        };

        return (
            <motion.button
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay, type: "spring" }}
                onClick={(e) => {
                    e.stopPropagation();
                    onClick();
                }}
                className={`absolute ${posClasses[position]} z-20 w-10 h-10 flex items-center justify-center rounded-sm bg-black/60 border border-[var(--theme-dark)] hover:border-[var(--theme-light)] hover:bg-[var(--theme-dark)]/30 transition-all text-[var(--theme-light)]`}
            >
                <span className="absolute inset-0 shadow-[0_0_10px_var(--theme-glow)] opacity-0 hover:opacity-100 transition-opacity"></span>
                <Icon className="w-5 h-5 filter drop-shadow-[0_0_3px_currentColor]" />
            </motion.button>
        );
    };

    return (
        <div className="w-full aspect-square relative group">
            {/* Outer Glow */}
            <div className="absolute inset-0 bg-gradient-to-tr from-[var(--theme-dark)] to-transparent opacity-10 group-hover:opacity-30 blur-xl transition-opacity duration-500"></div>

            {/* Target Box */}
            <div className="absolute inset-2 hud-panel-angled flex flex-col items-center justify-center border-[2px] border-[var(--theme-base)]/30 group-hover:border-[var(--theme-light)]/80 transition-colors duration-300">
                <div className="hud-angled-border hidden group-hover:block opacity-50"></div>

                {/* Subject Title */}
                <h3 className="text-3xl md:text-4xl font-bold tracking-widest uppercase text-glow z-10 text-center px-4 break-words">
                    {subject.name}
                </h3>

                {/* Decorative lines */}
                <div className="w-1/2 h-px bg-[var(--theme-base)] mt-4 opacity-50 group-hover:opacity-100 shadow-[0_0_10px_var(--theme-glow)]"></div>
                <div className="w-1/4 h-px bg-[var(--theme-light)] mt-1 opacity-20 group-hover:opacity-80"></div>

                {/* 4 Corner Buttons tied to modals */}
                <CornerButton icon={MessageSquare} position="top-left" delay={0.1} onClick={() => onOpenModal('chat', subject)} />
                <CornerButton icon={MoreVertical} position="top-right" delay={0.2} onClick={() => setShowOptions(!showOptions)} />
                <CornerButton icon={BookOpen} position="bottom-left" delay={0.3} onClick={() => onOpenModal('syllabus', subject)} />
                <CornerButton icon={FileText} position="bottom-right" delay={0.4} onClick={() => onOpenModal('notes', subject)} />

                {/* More Options Dropdown Panel */}
                <AnimatePresence>
                    {showOptions && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-14 right-2 z-30 bg-black/90 border border-[var(--theme-dark)] rounded p-2 flex flex-col gap-2 shadow-[0_0_15px_var(--theme-glow)] min-w-[120px]"
                        >
                            <button className="flex items-center gap-2 p-2 hover:bg-[var(--theme-dark)]/30 w-full text-left text-sm text-[var(--theme-light)] transition-colors">
                                <Edit2 className="w-4 h-4" /> Edit
                            </button>
                            <button className="flex items-center gap-2 p-2 hover:bg-[var(--theme-dark)]/30 w-full text-left text-sm text-[var(--theme-light)] transition-colors">
                                <Share2 className="w-4 h-4" /> Share
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete();
                                }}
                                className="flex items-center gap-2 p-2 hover:bg-red-900/50 text-red-400 w-full text-left text-sm transition-colors border-t border-red-900/30 mt-1 pt-3"
                            >
                                <Trash2 className="w-4 h-4" /> Delete
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Decorative Ornaments */}
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[var(--theme-light)] pointer-events-none"></div>
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[var(--theme-light)] pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[var(--theme-light)] pointer-events-none"></div>
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[var(--theme-light)] pointer-events-none"></div>
        </div>
    );
}
