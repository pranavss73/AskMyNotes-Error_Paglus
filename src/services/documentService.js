import { db } from '../lib/firebase';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { uploadToCloudinary } from '../lib/cloudinary';

export const documentService = {
    // Upload document and attach to a subject
    uploadSyllabusDocument: async (subjectId, file) => {
        try {
            // 1. Upload to Cloudinary (returns Cloudinary details like secure_url)
            const uploadResult = await uploadToCloudinary(file, 'raw'); // 'raw' is standard for PDFs/TXTs in Cloudinary

            if (!uploadResult.secure_url) {
                throw new Error("Failed to get URL from Cloudinary");
            }

            // 2. Formulate the document metadata object
            const documentMetadata = {
                name: file.name,
                type: file.type || 'application/octet-stream',
                url: uploadResult.secure_url,
                cloudinaryId: uploadResult.public_id,
                uploadedAt: new Date().toISOString()
            };

            // 3. Update the subject document in Firestore to include this new document
            // Assuming 'syllabus' field is an array of documents
            const subjectRef = doc(db, 'subjects', subjectId);
            await updateDoc(subjectRef, {
                syllabus: arrayUnion(documentMetadata)
            });

            return documentMetadata;
        } catch (error) {
            console.error("Error in uploadSyllabusDocument:", error);
            throw error;
        }
    }
};
