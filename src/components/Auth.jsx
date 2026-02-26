import { useState } from 'react';
import { auth } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { UserPlus, LogIn, ShieldAlert } from 'lucide-react';

export default function Auth() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            console.error("Auth Error:", err);
            setError(err.message || "Authentication failed. Please check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[var(--color-hud-panel)]/80 backdrop-blur-md border border-[var(--theme-dark)] p-8 shadow-[0_0_30px_rgba(0,0,0,0.8)] relative overflow-hidden group">
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--theme-base)] to-transparent opacity-50"></div>
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--theme-base)] to-transparent opacity-50"></div>
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-transparent via-[var(--theme-base)] to-transparent opacity-50"></div>
                <div className="absolute top-0 right-0 w-1 h-full bg-gradient-to-b from-transparent via-[var(--theme-base)] to-transparent opacity-50"></div>

                <div className="text-center mb-8">
                    <h2 className="text-3xl font-light tracking-widest text-[var(--theme-light)] text-glow uppercase">
                        {isLogin ? 'SYSTEM LOGIN' : 'INITIALIZE USER'}
                    </h2>
                    <p className="text-sm text-gray-400 font-mono mt-2 tracking-wide">
                        {isLogin ? 'Authenticate to access neural pathways.' : 'Register to create your cognitive workspace.'}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                    <div>
                        <label className="block text-xs uppercase tracking-widest text-[var(--theme-base)] mb-2 font-mono">
                            User Identifier (Email)
                        </label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full bg-black/60 border border-[var(--theme-dark)] focus:border-[var(--theme-light)] focus:ring-1 focus:ring-[var(--theme-glow)] outline-none px-4 py-3 text-white font-mono placeholder:text-gray-700 transition-all shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"
                            placeholder="agent@network.local"
                        />
                    </div>

                    <div>
                        <label className="block text-xs uppercase tracking-widest text-[var(--theme-base)] mb-2 font-mono">
                            Security Key (Password)
                        </label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full bg-black/60 border border-[var(--theme-dark)] focus:border-[var(--theme-light)] focus:ring-1 focus:ring-[var(--theme-glow)] outline-none px-4 py-3 text-white font-mono placeholder:text-gray-700 transition-all shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"
                            placeholder="••••••••"
                        />
                    </div>

                    {error && (
                        <div className="flex items-start gap-2 text-red-400 bg-red-900/20 border border-red-500/50 p-3 text-sm font-mono mt-2">
                            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className={`hud-button mt-4 w-full py-4 flex items-center justify-center gap-3 border border-[var(--theme-base)] bg-[var(--theme-dark)]/20 text-[var(--theme-light)] uppercase tracking-widest font-bold shadow-[0_0_15px_var(--theme-glow)] hover:bg-[var(--theme-dark)]/40 transition-all ${loading ? 'opacity-50 cursor-not-allowed animate-pulse' : ''}`}
                    >
                        {isLogin ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                        {loading ? 'Processing...' : (isLogin ? 'Establish Connection' : 'Generate Profile')}
                    </button>
                </form>

                <div className="mt-8 text-center border-t border-[var(--theme-dark)]/50 pt-6">
                    <p className="text-gray-400 font-mono text-sm">
                        {isLogin ? 'No active profile found?' : 'Already have a designated profile?'}
                    </p>
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        className="mt-2 text-[var(--theme-base)] hover:text-[var(--theme-light)] uppercase tracking-wider text-sm font-bold transition-colors hover:underline underline-offset-4"
                    >
                        {isLogin ? 'Initiate Registration Sequence' : 'Return to Login Interface'}
                    </button>
                </div>
            </div>
        </div>
    );
}
