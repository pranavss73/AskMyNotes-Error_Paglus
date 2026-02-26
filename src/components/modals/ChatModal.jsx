import { useState, useRef, useEffect } from 'react';
import Modal from './Modal';
import { Send, History, BrainCircuit, UploadCloud, PenTool, Paperclip, Mic, Volume2, Camera, Loader2, CheckCircle2, FileText, ExternalLink, PlusCircle } from 'lucide-react';
import { documentService } from '../../services/documentService';
import { chatService } from '../../services/chatService';
import { db } from '../../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { uploadToCloudinary } from '../../lib/cloudinary';
import VoiceChat from './VoiceChat';

export default function ChatModal({ isOpen, onClose, subject }) {
    const [activeTab, setActiveTab] = useState('chat');
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [quizDifficulty, setQuizDifficulty] = useState('Medium');
    const [quizData, setQuizData] = useState(null);
    const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
    const [quizAnswersVisible, setQuizAnswersVisible] = useState(false);
    const [quizError, setQuizError] = useState('');

    const [uploadingDoc, setUploadingDoc] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [documentUploadedContext, setDocumentUploadedContext] = useState(''); // NEW STATE
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [sessions, setSessions] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const fileInputRef = useRef(null);
    const chatFileInputRef = useRef(null);

    // Derived from subject data
    const documents = subject?.syllabus || [];

    // Fetch sessions
    useEffect(() => {
        if (!subject?.id) return;

        const loadSessions = async () => {
            const fetchedSessions = await chatService.getSessions(subject.id);
            setSessions(fetchedSessions);
            if (fetchedSessions.length > 0) {
                setActiveSessionId(fetchedSessions[0].id);
            } else {
                handleNewChat();
            }
        };
        loadSessions();
    }, [subject?.id]);

    const handleNewChat = async () => {
        if (!subject?.id) return;
        const newTitle = `Transmission_Log_${new Date().toLocaleTimeString('en-US', { hour12: false })}`;
        const newSession = await chatService.createSession(subject.id, newTitle);
        setSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setMessages([{ id: 'init', role: 'ai', text: `System initialized. Connected to neural uplink log [${newTitle}].` }]);
    };

    // Listen for messages in real-time
    useEffect(() => {
        if (!subject?.id || !activeSessionId) return;

        const unsubscribe = chatService.subscribeToChat(subject.id, activeSessionId, (loadedMessages) => {
            if (loadedMessages.length === 0) {
                // Initial welcome message mock if empty
                setMessages([{ id: 'init', role: 'ai', text: 'System initialized. Connected to neural uplink relative to ' + subject.name }]);
            } else {
                setMessages(loadedMessages);
            }
        });

        return () => unsubscribe();
    }, [subject?.id, activeSessionId]);

    const handleSend = async () => {
        if (!input.trim() || uploadingDoc || !activeSessionId) return;
        const currentInput = input;
        setInput('');

        try {
            await chatService.sendMessage(subject.id, activeSessionId, 'user', currentInput);

            // Trigger Python Backend RAG Processing
            const aiLoadingId = await chatService.sendMessage(subject.id, activeSessionId, 'ai', "Analyzing transmission...");

            try {
                const response = await fetch("http://localhost:8000/api/chat", {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        subject_id: subject.id,
                        query: currentInput,
                        difficulty: quizDifficulty // Pass selected difficulty
                    })
                });

                if (!response.ok) throw new Error("RAG Server Error");
                const ragData = await response.json();

                // Overwrite loading message with actual content + citations
                await chatService.updateMessage(subject.id, activeSessionId, aiLoadingId.id, {
                    text: ragData.answer,
                    citations: ragData.citations || [],
                    snippet: ragData.snippet || "",
                    confidence: ragData.confidence || "Medium"
                });
            } catch (err) {
                await chatService.updateMessage(subject.id, activeSessionId, aiLoadingId.id, {
                    text: "Error: Connection to Neural Backend (port 8000) failed. Ensure the Python server is running."
                });
            }
        } catch (error) {
            console.error("Failed to send message: ", error);
            // Optionally revert input or show error
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingDoc(true);
        setUploadError('');
        setDocumentUploadedContext('');

        try {
            let uploadedUrl = `local-memory://${file.name}`;
            try {
                const uploadResult = await uploadToCloudinary(file, 'raw');
                uploadedUrl = uploadResult.secure_url;

                // Save to Firebase my_quizes collection for cross-device access
                await addDoc(collection(db, 'my_quizes'), {
                    subjectId: subject.id,
                    subjectName: subject.name,
                    fileName: file.name,
                    fileUrl: uploadedUrl,
                    cloudinaryId: uploadResult.public_id,
                    createdAt: serverTimestamp()
                });
            } catch (cloudErr) {
                console.warn("Cloudinary/Firebase upload failed, continuing with local memory", cloudErr);
            }

            // Send the file link as a message to Firebase
            const msgObj = await chatService.sendMessage(subject.id, activeSessionId, 'user', `Uploaded resource: ${file.name}`, uploadedUrl);

            // Trigger AI to ingest into Python Backend VectorStore
            const aiLoadingId = await chatService.sendMessage(subject.id, activeSessionId, 'ai', `Received record: ${file.name}. Validating and vectorizing data package...`);

            try {
                // Bypass Cloudinary 401: Send the actual File Blob via FormData directly to FastAPI!
                const formData = new FormData();
                formData.append('subject_id', subject.id);
                formData.append('file', file);

                const ingestRes = await fetch("http://localhost:8000/api/ingest_file", {
                    method: "POST",
                    body: formData
                });
                if (!ingestRes.ok) throw new Error("Vector DB Ingestion failed");

                await chatService.updateMessage(subject.id, activeSessionId, aiLoadingId.id, {
                    text: `Node verified. ${file.name} successfully embedded into active memory.`
                });

                setDocumentUploadedContext(file.name);

                // We could auto-trigger the quiz generate here! 
                // But we must call the correct function. Since handleGenerateInlineQuiz is below, 
                // we will let the user explicitly click 'INITIALIZE EVALUATION' which we will highlight.

            } catch (err) {
                await chatService.updateMessage(subject.id, activeSessionId, aiLoadingId.id, {
                    text: `Warning: ${file.name} saved to storage, but vector embedding failed. Check backend.`
                });
            }

        } catch (error) {
            setUploadError(error.message || 'Failed to upload document.');
        } finally {
            setUploadingDoc(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
            if (chatFileInputRef.current) chatFileInputRef.current.value = '';
        }
    };

    const handleGenerateInlineQuiz = async () => {
        setIsGeneratingQuiz(true);
        setQuizError('');
        setQuizData(null);
        setQuizAnswersVisible(false);
        setSelectedAnswers({});

        try {
            const response = await fetch("http://localhost:8000/api/quiz", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    subject_id: subject.id,
                    difficulty: quizDifficulty
                })
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.detail || "Failed to generate quiz");
            }

            const data = await response.json();
            setQuizData(data);
        } catch (error) {
            setQuizError(error.message);
        } finally {
            setIsGeneratingQuiz(false);
        }
    };

    const SidebarButton = ({ id, icon: Icon, label }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-3 w-full p-3 text-sm tracking-wider uppercase font-mono transition-all ${activeTab === id
                ? 'bg-[var(--theme-dark)]/40 border-l-2 border-[var(--theme-light)] text-[var(--theme-light)] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]'
                : 'text-gray-400 hover:bg-black/40 hover:text-white border-l-2 border-transparent'
                }`}
        >
            <Icon className="w-5 h-5" />
            <span className="hidden sm:inline">{label}</span>
            {/* On very small screens, just show icons */}
        </button>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Knowledge Link // ${subject?.name || 'Unknown'}`} maxWidth="max-w-6xl">
            <div className="flex h-[75vh] -m-6"> {/* Negative margin to bleed into modal padding */}

                {/* Sidebar */}
                <div className="w-16 sm:w-64 border-r border-[var(--theme-dark)]/50 bg-black/50 flex flex-col">
                    <div className="flex-1 py-4 flex flex-col gap-1">
                        <SidebarButton id="chat" icon={Send} label="Live Link" />
                        <SidebarButton id="voice" icon={Volume2} label="Voice Chat" />
                        <SidebarButton id="history" icon={History} label="History" />
                        <SidebarButton id="quiz" icon={BrainCircuit} label="Quiz Mode" />
                        <SidebarButton id="notes" icon={PenTool} label="Create Note" />
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col bg-[var(--color-hud-panel)]/30 relative">

                    {activeTab === 'chat' && (
                        <>
                            {/* Chat Header */}
                            <div className="flex justify-between items-center px-6 pt-4 pb-2 border-b border-[var(--theme-dark)]/30 shrink-0 bg-black/50">
                                <div className="text-[var(--theme-light)] font-mono text-sm tracking-widest uppercase flex items-center gap-2">
                                    <Send className="w-4 h-4 text-[var(--theme-base)]" />
                                    Active Link: {sessions.find(s => s.id === activeSessionId)?.title || 'Initializing...'}
                                </div>
                                <button
                                    onClick={handleNewChat}
                                    className="flex items-center gap-2 text-xs font-mono uppercase bg-black hover:text-black border border-[var(--theme-base)] text-[var(--theme-light)] px-3 py-1 hover:bg-[var(--theme-base)] transition-colors shadow-[0_0_5px_rgba(0,0,0,0.5)]"
                                    title="Open New Transmission Link"
                                >
                                    <PlusCircle className="w-3 h-3" /> New Link
                                </button>
                            </div>

                            {/* Messages layer */}
                            <div className="flex-1 overflow-y-auto flex flex-col gap-4 font-mono text-sm leading-relaxed p-6 custom-scrollbar">
                                {messages.map(msg => (
                                    <div
                                        key={msg.id}
                                        className={`p-4 max-w-[85%] border shadow-[0_0_10px_rgba(0,0,0,0.5)] flex flex-col gap-2 ${msg.role === 'ai'
                                            ? 'self-start bg-[var(--theme-dark)]/20 border-[var(--theme-base)]/50 text-[var(--theme-light)]'
                                            : 'self-end bg-black/60 border-[var(--theme-dark)] text-gray-300'
                                            }`}
                                    >
                                        {msg.attachmentUrl && (
                                            <div className="border border-[var(--theme-dark)] bg-black/50 p-2 text-xs flex items-center gap-2 mb-2 break-all group cursor-pointer hover:border-[var(--theme-base)]">
                                                <CheckCircle2 className="w-4 h-4 text-[var(--theme-base)] shrink-0" />
                                                <a href={msg.attachmentUrl} target="_blank" rel="noreferrer" className="group-hover:text-[var(--theme-light)] text-[var(--theme-base)] truncate">
                                                    Attached Node Data
                                                </a>
                                            </div>
                                        )}
                                        {/* Standard Text or AI Answer */}
                                        <div className="whitespace-pre-wrap">{msg.text || msg.answer}</div>

                                        {/* RAG Structured Output Rendering */}
                                        {msg.role === 'ai' && msg.citations && msg.citations.length > 0 && (
                                            <div className="mt-3 border-t border-[var(--theme-dark)]/50 pt-3 flex flex-col gap-2 text-xs">
                                                <div className="text-[var(--theme-base)] uppercase font-bold tracking-widest flex justify-between items-center">
                                                    <span>Citations</span>
                                                    {msg.confidence && (
                                                        <span className={`px-2 py-0.5 border ${msg.confidence === 'High' ? 'border-green-500 text-green-400 bg-green-900/20' :
                                                            msg.confidence === 'Medium' ? 'border-yellow-500 text-yellow-400 bg-yellow-900/20' :
                                                                'border-red-500 text-red-400 bg-red-900/20'
                                                            }`}>
                                                            Confidence: {msg.confidence}
                                                        </span>
                                                    )}
                                                </div>
                                                <ul className="list-disc list-inside text-gray-400 mb-1">
                                                    {msg.citations.map((cite, i) => (
                                                        <li key={i}>{cite}</li>
                                                    ))}
                                                </ul>

                                                {msg.snippet && (
                                                    <div className="bg-black/50 border-l-2 border-[var(--theme-base)] p-2 italic text-gray-500 font-mono mt-1">
                                                        "{msg.snippet}"
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Input layer */}
                            <div className="p-4 bg-black/40 border-t border-[var(--theme-dark)]/50">
                                <div className="relative flex items-center bg-black/80 border border-[var(--theme-dark)] focus-within:border-[var(--theme-light)] shadow-[inset_0_0_10px_rgba(0,0,0,0.8)] px-2">
                                    {/* Media Buttons */}
                                    <input
                                        type="file"
                                        ref={chatFileInputRef}
                                        onChange={handleFileUpload}
                                        className="hidden"
                                    />
                                    <button
                                        title="Attach File"
                                        onClick={() => chatFileInputRef.current?.click()}
                                        className={`p-2 transition-colors ${uploadingDoc ? 'text-[var(--theme-base)] animate-pulse' : 'text-gray-400 hover:text-[var(--theme-light)]'}`}
                                    >
                                        <Paperclip className="w-4 h-4" />
                                    </button>
                                    <button className="p-2 text-gray-400 hover:text-[var(--theme-light)] transition-colors" title="Voice Input">
                                        <Mic className="w-4 h-4" />
                                    </button>
                                    <button className="p-2 text-gray-400 hover:text-[var(--theme-light)] transition-colors" title="Camera/Image">
                                        <Camera className="w-4 h-4" />
                                    </button>

                                    <div className="h-6 w-px bg-[var(--theme-dark)] mx-2"></div>

                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                        placeholder="Query terminal..."
                                        className="w-full bg-transparent outline-none px-2 py-3 text-white placeholder:text-gray-700 font-mono"
                                    />
                                    <button
                                        onClick={handleSend}
                                        className="p-2 text-[var(--theme-base)] hover:text-[var(--theme-light)] hover:scale-110 transition-all font-bold ml-auto"
                                    >
                                        <Send className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {activeTab === 'voice' && (
                        <VoiceChat subject={subject} activeSessionId={activeSessionId} />
                    )}

                    {activeTab === 'history' && (
                        <div className="p-6 flex flex-col h-full overflow-y-auto custom-scrollbar">
                            <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-lg text-glow mb-6 flex items-center gap-3 border-b border-[var(--theme-dark)] pb-4">
                                <History className="w-6 h-6 text-[var(--theme-base)]" />
                                Terminal Log Archives
                            </div>

                            {sessions.length === 0 ? (
                                <div className="flex flex-col items-center justify-center flex-1 text-gray-400 font-mono text-sm">
                                    [ Archives Empty ]
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {sessions.map(session => (
                                        <button
                                            key={session.id}
                                            onClick={() => {
                                                setActiveSessionId(session.id);
                                                setActiveTab('chat');
                                            }}
                                            className={`p-4 border text-left flex justify-between items-center group transition-all font-mono text-sm ${session.id === activeSessionId
                                                ? 'bg-[var(--theme-dark)]/40 border-[var(--theme-light)] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]'
                                                : 'bg-black/50 border-[var(--theme-dark)]/50 hover:border-[var(--theme-base)] hover:bg-[var(--theme-dark)]/20 cursor-pointer'
                                                }`}
                                        >
                                            <div className="flex flex-col gap-1">
                                                <span className={`${session.id === activeSessionId ? 'text-[var(--theme-light)]' : 'text-gray-300 group-hover:text-[var(--theme-light)]'} font-bold`}>
                                                    {session.title}
                                                </span>
                                                <span className="text-xs text-gray-600">
                                                    ID: {session.id.slice(0, 8).toUpperCase()}
                                                </span>
                                            </div>
                                            <Send className={`w-4 h-4 ${session.id === activeSessionId ? 'text-[var(--theme-light)]' : 'text-gray-600 group-hover:text-[var(--theme-base)]'}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'quiz' && (
                        <div className="p-6 flex flex-col items-center justify-center h-full gap-4 text-center overflow-y-auto custom-scrollbar relative">
                            {/* IF NO QUIZ HAS BEEN GENERATED YET -> SHOW UPLOAD UI */}
                            {!quizData && !isGeneratingQuiz && (
                                <>
                                    <BrainCircuit className="w-16 h-16 text-[var(--theme-dark)] opacity-50 block mx-auto shrink-0 mt-4" />
                                    <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-lg text-glow">
                                        Study Mode Assessment
                                    </div>
                                    <p className="text-gray-400 text-sm max-w-md font-mono mt-2 mb-4 shrink-0">
                                        Provide training data (PDF/TXT) and select a difficulty tier. The AI will generate 5 MCQs and 3 short-answer questions.
                                    </p>

                                    {/* Integrated Upload Area */}
                                    <div className="w-full max-w-md border border-[var(--theme-dark)] bg-black/40 p-6 flex flex-col items-center gap-3 shrink-0">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileUpload}
                                            className="hidden"
                                        />

                                        {documentUploadedContext ? (
                                            <>
                                                <CheckCircle2 className="w-10 h-10 text-[var(--theme-base)]" />
                                                <div className="text-[var(--theme-base)] text-xs font-mono uppercase bg-[var(--theme-dark)]/20 px-3 py-1 border border-[var(--theme-base)]/50 w-full text-center">
                                                    Source Loaded: {documentUploadedContext}
                                                </div>
                                            </>
                                        ) : uploadingDoc ? (
                                            <Loader2 className="w-10 h-10 text-[var(--theme-base)] animate-spin opacity-80" />
                                        ) : (
                                            <UploadCloud className="w-10 h-10 text-[var(--theme-base)]" />
                                        )}

                                        {uploadError && (
                                            <div className="text-red-500 text-xs font-mono uppercase bg-red-900/20 px-3 py-1 border border-red-500/50 w-full">
                                                Error: {uploadError}
                                            </div>
                                        )}

                                        {!documentUploadedContext && (
                                            <button
                                                onClick={() => !uploadingDoc && fileInputRef.current?.click()}
                                                disabled={uploadingDoc}
                                                className={`text-sm tracking-wider uppercase font-mono text-gray-300 hover:text-[var(--theme-light)] underline underline-offset-4 transition-colors ${uploadingDoc ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            >
                                                {uploadingDoc ? 'Processing Document...' : 'Select Source Material'}
                                            </button>
                                        )}

                                        {documents.length > 0 && !documentUploadedContext && (
                                            <div className="text-[10px] text-gray-500 uppercase font-mono mt-2">
                                                {documents.length} verified records available in context.
                                            </div>
                                        )}
                                    </div>

                                    {documentUploadedContext && (
                                        <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-sm animate-pulse mt-2">
                                            Awaiting Evaluation Initialization...
                                        </div>
                                    )}

                                    {/* Difficulty Selector */}
                                    <div className="flex gap-2 mt-4 shrink-0">
                                        {['Easy', 'Medium', 'Hard'].map(diff => {
                                            const isActive = quizDifficulty === diff;
                                            return (
                                                <button
                                                    key={diff}
                                                    onClick={() => setQuizDifficulty(diff)}
                                                    className={`px-4 py-2 border text-xs uppercase font-mono transition-all outline-none ${isActive
                                                        ? 'bg-[var(--theme-dark)]/40 border-[var(--theme-light)] text-[var(--theme-light)] shadow-[0_0_10px_var(--theme-glow)]'
                                                        : 'bg-black/60 border-[var(--theme-dark)] text-gray-400 hover:border-[var(--theme-base)] hover:text-[var(--theme-light)]'
                                                        }`}
                                                >
                                                    {diff}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {quizError && (
                                        <div className="text-red-500 text-xs font-mono uppercase bg-red-900/20 px-3 py-1 border border-red-500/50 mt-2">
                                            {quizError}
                                        </div>
                                    )}

                                    <button
                                        onClick={handleGenerateInlineQuiz}
                                        className={`hud-button mt-6 px-8 py-3 border border-[var(--theme-base)] bg-[var(--theme-dark)]/20 text-[var(--theme-light)] uppercase tracking-widest text-sm font-bold shrink-0 mb-4 transition-all duration-300 ${documentUploadedContext ? 'shadow-[0_0_20px_var(--theme-glow)] scale-105 border-[var(--theme-light)] bg-[var(--theme-dark)]/40 hover:bg-[var(--theme-dark)]/80' : 'shadow-[0_0_10px_var(--theme-glow)] opacity-50'}`}
                                        disabled={!documentUploadedContext && documents.length === 0}
                                    >
                                        {documentUploadedContext ? `INITIALIZE ${quizDifficulty} EVALUATION NOW` : `Initialize ${quizDifficulty} Evaluation`}
                                    </button>
                                </>
                            )}

                            {/* GENERATING QUIZ LOADING STATE */}
                            {isGeneratingQuiz && (
                                <div className="flex flex-col items-center gap-4 m-auto">
                                    <Loader2 className="w-16 h-16 text-[var(--theme-base)] animate-spin" />
                                    <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-glow animate-pulse">
                                        Synthesizing Cognitive Evaluation...
                                    </div>
                                    <div className="text-gray-400 text-xs font-mono uppercase">
                                        Querying Neural RAG Backend
                                    </div>
                                </div>
                            )}

                            {/* ACTIVE QUIZ RENDER */}
                            {quizData && !isGeneratingQuiz && (
                                <div className="w-full h-full flex flex-col text-left">
                                    <div className="flex justify-between items-center border-b border-[var(--theme-dark)] pb-4 mb-4 shrink-0 px-4 pt-2">
                                        <div>
                                            <div className="text-[var(--theme-base)] font-bold tracking-widest uppercase text-xl inline-flex items-center gap-2">
                                                <BrainCircuit className="w-6 h-6" /> Live Evaluation
                                            </div>
                                            <div className="text-xs text-gray-500 font-mono mt-1">Tier: {quizDifficulty} | Node: {subject?.name}</div>
                                        </div>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => setQuizAnswersVisible(!quizAnswersVisible)}
                                                className={`px-4 py-2 border text-xs font-mono uppercase outline-none transition-colors ${quizAnswersVisible
                                                    ? 'bg-[var(--theme-light)] text-black font-bold border-[var(--theme-light)] shadow-[0_0_15px_var(--theme-glow)]'
                                                    : 'bg-black/80 border-[var(--theme-dark)] text-gray-400 hover:border-[var(--theme-base)] hover:text-[var(--theme-light)]'
                                                    }`}
                                            >
                                                {quizAnswersVisible ? '- Hide Matrix -' : '! Reveal Matrix !'}
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setQuizData(null);
                                                    setDocumentUploadedContext('');
                                                    setQuizAnswersVisible(false);
                                                    setSelectedAnswers({});
                                                }}
                                                className="px-4 py-2 border border-red-900/50 bg-red-900/10 text-red-500 hover:bg-red-900/30 text-xs font-mono uppercase outline-none transition-colors"
                                            >
                                                Exit
                                            </button>
                                        </div>
                                    </div>

                                    {/* Questions Scroll Area */}
                                    <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-12 flex flex-col gap-8">
                                        {/* MCQs SECTION */}
                                        <div className="space-y-6">
                                            <div className="text-gray-400 font-mono uppercase tracking-widest border-b border-gray-800 pb-2">Part I: Multiple Choice</div>
                                            {quizData.mcqs?.map((mcq, idx) => (
                                                <div key={idx} className="bg-black/40 border border-[var(--theme-dark)]/50 p-5 rounded-sm">
                                                    <div className="text-gray-200 font-mono mb-4 text-sm leading-relaxed"><span className="text-[var(--theme-base)] font-bold">{idx + 1}.</span> {mcq.question}</div>
                                                    <div className="flex flex-col gap-2 pl-4">
                                                        {mcq.options.map((opt, optIdx) => {
                                                            const isCorrect = opt === mcq.correct_answer;
                                                            const isSelected = selectedAnswers[idx] === opt;

                                                            let baseStyle = 'border-[var(--theme-dark)]/30 hover:bg-[var(--theme-dark)]/10 text-gray-400 hover:border-[var(--theme-base)]/50';

                                                            if (quizAnswersVisible) {
                                                                if (isCorrect) {
                                                                    baseStyle = 'border-green-500 bg-green-900/20 text-green-300 shadow-[inset_0_0_10px_rgba(34,197,94,0.2)]';
                                                                } else if (isSelected) {
                                                                    baseStyle = 'border-red-500 bg-red-900/20 text-red-300 shadow-[inset_0_0_10px_rgba(239,68,68,0.2)]';
                                                                }
                                                            } else if (isSelected) {
                                                                baseStyle = 'border-[var(--theme-base)] bg-[var(--theme-dark)]/30 text-[var(--theme-light)] shadow-[inset_0_0_5px_var(--theme-glow)]';
                                                            }

                                                            return (
                                                                <label key={optIdx} className={`flex items-start gap-3 p-3 border cursor-pointer font-mono text-sm transition-all ${baseStyle}`}>
                                                                    <input
                                                                        type="radio"
                                                                        name={`mcq_${idx}`}
                                                                        className="mt-1 accent-[var(--theme-base)]"
                                                                        checked={isSelected}
                                                                        onChange={() => setSelectedAnswers(prev => ({ ...prev, [idx]: opt }))}
                                                                        disabled={quizAnswersVisible}
                                                                    />
                                                                    <span className="leading-tight">{opt}</span>
                                                                </label>
                                                            )
                                                        })}
                                                    </div>
                                                    {quizAnswersVisible && (
                                                        <div className="mt-4 p-3 bg-blue-900/10 border-l-2 border-blue-500 text-blue-300 text-xs font-mono italic">
                                                            Explanation: {mcq.explanation}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        {/* SHORT ANSWER SECTION */}
                                        <div className="space-y-6">
                                            <div className="text-gray-400 font-mono uppercase tracking-widest border-b border-gray-800 pb-2">Part II: Technical Response</div>
                                            {quizData.short_answers?.map((sa, idx) => (
                                                <div key={idx} className="bg-black/40 border border-[var(--theme-dark)]/50 p-5 rounded-sm">
                                                    <div className="text-gray-200 font-mono mb-3 text-sm"><span className="text-[var(--theme-base)] font-bold">{idx + 1}.</span> {sa.question}</div>
                                                    <textarea
                                                        className="w-full bg-black/60 border border-[var(--theme-dark)] focus:border-[var(--theme-base)] focus:ring-1 focus:ring-[var(--theme-glow)] outline-none p-3 text-white font-mono text-sm resize-y min-h-[100px]"
                                                        placeholder="Input conceptual synthesis here..."
                                                    />
                                                    {quizAnswersVisible && (
                                                        <div className="mt-4 p-3 bg-green-900/10 border-l-2 border-green-500 text-green-300 text-xs font-mono">
                                                            <div className="font-bold mb-1 uppercase tracking-widest text-[10px] text-green-500">Expected Node Data:</div>
                                                            {sa.sample_answer}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                        </div>
                    )}

                    {activeTab === 'notes' && (
                        <div className="p-6 flex flex-col h-full gap-4">
                            <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-lg text-glow flex items-center gap-2 mb-2">
                                <PenTool className="w-5 h-5" /> New Memory Entry
                            </div>
                            <textarea
                                className="w-full flex-1 bg-black/50 border border-[var(--theme-dark)] focus:border-[var(--theme-light)] focus:ring-1 focus:ring-[var(--theme-glow)] outline-none p-4 text-white font-mono placeholder:text-gray-700 resize-none shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]"
                                placeholder="Log your findings or summarize key insights here..."
                            ></textarea>
                            <div className="flex justify-end mt-2">
                                <button className="hud-button px-6 py-2 border border-[var(--theme-base)] bg-[var(--theme-dark)]/20 text-[var(--theme-light)] uppercase tracking-widest text-sm font-bold shadow-[0_0_10px_var(--theme-glow)]">
                                    Save Entry
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </Modal>
    );
}
