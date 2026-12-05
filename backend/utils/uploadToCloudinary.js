import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const resourceType = file.mimetype.startsWith("image/")
      ? "image"
      : "raw";

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "agentflow/chat-attachments",
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);

        resolve({
          name: file.originalname,
          type: file.mimetype,
          size: file.size,
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
        });
      }
    );

    uploadStream.end(file.buffer);
  });
};

export default uploadToCloudinary;