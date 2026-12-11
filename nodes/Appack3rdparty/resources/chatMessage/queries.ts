export const CHAT_MESSAGE_FIELDS = `
	id chatId sender from { id name } body created edited deleted pinned forwarded externalImage
	quotedMessage { id body }
	files { id name contentType contentLength downloadUrl }
`;

export const GET_CHAT_MESSAGES = `query ($channel: ID!, $order: ChatMessageOrder!, $from: String, $limit: Int) {
	getChatMessages(channel: $channel, order: $order, from: $from, limit: $limit) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const GET_CHAT_MESSAGE = `query ($id: ID!) {
	getChatMessage(id: $id) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const FIND_CHAT_MESSAGES = `query ($channel: ID!, $text: String!) {
	findChatMessages(channel: $channel, text: $text) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const PINNED_CHAT_MESSAGES = `query ($channel: ID!) {
	pinnedChatMessages(channel: $channel) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const SEND_CHAT_MESSAGE = `mutation ($channel: ID!, $message: ChatMessageInput!) {
	sendChatMessage(channel: $channel, message: $message) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const UPDATE_CHAT_MESSAGE = `mutation ($id: ID!, $update: ChatMessageUpdateInput!) {
	updateChatMessage(id: $id, update: $update) { ${CHAT_MESSAGE_FIELDS} }
}`;

export const DELETE_CHAT_MESSAGE = `mutation ($message: ID!) {
	deleteChatMessage(message: $message)
}`;
