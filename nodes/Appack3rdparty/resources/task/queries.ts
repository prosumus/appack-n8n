export const TASK_FIELDS = `
	id title description status priority startDate dueDate link requiredParticipants
	archived archivedAt commentCount
	taskPool { id title }
	location { id title }
	assignedToUsers { id firstname name }
	reminder { triggerDate triggered }
	tags { id name color }
	checklists { id name items { id name checked } }
`;

export const TASKS_BY_POOL_IDS = `query ($taskPoolIds: [ID!]!) {
	tasksByPoolIds(taskPoolIds: $taskPoolIds) { ${TASK_FIELDS} }
}`;

export const ARCHIVED_TASKS_BY_POOL_IDS = `query ($taskPoolIds: [ID!]!) {
	archivedTasksByPoolIds(taskPoolIds: $taskPoolIds) { ${TASK_FIELDS} }
}`;

export const GET_TASK = `query ($taskId: ID!) {
	task(taskId: $taskId) { ${TASK_FIELDS} }
}`;

export const CREATE_TASK = `mutation ($taskPoolId: ID!, $input: TaskInput!) {
	createTask(taskPoolId: $taskPoolId, input: $input) { ${TASK_FIELDS} }
}`;

export const UPDATE_TASK = `mutation ($taskId: ID!, $input: TaskInput!) {
	updateTask(taskId: $taskId, input: $input) { ${TASK_FIELDS} }
}`;

export const DELETE_TASK = `mutation ($taskId: ID!) {
	deleteTask(taskId: $taskId)
}`;

export const ARCHIVE_TASK = `mutation ($taskId: ID!) {
	archiveTask(taskId: $taskId) { ${TASK_FIELDS} }
}`;

export const UNARCHIVE_TASK = `mutation ($taskId: ID!) {
	unarchiveTask(taskId: $taskId) { ${TASK_FIELDS} }
}`;

export const MOVE_TASK = `mutation ($taskId: ID!, $targetTaskPoolId: ID!) {
	moveTask(taskId: $taskId, targetTaskPoolId: $targetTaskPoolId) { ${TASK_FIELDS} }
}`;

export const ADD_TASK_COMMENT = `mutation ($taskId: ID!, $content: String!) {
	addTaskComment(taskId: $taskId, content: $content) { ${TASK_FIELDS} }
}`;

export const TASK_COMMENTS = `query ($taskId: ID!) {
	taskComments(taskId: $taskId) { id content creatorProfileId creatorName createdAt }
}`;
