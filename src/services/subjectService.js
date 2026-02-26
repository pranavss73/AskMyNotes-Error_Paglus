import { db } from '../lib/firebase';
import { collection, addDoc, deleteDoc, doc, serverTimestamp, query, orderBy, where, onSnapshot } from 'firebase/firestore';

export const subjectService = {
    // Add a new subject scoped to user
    addSubject: async (userId, name) => {
        try {
            const docRef = await addDoc(collection(db, 'subjects'), {
                userId,
                name,
                createdAt: serverTimestamp(),
            });
            return { id: docRef.id, name, notes: [], syllabus: null };
        } catch (error) {
            console.error("Error adding subject: ", error);
            throw error;
        }
    },

    // Listen to all subjects scoped to user in real-time
    subscribeToSubjects: (userId, callback) => {
        const q = query(
            collection(db, 'subjects'),
            where('userId', '==', userId),
            orderBy('createdAt', 'asc')
        );

        return onSnapshot(q,
            (querySnapshot) => {
                const subjects = [];
                querySnapshot.forEach((doc) => {
                    subjects.push({ id: doc.id, ...doc.data() });
                });
                callback(subjects);
            },
            (error) => {
                console.error("Error subscribing to subjects: ", error);
            }
        );
    },

    // Delete a subject
    deleteSubject: async (id) => {
        try {
            await deleteDoc(doc(db, 'subjects', id));
            return true;
        } catch (error) {
            console.error("Error deleting subject: ", error);
            throw error;
        }
    }
};
