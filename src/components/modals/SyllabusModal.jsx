import { useState, useRef } from 'react';
import Modal from './Modal';
import { UploadCloud, FileText, Loader2, CheckCircle2 } from 'lucide-react';
import { documentService } from '../../services/documentService';

export default function SyllabusModal({ isOpen, onClose, subject }) {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const fileInputRef = useRef(null);

    // Default to subject.syllabus array if it exists
    const attachedRecords = subject?.syllabus || [];

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadError('');

        try {
            await documentService.uploadSyllabusDocument(subject.id, file);
            // In a real app we'd fetch the updated subject from Firebase here or rely on real-time listeners.
            // For now, since we reload data on app mount, closing and reopening will refresh.
            // Or we can manually push to local state if we exposed setSubjects down the tree.
        } catch (error) {
            setUploadError(error.message || 'Transmission failed.');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Syllabus Uplink // ${subject?.name || 'Unknown'}`}>

            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                className="hidden"
                accept=".pdf,.txt,.doc,.docx"
            />

            <div
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center py-12 px-6 border-2 border-dashed border-[var(--theme-dark)] bg-black/30 transition-all duration-300 relative ${isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:border-[var(--theme-light)] hover:bg-[var(--theme-dark)]/10 cursor-pointer group'}`}
            >
                {isUploading ? (
                    <Loader2 className="w-16 h-16 text-[var(--theme-base)] animate-spin mb-4 drop-shadow-[0_0_8px_var(--theme-glow)]" />
                ) : (
                    <UploadCloud className="w-16 h-16 text-[var(--theme-dark)] group-hover:text-[var(--theme-light)] mb-4 transition-colors filter drop-shadow-[0_0_8px_var(--theme-glow)]" />
                )}

                <h3 className="text-xl tracking-widest text-glow uppercase mb-2">
                    {isUploading ? 'Uploading Data...' : 'Upload Syllabus'}
                </h3>
                <p className="text-gray-500 font-mono text-sm max-w-sm text-center">
                    {isUploading ? 'Connecting to Cloudinary neural net...' : 'Click to browse system directories for PDF or TXT files.'}
                </p>

                {uploadError && (
                    <div className="absolute bottom-2 text-red-500 text-xs font-mono uppercase bg-red-900/20 px-3 py-1 border border-red-500/50">
                        Error: {uploadError}
                    </div>
                )}
            </div>

            <div className="mt-8 border-t border-[var(--theme-dark)]/50 pt-4">
                <h4 className="text-sm tracking-wider uppercase text-gray-400 font-bold mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Attached Records
                </h4>

                {attachedRecords.length === 0 ? (
                    <div className="text-center py-6 text-gray-600 font-mono italic text-sm">
                        No files detected in the current node.
                    </div>
                ) : (
                    <div className="flex flex-col gap-2 max-h-48 overflow-y-auto custom-scrollbar">
                        {attachedRecords.map((doc, idx) => (
                            <a
                                key={idx}
                                href={doc.url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-3 p-3 bg-black/40 border border-[var(--theme-dark)] hover:border-[var(--theme-light)] transition-colors group"
                            >
                                <CheckCircle2 className="w-5 h-5 text-[var(--theme-base)] group-hover:text-[var(--theme-light)]" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-white font-mono truncate">{doc.name}</p>
                                    <p className="text-xs text-gray-500 font-mono">{new Date(doc.uploadedAt).toLocaleString()}</p>
                                </div>
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    );
}
