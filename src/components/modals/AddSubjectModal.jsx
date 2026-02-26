import { useState } from 'react';
import Modal from './Modal';

export default function AddSubjectModal({ isOpen, onClose, onAdd }) {
    const [name, setName] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim()) {
            onAdd(name.trim());
            setName('');
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Initialize Subject">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div>
                    <label className="block text-sm font-mono text-[var(--theme-light)] mb-2 uppercase tracking-wider">
                        Subject Designation
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-black/50 border border-[var(--theme-dark)] focus:border-[var(--theme-light)] focus:ring-1 focus:ring-[var(--theme-glow)] outline-none px-4 py-3 text-white transition-all placeholder:text-gray-600 font-mono"
                        placeholder="e.g. Quantum Physics, Datastructures..."
                        autoFocus
                    />
                </div>

                <div className="flex justify-end gap-4 mt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 border border-gray-600 text-gray-400 hover:text-white hover:border-white transition-colors uppercase tracking-wider font-semibold text-sm"
                    >
                        Abort
                    </button>
                    <button
                        type="submit"
                        className="hud-button px-8 py-2 bg-[var(--theme-dark)]/40 text-[var(--theme-light)] uppercase tracking-wider font-bold text-sm"
                    >
                        Execute
                    </button>
                </div>
            </form>
        </Modal>
    );
}
