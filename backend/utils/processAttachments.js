
import { extractFileContent } from "./extractFileContent.js";
import { analyzeImage } from "./analyzeImage.js";
import { uploadToCloudinary } from "./uploadToCloudinary.js";

const IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
];

export const processAttachments = async (files = []) => {
  const processedAttachments = [];

  for (const file of files) {
    let extractedContent = "";

    // Image processing
    if (IMAGE_TYPES.includes(file.mimetype)) {
      extractedContent = await analyzeImage(file);
    }

    // Document processing
    else {
      extractedContent = await extractFileContent(file);
    }

    // Upload after extraction
    const uploadedFile = await uploadToCloudinary(file);

    processedAttachments.push({
      name: file.originalname,
      type: file.mimetype,
      size: file.size,
      publicId: uploadedFile.publicId,
      resourceType: uploadedFile.resourceType,
      url: uploadedFile.url,
      extractedContent,
    });
  }

  return processedAttachments;
};
