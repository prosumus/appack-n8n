export const GROUP_FIELDS = `
	id name key description publicGroup listedGroup system roles iconId
	numberOfMembers memberIds leaderIds groupSpaceEnabled groupSpaceName
	tags { id name }
`;

export const LIST_GROUPS = `query ($listedGroupsOnly: Boolean) {
	listGroups(listedGroupsOnly: $listedGroupsOnly) { ${GROUP_FIELDS} }
}`;

export const GET_GROUP = `query ($id: ID!) {
	getGroup(id: $id) { ${GROUP_FIELDS} }
}`;

export const CREATE_GROUP = `mutation ($group: GroupInput!) {
	createGroup(group: $group) { ${GROUP_FIELDS} }
}`;

export const UPDATE_GROUP = `mutation ($id: ID!, $group: GroupInput!) {
	updateGroup(id: $id, group: $group) { ${GROUP_FIELDS} }
}`;

export const DELETE_GROUP = `mutation ($id: ID!) {
	deleteGroup(id: $id) { id name }
}`;

export const ADD_GROUP_MEMBER = `mutation ($id: ID!, $profile: ID!, $sendWelcome: Boolean) {
	addGroupMember(id: $id, profile: $profile, sendWelcome: $sendWelcome) { ${GROUP_FIELDS} }
}`;

export const DELETE_GROUP_MEMBER = `mutation ($id: ID!, $profile: ID!) {
	deleteGroupMember(id: $id, profile: $profile) { ${GROUP_FIELDS} }
}`;

export const PROMOTE_TO_GROUP_LEADER = `mutation ($id: ID!, $memberIds: [ID]!) {
	promoteToGroupLeader(id: $id, memberIds: $memberIds) { ${GROUP_FIELDS} }
}`;

export const DEMOTE_TO_GROUP_MEMBER = `mutation ($id: ID!, $memberIds: [ID]!) {
	demoteToGroupMember(id: $id, memberIds: $memberIds) { ${GROUP_FIELDS} }
}`;

export const LIST_GROUP_REQUESTS = `query {
	listGroupRequests { id groupId group { id name } inquirerId inquirer { id name firstname email } message creationDate }
}`;

export const ANSWER_GROUP_ACCESS_REQUEST = `mutation ($answer: GroupAccessRequestAnswerInput!) {
	answerGroupAccessRequest(answer: $answer)
}`;
