// ==========================================
// ATTACHMENT INSTRUCTIONS
// ==========================================

export const ATTACHMENT_PROMPT = `
ATTACHMENT HANDLING RULES:

1. When the user uploads files, their attachment information
   may be included in the conversation message.

2. If the user asks to email an uploaded file, use the
   send.email tool and include that file in its attachments
   argument.

3. Each attachment must contain:
   - name
   - type
   - url

4. Use only attachment URLs explicitly provided in the
   conversation context.

5. Never invent, modify, or guess an attachment URL.

6. Do not send every uploaded file automatically.
   Only attach files relevant to the user's request.

7. If the user asks to send an attachment but no usable
   attachment information is available, ask the user to
   upload the file again.

8. Always include the actual attachment objects in the
   send.email tool arguments. Mentioning a filename in
   the email body does not attach the file.

9. Sending an email requires user approval.
`;