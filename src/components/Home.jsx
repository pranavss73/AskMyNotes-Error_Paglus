import { useState, useEffect } from 'react';
import SubjectGrid from './SubjectGrid';
import { subjectService } from '../services/subjectService';
import AddSubjectModal from './modals/AddSubjectModal';
import ChatModal from './modals/ChatModal';
import SyllabusModal from './modals/SyllabusModal';
import NotesModal from './modals/NotesModal';

export default function Home({ subjects, setSubjects, user }) {
    const [activeModal, setActiveModal] = useState(null); // 'add', 'chat', 'syllabus', 'notes'
    const [selectedSubject, setSelectedSubject] = useState(null);

    const openModal = (type, subject = null) => {
        setSelectedSubject(subject);
        setActiveModal(type);
    };

    const closeModal = () => {
        setActiveModal(null);
        setSelectedSubject(null);
    };

    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!user?.uid) return;

        setIsLoading(true);
        const unsubscribe = subjectService.subscribeToSubjects(user.uid, (data) => {
            setSubjects(data);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, setSubjects]);

    const handleAddSubject = async (name) => {
        if (!user?.uid) return;
        try {
            await subjectService.addSubject(user.uid, name);
            // We no longer manually update setSubjects here because the onSnapshot listener will catch the new doc and update state automatically.
        } catch (error) {
            console.error("Failed to add subject:", error);
        }
    };

    return (
        <div className="flex flex-col items-center w-full max-w-5xl mx-auto mt-12 gap-12 relative">
            <div className="text-center bg-[var(--color-hud-panel)] p-4 border-l-4 border-[var(--theme-base)] rounded-r-lg shadow-[0_0_15px_var(--theme-glow)] backdrop-blur-md">
                <h2 className="text-xl md:text-2xl font-light tracking-wider text-[var(--theme-light)]">
                    SUBJECT COPILOT
                </h2>
                <p className="text-sm text-gray-400 mt-2">Initialize up to 3 neural pathways for study computation.</p>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center p-12">
                    <div className="w-12 h-12 border-4 border-t-[var(--theme-base)] border-[var(--theme-dark)] rounded-full animate-spin shadow-[0_0_15px_var(--theme-glow)]"></div>
                </div>
            ) : (
                <SubjectGrid
                    subjects={subjects}
                    setSubjects={setSubjects}
                    onOpenModal={openModal}
                />
            )}

            {/* Modals Container */}
            <AddSubjectModal
                isOpen={activeModal === 'add'}
                onClose={closeModal}
                onAdd={handleAddSubject}
            />
            <ChatModal
                isOpen={activeModal === 'chat'}
                onClose={closeModal}
                subject={selectedSubject}
            />
            <SyllabusModal
                isOpen={activeModal === 'syllabus'}
                onClose={closeModal}
                subject={selectedSubject}
            />
            <NotesModal
                isOpen={activeModal === 'notes'}
                onClose={closeModal}
                subject={selectedSubject}
            />
        </div>
    );
}
