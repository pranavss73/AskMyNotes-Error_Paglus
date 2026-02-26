import { db } from '../lib/firebase';
import { collection, addDoc, getDocs, doc, updateDoc, serverTimestamp, query, orderBy, onSnapshot } from 'firebase/firestore';

export const chatService = {
    // Create a new chat session
    createSession: async (subjectId, title = "New Chat") => {
        try {
            const sessionRef = collection(db, `subjects/${subjectId}/sessions`);
            const newSession = {
                title,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };
            const docRef = await addDoc(sessionRef, newSession);
            return { id: docRef.id, ...newSession };
        } catch (error) {
            console.error("Error creating session: ", error);
            throw error;
        }
    },

    // Get all sessions for a subject
    getSessions: async (subjectId) => {
        try {
            const sessionRef = collection(db, `subjects/${subjectId}/sessions`);
            const q = query(sessionRef, orderBy('updatedAt', 'desc'));
            const querySnapshot = await getDocs(q);
            const sessions = [];
            querySnapshot.forEach((doc) => {
                sessions.push({ id: doc.id, ...doc.data() });
            });
            return sessions;
        } catch (error) {
            console.error("Error fetching sessions: ", error);
            throw error;
        }
    },

    // Save a new message to a specific session's subcollection
    sendMessage: async (subjectId, sessionId, role, text, attachmentUrl = null, ragData = {}) => {
        try {
            const messagesRef = collection(db, `subjects/${subjectId}/sessions/${sessionId}/messages`);
            const newMsg = {
                role,
                text,
                timestamp: serverTimestamp(),
                ...ragData
            };

            if (attachmentUrl) {
                newMsg.attachmentUrl = attachmentUrl;
            }

            const docRef = await addDoc(messagesRef, newMsg);

            // Update session's updatedAt timestamp
            try {
                const sessionDocRef = doc(db, `subjects/${subjectId}/sessions`, sessionId);
                await updateDoc(sessionDocRef, { updatedAt: serverTimestamp() });
            } catch (e) {
                console.warn("Could not update session timestamp", e);
            }

            return { id: docRef.id, ...newMsg };
        } catch (error) {
            console.error("Error sending message: ", error);
            throw error;
        }
    },

    // Update an existing message
    updateMessage: async (subjectId, sessionId, messageId, updates) => {
        try {
            const messageRef = doc(db, `subjects/${subjectId}/sessions/${sessionId}/messages`, messageId);
            await updateDoc(messageRef, updates);
        } catch (error) {
            console.error("Error updating message: ", error);
            throw error;
        }
    },

    // Get all previous messages for a specific session
    getChatHistory: async (subjectId, sessionId) => {
        try {
            const messagesRef = collection(db, `subjects/${subjectId}/sessions/${sessionId}/messages`);
            const q = query(messagesRef, orderBy('timestamp', 'asc'));
            const querySnapshot = await getDocs(q);

            const messages = [];
            querySnapshot.forEach((doc) => {
                messages.push({ id: doc.id, ...doc.data() });
            });
            return messages;
        } catch (error) {
            console.error("Error fetching chat history: ", error);
            throw error;
        }
    },

    // Real-time listener for new messages in a specific session
    subscribeToChat: (subjectId, sessionId, callback) => {
        if (!sessionId) return () => { };

        const messagesRef = collection(db, `subjects/${subjectId}/sessions/${sessionId}/messages`);
        const q = query(messagesRef, orderBy('timestamp', 'asc'));

        return onSnapshot(q, (snapshot) => {
            const messages = [];
            snapshot.forEach((doc) => {
                messages.push({ id: doc.id, ...doc.data() });
            });
            callback(messages);
        });
    }
};
