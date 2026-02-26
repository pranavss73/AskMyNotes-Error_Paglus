import { User, Gamepad2, Sparkles, LogOut, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { useState, useRef, useEffect } from 'react';

export default function Header({ studyMode, setStudyMode, user }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out: ", error);
        }
    };
    return (
        <header className="w-full flex justify-between items-center p-6 bg-black/40 backdrop-blur-md border-b border-[var(--theme-dark)] shadow-[0_4px_20px_var(--theme-glow)]">
            {/* Profile Button - Top Left */}
            <div className="relative" ref={dropdownRef}>
                <div
                    className="flex items-center gap-3 cursor-pointer group"
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                >
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="hud-button rounded-full w-12 h-12 flex items-center justify-center p-0 overflow-hidden relative"
                    >
                        <div className="absolute inset-0 rounded-full border border-[var(--theme-base)] opacity-50"></div>
                        <User className="w-6 h-6 text-[var(--theme-base)] group-hover:text-[var(--theme-light)] transition-colors filter drop-shadow-[0_0_8px_var(--theme-glow)]" />
                    </motion.button>
                    {user && (
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-300 ${isProfileOpen ? 'rotate-180 text-[var(--theme-light)]' : ''}`} />
                    )}
                </div>

                <AnimatePresence>
                    {isProfileOpen && user && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 mt-4 w-64 bg-black/90 backdrop-blur-xl border border-[var(--theme-base)]/50 shadow-[0_0_20px_var(--theme-glow)] z-50 overflow-hidden"
                        >
                            <div className="p-4 border-b border-[var(--theme-dark)]/50">
                                <p className="text-xs text-gray-400 font-mono uppercase tracking-widest mb-1">Active Neural Link</p>
                                <p className="text-sm font-mono text-[var(--theme-light)] font-bold truncate">{user.email}</p>
                            </div>
                            <div className="p-2">
                                <button
                                    onClick={handleLogout}
                                    className="w-full text-left px-4 py-3 text-sm font-mono uppercase tracking-widest text-red-400 hover:bg-red-900/20 hover:text-red-300 flex items-center gap-3 transition-colors group"
                                >
                                    <LogOut className="w-4 h-4 group-hover:drop-shadow-[0_0_8px_rgba(248,113,113,0.8)]" />
                                    Disconnect Sequence
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Title / Logo */}
            <div className="flex flex-col items-center">
                <h1 className="text-2xl md:text-3xl font-bold tracking-widest text-glow flex items-center gap-3">
                    ASK MY NOTES
                </h1>
                <div className="h-px w-24 bg-gradient-to-r from-transparent via-[var(--theme-base)] to-transparent mt-1"></div>
            </div>

            {/* Study Mode Toggle - Top Right */}
            <div className="flex flex-col items-center gap-2">
                <span className="text-xs uppercase tracking-widest text-[var(--theme-light)] font-bold opacity-80">
                    Study Mode
                </span>
                <button
                    onClick={() => setStudyMode(!studyMode)}
                    className="relative w-16 h-8 rounded-full bg-black/60 border border-[var(--theme-dark)] p-1 cursor-pointer transition-all duration-300"
                >
                    {/* Neon track glow */}
                    <div className="absolute inset-0 rounded-full shadow-[inset_0_0_10px_rgba(0,0,0,0.8)] pointer-events-none"></div>

                    <motion.div
                        initial={false}
                        animate={{
                            x: studyMode ? 32 : 0,
                            backgroundColor: studyMode ? 'var(--color-study-base)' : 'var(--color-primary-base)'
                        }}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className="w-6 h-6 rounded-full flex items-center justify-center shadow-[0_0_10px_var(--theme-glow)]"
                    >
                        {studyMode ? <Sparkles className="w-3 h-3 text-white" /> : <Gamepad2 className="w-3 h-3 text-black" />}
                    </motion.div>
                </button>
            </div>
        </header>
    );
}
