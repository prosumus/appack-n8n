export const TASK_POOL_FIELDS = `
	id title description archived archivedAt canWrite canAdminister visibleGroupIds
	owner { id ownerType }
	stats { open inProgress blocked done canceled total overdue teamMemberCount }
	teamProfiles { id firstname name }
	tags { id name color }
`;

export const MY_TASK_POOLS = `query {
	myTaskPools { ${TASK_POOL_FIELDS} }
}`;

export const MY_ARCHIVED_TASK_POOLS = `query {
	myArchivedTaskPools { ${TASK_POOL_FIELDS} }
}`;

export const TASK_POOLS_BY_IDS = `query ($taskPoolIds: [ID!]!) {
	taskPoolsByIds(taskPoolIds: $taskPoolIds) { ${TASK_POOL_FIELDS} }
}`;

export const CREATE_TASK_POOL = `mutation ($contextId: ID!, $input: TaskPoolInput!) {
	createTaskPool(contextId: $contextId, input: $input) { ${TASK_POOL_FIELDS} }
}`;

export const UPDATE_TASK_POOL = `mutation ($taskPoolId: ID!, $input: TaskPoolInput!) {
	updateTaskPool(taskPoolId: $taskPoolId, input: $input) { ${TASK_POOL_FIELDS} }
}`;

export const DELETE_TASK_POOL = `mutation ($taskPoolId: ID!) {
	deleteTaskPool(taskPoolId: $taskPoolId)
}`;

export const ARCHIVE_TASK_POOL = `mutation ($taskPoolId: ID!) {
	archiveTaskPool(taskPoolId: $taskPoolId) { ${TASK_POOL_FIELDS} }
}`;

export const UNARCHIVE_TASK_POOL = `mutation ($taskPoolId: ID!) {
	unarchiveTaskPool(taskPoolId: $taskPoolId) { ${TASK_POOL_FIELDS} }
}`;

export const ADD_TASK_POOL_TEAM_MEMBER = `mutation ($taskPoolId: ID!, $profileId: ID!) {
	addTaskPoolTeamMember(taskPoolId: $taskPoolId, profileId: $profileId) { ${TASK_POOL_FIELDS} }
}`;

export const REMOVE_TASK_POOL_TEAM_MEMBER = `mutation ($taskPoolId: ID!, $profileId: ID!) {
	removeTaskPoolTeamMember(taskPoolId: $taskPoolId, profileId: $profileId) { ${TASK_POOL_FIELDS} }
}`;
