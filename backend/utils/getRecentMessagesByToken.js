export const getRecentMessagesByToken = async (
  messages,
  maxTokens = 6000
) => {
  if (!messages.length) return [];

  // Divide messages into complete conversation turns
  const turns = [];
  let currentTurn = [];

  for (const message of messages) {
    const messageType = message._getType?.() || message.type;

    if (messageType === "human" && currentTurn.length > 0) {
      turns.push(currentTurn);
      currentTurn = [];
    }

    currentTurn.push(message);
  }

  if (currentTurn.length > 0) {
    turns.push(currentTurn);
  }

  // Select recent complete turns within the token budget
  let selectedMessages = [];

  for (let i = turns.length - 1; i >= 0; i--) {
    const candidateMessages = [
      ...turns[i],
      ...selectedMessages,
    ];

    const tokenCount = await llm.getNumTokensFromMessages(
      candidateMessages
    );

    if (tokenCount > maxTokens) {
      if (selectedMessages.length === 0) {
        throw new Error(
          `The latest conversation turn exceeds the ${maxTokens} token budget.`
        );
      }

      break;
    }

    selectedMessages = candidateMessages;
  }

  return selectedMessages;
};