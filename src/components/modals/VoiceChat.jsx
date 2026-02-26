import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Square, Loader2, Volume2, BrainCircuit } from 'lucide-react';
import { useConversation } from '@elevenlabs/react';
import { chatService } from '../../services/chatService';

// To use @elevenlabs/react Conversational AI with custom knowledge base per conversation, 
// usually you need to create an Agent ID or use a dynamic signing URL. 
// However, since the user relies on their existing local python backend for the "brain" (RAG),
// utilizing the Conversational AI (which relies on Elevenlabs' baked-in LLM) bypasses the local Python logic.
// 
// To satisfy the user's prompt: "make flow like text to speech then gemini api will analyse the speech... 
// and see those words in the pdf ... (also swtch it from recording type input to live one to one conersation)"
// 
// This means we must keep the local LLM loop but upgrade the Web Speech STT logic to behave continuous & smart,
// detecting silence to auto-send, acting effectively like a 1-to-1 conversation, without using the
// @elevenlabs/react `useConversation` hook (because `useConversation` hardcodes the conversation to ElevenLabs' LLM agent, 
// meaning we can't feed it the dynamic Python PDF RAG context easily).
// 
// Therefore, we will implement a robust Voice Activity Detection (VAD) / Silence detection loop over Web Speech API.

const ELEVENLABS_API_KEY = "sk_1f8e1c7bd2060023bacb5f7d2c6dadd8ba6c0afa409bdc29";
const VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Default Rachel voice.

const getElevenLabsAudio = async (text) => {
    try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'xi-api-key': ELEVENLABS_API_KEY, // The API key provided by the user
            },
            body: JSON.stringify({
                text: text,
                model_id: "eleven_multilingual_v2",
                voice_settings: { similarity_boost: 0.5, stability: 0.5 }
            })
        });

        if (!response.ok) {
            // Log the actual error from ElevenLabs to see why it's failing
            const errText = await response.text();
            console.error("ElevenLabs API Error Details:", errText);
            throw new Error(`ElevenLabs API Error: ${response.status} - ${errText}`);
        }
        const audioBlob = await response.blob();
        return URL.createObjectURL(audioBlob);
    } catch (error) {
        console.error("ElevenLabs TTS System Error:", error);
        return null;
    }
};

export default function VoiceChat({ subject, activeSessionId }) {
    const [isListening, setIsListening] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [aiResponseText, setAiResponseText] = useState("");

    // Audio Visualization states
    const [audioData, setAudioData] = useState(new Array(32).fill(10));

    const transcriptRef = useRef("");

    const recognitionRef = useRef(null);
    const silenceTimerRef = useRef(null);
    const manualStopRef = useRef(false);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const sourceRef = useRef(null);
    const animationFrameRef = useRef(null);
    const audioElementRef = useRef(new Audio());

    const SILENCE_TIMEOUT = 1800; // Auto-stop listening after 1.8 seconds of silence

    // Visualization loop
    const updateVisualizer = () => {
        if (!analyserRef.current) return;
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);

        const step = Math.floor(dataArray.length / 32);
        const newData = [];
        for (let i = 0; i < 32; i++) {
            newData.push(dataArray[i * step] || 10);
        }
        setAudioData(newData);

        if (isPlaying) {
            animationFrameRef.current = requestAnimationFrame(updateVisualizer);
        } else {
            setAudioData(new Array(32).fill(10));
        }
    };

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            // Continuous is true for live conversation flow until silence stops it
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                // Clear the silence timeout whenever we receive new speech
                if (silenceTimerRef.current) {
                    clearTimeout(silenceTimerRef.current);
                }

                let currentTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    currentTranscript += event.results[i][0].transcript;
                }

                setTranscript(currentTranscript);
                transcriptRef.current = currentTranscript;

                // Start silence countdown for auto-response if they stop speaking
                if (currentTranscript.trim().length > 0) {
                    silenceTimerRef.current = setTimeout(() => {
                        handleSilenceDetected(transcriptRef.current);
                    }, SILENCE_TIMEOUT);
                }
            };

            recognition.onend = () => {
                // If stopped manually via the button, DO NOT auto-restart.
                if (manualStopRef.current) {
                    return;
                }

                // If it ended naturally but we are still supposed to be "live", try to restart
                if (isListening && !isProcessing && transcriptRef.current.trim().length === 0) {
                    try { recognition.start(); } catch (e) { }
                } else if (isListening && !isProcessing && transcriptRef.current.trim().length > 0) {
                    // It ended abruptly while they were speaking, force process it
                    handleSilenceDetected(transcriptRef.current);
                }
            };

            recognition.onerror = (event) => {
                console.error("Speech recognition error", event.error);
                if (event.error === 'no-speech' && isListening) {
                    // Ignore no-speech errors and keep listening
                } else {
                    setIsListening(false);
                }
            };

            recognitionRef.current = recognition;
        }

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            if (audioElementRef.current) {
                audioElementRef.current.pause();
                audioElementRef.current.src = "";
            }
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch (e) { }
            }
        };
    }, []);

    // Important: Re-attach the state-dependent auto-restart logic when processing/playing states change
    useEffect(() => {
        if (recognitionRef.current) {
            recognitionRef.current.onend = () => {
                if (manualStopRef.current) return;

                // Auto-restart listening if we are in 'live conversation' mode and not speaking/processing
                if (isListening && !isProcessing && !isPlaying && transcriptRef.current.trim().length === 0) {
                    try { recognitionRef.current.start(); } catch (e) { }
                } else if (isListening && !isProcessing && !isPlaying && transcriptRef.current.trim().length > 0) {
                    handleSilenceDetected(transcriptRef.current);
                }
            };
        }
    }, [isListening, isProcessing, isPlaying]);

    const handleSilenceDetected = (finalText) => {
        if (!isListening || isProcessing) return;

        if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
        }

        // Stop recognition to process
        try { recognitionRef.current?.stop(); } catch (e) { }

        if (finalText && finalText.trim().length > 0) {
            processUserInput(finalText);
        } else {
            // If empty after silence, just restart if not manually stopped
            if (!manualStopRef.current) {
                try { recognitionRef.current?.start(); } catch (e) { }
            }
        }
    };

    const toggleLiveConversation = () => {
        if (isPlaying) stopAudio();

        if (isListening) {
            manualStopRef.current = true; // Mark as explicit stop
            setIsListening(false);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

            try { recognitionRef.current?.stop(); } catch (error) { }

            // If we stopped manually while there was text, process it immediately!
            if (transcriptRef.current.trim().length > 0) {
                processUserInput(transcriptRef.current);
            }
        } else {
            manualStopRef.current = false;
            setTranscript("");
            transcriptRef.current = "";
            setAiResponseText("");
            setIsListening(true);
            try { recognitionRef.current?.start(); } catch (error) { }
        }
    };

    const processUserInput = async (text) => {
        setIsProcessing(true);
        setIsListening(false); // Temporarily pause listening while AI cooks/speaks

        // Prevent floating silence timers from messing things up during generation
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

        try {
            let aiResponse = "I could not process that request.";
            if (subject && activeSessionId) {
                try {
                    await chatService.sendMessage(subject.id, activeSessionId, 'user', text);

                    // Query the RAG
                    const response = await fetch("http://localhost:8000/api/chat", {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            subject_id: subject.id,
                            query: text,
                            difficulty: "Medium"
                        })
                    });

                    if (response.ok) {
                        const ragData = await response.json();
                        aiResponse = ragData.answer;
                        await chatService.sendMessage(subject.id, activeSessionId, 'ai', aiResponse);
                    } else {
                        aiResponse = "Error from intelligent backend. Code " + response.status;
                    }
                } catch (e) {
                    aiResponse = "Neural link offline. Backend disconnected.";
                }
            }

            setAiResponseText(aiResponse);

            const audioUrl = await getElevenLabsAudio(aiResponse);

            if (audioUrl) {
                playAudioResponse(audioUrl);
            } else {
                // If TTS fails (e.g., 401 Unauthorized), we must exit processing state safely
                console.warn("Audio generation failed. Resuming text-only chat fallback.");
                setIsProcessing(false);
                // Wait a moment for UX, then auto-resume conversation
                setTimeout(() => {
                    if (!manualStopRef.current) {
                        resumeConversation();
                    }
                }, 2000);
            }

        } catch (error) {
            console.error("Voice processing error:", error);
            setIsProcessing(false);
            if (!manualStopRef.current) resumeConversation();
        }
    };

    const playAudioResponse = (url) => {
        setIsProcessing(false);
        setIsPlaying(true);

        if (!audioContextRef.current) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioContextRef.current = new AudioContext();
            analyserRef.current = audioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = 64;
        }

        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }

        const audio = audioElementRef.current;
        audio.src = url;
        audio.crossOrigin = "anonymous";

        audio.onended = () => {
            setIsPlaying(false);
            setAudioData(new Array(32).fill(10));
            // Auto-resume listening for the next message in the conversation!
            resumeConversation();
        };

        try {
            if (!sourceRef.current) {
                sourceRef.current = audioContextRef.current.createMediaElementSource(audio);
                sourceRef.current.connect(analyserRef.current);
                analyserRef.current.connect(audioContextRef.current.destination);
            }
        } catch (e) { }

        audio.play().then(() => {
            updateVisualizer();
        }).catch(err => {
            setIsPlaying(false);
            resumeConversation();
        });
    };

    const stopAudio = () => {
        audioElementRef.current?.pause();
        audioElementRef.current.currentTime = 0;
        setIsPlaying(false);
    };

    const resumeConversation = () => {
        if (manualStopRef.current) return;
        setTranscript("");
        transcriptRef.current = "";
        setIsListening(true);
        setTimeout(() => {
            if (!manualStopRef.current) {
                try { recognitionRef.current?.start(); } catch (e) { }
            }
        }, 500); // Slight delay to avoid mic pop feedback
    };

    const OrbOrbital = ({ delay = '0s', duration = '3s', reverse = false, scale = 1 }) => (
        <div
            className={`absolute rounded-full border border-[var(--theme-base)]/30 border-dashed ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`}
            style={{
                inset: `-${scale * 10}%`,
                animationDirection: reverse ? 'reverse' : 'normal',
                animationDuration: duration,
                animationDelay: delay,
            }}
        />
    );

    return (
        <div className="flex-1 flex flex-col h-full relative overflow-hidden bg-black/80">
            {/* Main Visualizer Area */}
            <div className="flex-1 flex flex-col items-center justify-center relative p-8">

                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1)_0%,transparent_60%)] pointer-events-none" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(6,182,212,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.05)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20 pointer-events-none [mask-image:radial-gradient(circle_at_center,black_30%,transparent_80%)]" />

                {/* Central AI Orb */}
                <div className="relative flex items-center justify-center w-48 h-48 mb-12">
                    {(isPlaying || isProcessing || isListening) && (
                        <>
                            <OrbOrbital scale={1} duration="8s" />
                            <OrbOrbital scale={2} duration="12s" reverse={true} />
                            <OrbOrbital scale={3} duration="15s" />
                        </>
                    )}

                    <div className={`relative w-40 h-40 rounded-full transition-all duration-700 ease-in-out flex items-center justify-center
                        ${isPlaying
                            ? 'bg-[var(--theme-base)]/20 shadow-[0_0_60px_var(--theme-base)] animate-pulse scale-110'
                            : isProcessing
                                ? 'bg-[var(--theme-light)]/20 shadow-[0_0_40px_var(--theme-light)] animate-[pulse_1s_ease-in-out_infinite]'
                                : isListening
                                    ? 'bg-green-500/20 shadow-[0_0_40px_rgba(34,197,94,0.8)] border border-green-500 scale-105'
                                    : 'bg-[var(--theme-dark)]/30 border border-[var(--theme-dark)] shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]'
                        }
                    `}>
                        {isProcessing ? (
                            <Loader2 className="w-16 h-16 text-[var(--theme-light)] animate-spin" />
                        ) : isPlaying ? (
                            <Volume2 className="w-16 h-16 text-[var(--theme-light)] animate-bounce" />
                        ) : isListening ? (
                            <Mic className="w-16 h-16 text-green-500 animate-pulse" />
                        ) : (
                            <BrainCircuit className="w-16 h-16 text-[var(--theme-dark)]" />
                        )}
                    </div>
                </div>

                {/* Status & Subtitles */}
                <div className="h-24 w-full max-w-2xl text-center relative z-10 flex flex-col justify-end">
                    {isProcessing && (
                        <div className="text-[var(--theme-light)] font-mono uppercase tracking-widest text-sm text-glow animate-pulse">
                            Synthesizing Neural Response...
                        </div>
                    )}
                    {isPlaying && (
                        <div className="text-[var(--theme-light)] font-mono text-sm leading-relaxed whitespace-pre-wrap px-4 overflow-hidden [mask-image:linear-gradient(to_bottom,black_50%,transparent_100%)]">
                            "{aiResponseText}"
                        </div>
                    )}
                    {!isPlaying && transcript && (
                        <div className={`font-mono text-sm leading-relaxed px-4 ${isListening ? 'text-green-400' : 'text-gray-400'}`}>
                            {isListening ? "> Listening: " : "> "}"{transcript}"
                        </div>
                    )}
                </div>

            </div>

            {/* Bottom Controls Panel */}
            <div className="h-32 border-t border-[var(--theme-dark)] bg-black/60 shrink-0 relative flex flex-col justify-end pb-8 pt-4 px-8 z-20 shadow-[0_-20px_40px_rgba(0,0,0,0.8)]">

                <div className="absolute top-0 left-0 right-0 h-16 -translate-y-full flex items-end justify-between px-8 gap-1 pointer-events-none opacity-50">
                    {audioData.map((val, idx) => (
                        <div
                            key={idx}
                            className="w-full bg-[var(--theme-base)] transition-all duration-75"
                            style={{
                                height: `${Math.max(4, isPlaying ? val * 0.4 : 4)}px`,
                                opacity: isPlaying ? 0.8 : 0.2
                            }}
                        />
                    ))}
                </div>

                <div className="w-full max-w-xl mx-auto border border-[var(--theme-dark)] rounded-full h-16 flex items-center px-2 bg-black overflow-hidden relative shadow-[0_0_20px_rgba(0,0,0,0.5)]">

                    <div className="absolute inset-0 flex items-center justify-around opacity-30 pointer-events-none px-12">
                        {Array.from({ length: 20 }).map((_, i) => (
                            <div key={i} className={`w-0.5 bg-[var(--theme-dark)] ${i % 4 === 0 ? 'h-4' : 'h-2'}`} />
                        ))}
                    </div>

                    <div className="flex-1 px-4 z-10 font-mono text-xs uppercase tracking-widest flex items-center justify-between pointer-events-none">
                        <span className={isListening ? 'text-green-500 font-bold animate-pulse' : 'text-gray-600'}>
                            {isListening ? 'Live Listening' : 'Standby'}
                        </span>
                        <span className="text-[var(--theme-base)] font-bold">
                            LIVE LINK ACTIVE
                        </span>
                        <span className={isPlaying ? 'text-[var(--theme-light)] font-bold animate-pulse' : 'text-gray-600'}>
                            {isPlaying ? 'Transmitting' : 'Idle'}
                        </span>
                    </div>

                    <div className="z-10 ml-auto bg-black rounded-full p-1 h-full flex items-center pr-1 border-l border-[var(--theme-dark)]/30 pl-4">
                        <button
                            onClick={toggleLiveConversation}
                            disabled={isProcessing}
                            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300
                                ${isProcessing ? 'opacity-50 cursor-not-allowed bg-gray-800' :
                                    isListening
                                        ? 'bg-red-500/20 text-red-500 border border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] hover:bg-red-500/40'
                                        : isPlaying
                                            ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)] hover:bg-yellow-500/40'
                                            : 'bg-green-500/20 text-green-500 border border-green-500 hover:bg-green-500/30 hover:shadow-[0_0_15px_rgba(34,197,94,0.5)]'
                                }
                            `}
                        >
                            {isListening ? (
                                <Square className="w-5 h-5 fill-current" />
                            ) : isPlaying ? (
                                <Square className="w-5 h-5 fill-current" />
                            ) : (
                                <Mic className="w-6 h-6" />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
