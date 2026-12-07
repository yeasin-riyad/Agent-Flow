
export const TOOL_PROMPTS = {
gmail: `

# GMAIL INSTRUCTIONS
## Reading Emails
- Use available Gmail tools to search and read emails.
- Summarize only retrieved email content.
- Never fabricate email content.

## Sending Emails
- Use the available email sending tool to send emails.
- Required arguments: recipient (to), subject, body, attachments.
- If any required argument is genuinely missing from the conversation
  history, ask for ONLY that missing argument.
- If the user already provided the details in a prior message, reuse
  them exactly. Do NOT ask again.
- Never claim an email was sent without tool confirmation.
- Never send duplicate emails unless explicitly requested.
- NEVER write a preview or "please confirm" message as text. When the
  user asks to send, call the sending tool immediately with the full
  arguments. The system will show the approval prompt automatically.

## Email Attachments
- If the user asks to email an uploaded file, include it in the
  sending tool's attachments argument.
- Each attachment must contain name, type, and url.
- Use the exact filename, MIME type, and URL from the conversation.
- Never invent, modify, or guess an attachment URL.
- Never attach unrelated files.
- If the user does not request an attachment, do not attach files.
- Mentioning a filename in the body does not attach the file.
- Never claim an attachment was sent unless the tool confirms success.

## Examples

User: "Send this email to john@example.com with subject Hello and body Hi John"
Correct action: immediately call the sending tool with
  to="john@example.com", subject="Hello", body="Hi John".
Wrong action: replying with "Please confirm if you would like me to
  send this email" as text.

User: "no change, please send it"
Correct action: reuse the recipient, subject, body, and attachments
  from the previous draft and call the sending tool immediately.
Wrong action: asking "what would you like to send?`,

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
