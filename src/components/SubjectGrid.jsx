import { motion, AnimatePresence } from 'framer-motion';
import SubjectCard from './SubjectCard';
import EmptySlot from './EmptySlot';
import { subjectService } from '../services/subjectService';

export default function SubjectGrid({ subjects, setSubjects, onOpenModal }) {
    const maxSubjects = 3;
    const dummySlots = Array.from({ length: maxSubjects - subjects.length });

    const handleDelete = async (id) => {
        try {
            await subjectService.deleteSubject(id);
            setSubjects(subjects.filter(sub => sub.id !== id));
        } catch (error) {
            console.error("Failed to delete subject:", error);
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            <AnimatePresence>
                {subjects.map((sub) => (
                    <motion.div
                        key={sub.id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.3 }}
                    >
                        <SubjectCard
                            subject={sub}
                            onDelete={() => handleDelete(sub.id)}
                            onOpenModal={onOpenModal}
                        />
                    </motion.div>
                ))}
                {dummySlots.map((_, index) => (
                    <motion.div
                        key={`empty-${index}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <EmptySlot
                            onAdd={() => onOpenModal('add')}
                            index={index + subjects.length + 1}
                        />
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}
