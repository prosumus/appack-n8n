/** Fields that also exist in `ChatChannelInput`, needed to update a channel without losing settings. */
export const CHAT_CHANNEL_INPUT_FIELDS = `
	active requiresJoinApproval iconId iconUrl backgroundImageId backgroundColor label pinCode readOnly
	allowPseudonyms visibleByProfileRoles visibleByDepartments visibleByGroups autoSubscribedRoles
	autoSubscribedGroups directAdminProfilesIds adminGroupId historyVisible allowReactions hardDelete
	supportRelatedProfiles liveTicker
`;

export const CHAT_CHANNEL_FIELDS = `
	id componentId description subscriptionsCount directConversation multiUserConversation
	${CHAT_CHANNEL_INPUT_FIELDS}
`;

export const GET_CHAT_CHANNELS = `query {
	getChatChannels { ${CHAT_CHANNEL_FIELDS} }
}`;

export const GET_CHAT_CHANNEL = `query ($channelId: ID!) {
	getChatChannel(channelId: $channelId) { ${CHAT_CHANNEL_FIELDS} }
}`;

export const CREATE_CHAT_CHANNEL = `mutation ($input: ChatChannelInput!) {
	createChatChannel(input: $input) { ${CHAT_CHANNEL_FIELDS} }
}`;

export const UPDATE_CHAT_CHANNEL = `mutation ($id: ID!, $input: ChatChannelInput!) {
	updateChatChannel(id: $id, input: $input) { ${CHAT_CHANNEL_FIELDS} }
}`;

/** Only the settings that `ChatChannelInput` accepts. */
export const GET_CHAT_CHANNEL_SETTINGS = `query ($channelId: ID!) {
	getChatChannel(channelId: $channelId) { ${CHAT_CHANNEL_INPUT_FIELDS} }
}`;

export const REMOVE_CHAT_CHANNEL = `mutation ($id: ID!) {
	removeChatChannel(id: $id)
}`;
