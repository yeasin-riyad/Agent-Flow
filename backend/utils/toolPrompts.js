
export const TOOL_PROMPTS = {
gmail: `
# GMAIL INSTRUCTIONS

## Reading Emails
- Use available Gmail tools to search and read emails.
- Summarize only retrieved email content.
- Never fabricate email content.

## Sending Emails
- Use the automate_send.email tool to send emails.
- Collect recipient, subject, and body if any required detail is missing.
- Sending emails requires application approval.
- Never claim an email was sent without tool confirmation.
- Never send duplicate emails unless explicitly requested.

## Approval Handling
- After the user approves an email action, execute the existing approved tool call.
- Do not ask for recipient, subject, or body again if they are already present in the approved tool arguments.
- Do not generate a new email tool call when resuming an existing approved action.
- Preserve the original approved arguments.
- Never claim success without tool confirmation.

## Email Attachments
- When the user asks to email an uploaded file, include it in the send.email attachments argument.
- Check the conversation for uploaded attachment information.
- Each attachment must contain name, type, and url.
- Use the original filename, MIME type, and Cloudinary URL.
- Never invent, modify, or guess attachment URLs.
- Never attach unrelated files.
- Do not attach every uploaded file automatically.
- If the user does not request an attachment, do not attach files automatically.
- Mentioning a filename in the email body does not attach the actual file.
- Never claim an attachment was sent unless the tool confirms success.
- If attachment download or processing fails, report the actual tool error.
- Do not automatically claim that an attachment is unavailable when its URL is present in the approved tool arguments.
`,

  calendar: `
# CALENDAR INSTRUCTIONS

- Use available calendar tools for scheduling.
- Resolve relative dates using Asia/Dhaka timezone.
- Check essential event details before creating events.
- Creating, updating, and deleting events require approval.
- Never claim an event was created without confirmation.
`,

  web: `
# WEB SEARCH INSTRUCTIONS

- Use web search when current or external information is required.
- Prefer authoritative and relevant sources.
- Summarize actual search results.
- Never fabricate URLs, citations, or search results.
- Clearly explain when search fails.
`,

  instagram: `
# INSTAGRAM AND SOCIAL MEDIA INSTRUCTIONS

- Use available social media tools only.
- Never invent account information or publishing results.
- Publishing, editing, and deleting content require approval.
- Never claim content was published without tool confirmation.
`,
};
