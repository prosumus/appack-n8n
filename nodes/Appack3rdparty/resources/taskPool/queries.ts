/**
 * Fields of a task pool, without `description`: the appack API declares it as non-null
 * `String!`, but returns null for pools without a description. GraphQL then drops the whole
 * result with an error, so mutations never ask for it (they would fail after the change
 * was made). Read queries ask for it first and retry without it (see `withDescription`).
 */
export const TASK_POOL_FIELDS = `
	id title archived archivedAt canWrite canAdminister visibleGroupIds
	owner { id ownerType }
	stats { open inProgress blocked done canceled total overdue teamMemberCount }
	teamProfiles { id firstname name }
	tags { id name color }
`;

/** A read query with `description` (first try) and without it (fallback). */
export interface TaskPoolReadQuery {
	withDescription: string;
	withoutDescription: string;
}

function readQuery(build: (fields: string) => string): TaskPoolReadQuery {
	return {
		withDescription: build(`description ${TASK_POOL_FIELDS}`),
		withoutDescription: build(TASK_POOL_FIELDS),
	};
}

export const MY_TASK_POOLS = readQuery(
	(fields) => `query {
	myTaskPools { ${fields} }
}`,
);

export const MY_ARCHIVED_TASK_POOLS = readQuery(
	(fields) => `query {
	myArchivedTaskPools { ${fields} }
}`,
);

export const TASK_POOLS_BY_IDS = readQuery(
	(fields) => `query ($taskPoolIds: [ID!]!) {
	taskPoolsByIds(taskPoolIds: $taskPoolIds) { ${fields} }
}`,
);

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
