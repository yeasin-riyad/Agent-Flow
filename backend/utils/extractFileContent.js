
import pdf from "pdf-parse";
import mammoth from "mammoth";
import XLSX from "xlsx";

const MAX_EXTRACTED_CHARS = 30000;

const truncateText = (text) => {
  if (text.length <= MAX_EXTRACTED_CHARS) {
    return text;
  }

  return `${text.slice(0, MAX_EXTRACTED_CHARS)}

[NOTICE: Extracted content was truncated because the file exceeded the processing limit.]`;
};

export const extractFileContent = async (file) => {
  const { buffer, mimetype, originalname } = file;

  if (!buffer) {
    throw new Error(`Buffer missing for ${originalname}`);
  }

  let extractedText = "";

  // PDF
  if (mimetype === "application/pdf") {
    const result = await pdf(buffer);

    extractedText = result.text;
  }

  // DOCX
  else if (
    mimetype ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      buffer,
    });

    extractedText = result.value;
  }

  // DOC
  else if (
    mimetype === "application/msword"
  ) {
    throw new Error(
      "Legacy DOC files are not supported yet. Please convert the file to DOCX."
    );
  }

  // XLSX / XLS
  else if (
    mimetype ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mimetype === "application/vnd.ms-excel"
  ) {
    const workbook = XLSX.read(buffer, {
      type: "buffer",
    });

    extractedText = workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];

      const sheetText = XLSX.utils.sheet_to_csv(sheet);

      return `
Sheet: ${sheetName}

${sheetText}
`;
    }).join("\n\n");
  }

  // TXT
  else if (mimetype === "text/plain") {
    extractedText = buffer.toString("utf-8");
  }

  else {
    throw new Error(
      `Unsupported file type: ${mimetype}`
    );
  }

  if (!extractedText.trim()) {
    return `[No readable text found in ${originalname}. The file may contain scanned pages or images.]`;
  }

  return truncateText(extractedText);
};
