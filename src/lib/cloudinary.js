/**
 * Cloudinary Helper Methods
 * 
 * Note: Since this is a client application, it's unsafe to embed the Cloudinary API Secret directly.
 * For client-side uploads, Cloudinary recommends setting up an "Unsigned Upload Preset"
 * in the Cloudinary Settings -> Upload interface.
 * 
 * Replace `VITE_CLOUDINARY_UPLOAD_PRESET` in the .env file with your Unsigned Preset name.
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'ddp8yrkpx';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'unsigned_preset'; // You must create this in Cloudinary

export const uploadToCloudinary = async (file, resourceType = 'auto') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    try {
        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
            {
                method: 'POST',
                body: formData,
            }
        );

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || 'Failed to upload to Cloudinary');
        }

        const data = await response.json();
        return data; // Returns object containing secure_url, public_id, etc.
    } catch (error) {
        console.error('Cloudinary upload error:', error);
        throw error;
    }
};
