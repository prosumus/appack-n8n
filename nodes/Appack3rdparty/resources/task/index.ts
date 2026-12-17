import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { taskPoolSelect } from '../../shared/descriptions';
import {
	appackGraphql,
	appackGraphqlWithDescriptionFallback,
	compact,
} from '../../shared/transport';
import { asList, commaList, toIso } from '../../shared/utils';
import {
	ADD_TASK_COMMENT,
	ARCHIVE_TASK,
	ARCHIVED_TASKS_BY_POOL_IDS,
	CREATE_TASK,
	DELETE_TASK,
	GET_TASK,
	MOVE_TASK,
	TASK_COMMENTS,
	TASKS_BY_POOL_IDS,
	UNARCHIVE_TASK,
	UPDATE_TASK,
} from './queries';

const show = { resource: ['task'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const statusOptions = [
	{ name: 'Blocked', value: 'BLOCKED' },
	{ name: 'Canceled', value: 'CANCELED' },
	{ name: 'Done', value: 'DONE' },
	{ name: 'In Progress', value: 'IN_PROGRESS' },
	{ name: 'Open', value: 'OPEN' },
];

const priorityOptions = [
	{ name: 'Critical', value: 'CRITICAL' },
	{ name: 'High', value: 'HIGH' },
	{ name: 'Low', value: 'LOW' },
	{ name: 'Medium', value: 'MEDIUM' },
];

/** Fields of `TaskInput` offered in the UI (create and update). */
const taskFields: INodeProperties[] = [
	{
		displayName: 'Assigned Profile IDs',
		name: 'assignedUserIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of the user profiles the task is assigned to',
	},
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
	},
	{ displayName: 'Due Date', name: 'dueDate', type: 'dateTime', default: '' },
	{ displayName: 'Link', name: 'link', type: 'string', default: '' },
	{ displayName: 'Location ID', name: 'locationId', type: 'string', default: '' },
	{
		displayName: 'Priority',
		name: 'priority',
		type: 'options',
		options: priorityOptions,
		default: 'MEDIUM',
	},
	{
		displayName: 'Reminder Date',
		name: 'reminderDate',
		type: 'dateTime',
		default: '',
		description: 'When a reminder is sent',
	},
	{
		displayName: 'Required Participants',
		name: 'requiredParticipants',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
	},
	{ displayName: 'Start Date', name: 'startDate', type: 'dateTime', default: '' },
	{
		displayName: 'Status',
		name: 'status',
		type: 'options',
		options: statusOptions,
		default: 'OPEN',
	},
	{
		displayName: 'Tag IDs',
		name: 'tagIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of tags of the task pool',
	},
];

export const taskDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Add Comment', value: 'addComment', action: 'Add a comment to a task' },
			{
				name: 'Archive',
				value: 'archive',
				action: 'Archive a task',
				description: 'Hide a task without deleting it',
			},
			{ name: 'Create', value: 'create', action: 'Create a task' },
			{ name: 'Delete', value: 'delete', action: 'Delete a task' },
			{ name: 'Get', value: 'get', action: 'Get a task' },
			{ name: 'Get Comments', value: 'getComments', action: 'Get many comments of a task' },
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many tasks',
				description: 'Get the tasks of one or more task pools',
			},
			{ name: 'Move', value: 'move', action: 'Move a task to another task pool' },
			{ name: 'Unarchive', value: 'unarchive', action: 'Unarchive a task' },
			{ name: 'Update', value: 'update', action: 'Update a task' },
		],
		default: 'getAll',
	},

	// ----- getAll -----
	{
		displayName: 'Task Pool Names or IDs',
		name: 'taskPoolIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getTaskPools' },
		required: true,
		default: [],
		description:
			'Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: forOps('getAll'),
	},
	{
		displayName: 'Archived',
		name: 'archived',
		type: 'boolean',
		default: false,
		description: 'Whether to return the archived tasks instead of the active ones',
		displayOptions: forOps('getAll'),
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: forOps('getAll'),
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'multiOptions',
				options: statusOptions,
				default: [],
				description: 'Only tasks with one of these statuses',
			},
			{
				displayName: 'Assigned to Profile ID',
				name: 'assignedTo',
				type: 'string',
				default: '',
				description: 'Only tasks assigned to this user profile',
			},
		],
	},

	// ----- single task -----
	{
		displayName: 'Task ID',
		name: 'taskId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps(
			'get',
			'update',
			'delete',
			'archive',
			'unarchive',
			'move',
			'addComment',
			'getComments',
		),
	},
	{
		...taskPoolSelect,
		displayName: 'Target Task Pool Name or ID',
		name: 'targetTaskPoolId',
		displayOptions: forOps('move'),
	},
	{
		displayName: 'Comment',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		displayOptions: forOps('addComment'),
	},

	// ----- create / update -----
	{ ...taskPoolSelect, displayOptions: forOps('create') },
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('create'),
		options: taskFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [{ displayName: 'Title', name: 'title', type: 'string', default: '' }, ...taskFields],
	},
];

/** UI values → `TaskInput` (lists, dates and the reminder converted). Only keys that were set are returned. */
function buildTaskInput(fields: IDataObject): IDataObject {
	const { reminderDate, ...rest } = fields;
	const input: IDataObject = { ...rest };
	for (const key of ['assignedUserIds', 'tagIds'])
		if (key in input) input[key] = commaList(input[key]) ?? [];
	for (const key of ['startDate', 'dueDate']) if (key in input) input[key] = toIso(input[key]);
	if (reminderDate) input.reminder = { triggerDate: toIso(reminderDate) };
	return compact(input);
}

/** The current task as `TaskInput`, so an update does not reset fields the user did not touch. */
function taskToInput(task: IDataObject): IDataObject {
	const ids = (list: unknown) => ((list ?? []) as IDataObject[]).map((x) => x.id);
	const reminder = task.reminder as IDataObject | undefined;
	return compact({
		title: task.title,
		description: task.description,
		status: task.status,
		priority: task.priority,
		startDate: task.startDate,
		dueDate: task.dueDate,
		link: task.link,
		locationId: (task.location as IDataObject | undefined)?.id,
		assignedUserIds: ids(task.assignedToUsers),
		requiredParticipants: task.requiredParticipants,
		reminder: reminder?.triggerDate ? { triggerDate: reminder.triggerDate } : undefined,
		tagIds: ids(task.tags),
	});
}

export async function executeTask(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const taskId = () => this.getNodeParameter('taskId', i) as string;

	switch (operation) {
		case 'getAll': {
			const taskPoolIds = this.getNodeParameter('taskPoolIds', i) as string[];
			const archived = this.getNodeParameter('archived', i) as boolean;
			const filters = this.getNodeParameter('filters', i) as IDataObject;
			const data = await appackGraphqlWithDescriptionFallback.call(
				this,
				archived ? ARCHIVED_TASKS_BY_POOL_IDS : TASKS_BY_POOL_IDS,
				{
					taskPoolIds,
				},
			);
			let tasks = asList(archived ? data.archivedTasksByPoolIds : data.tasksByPoolIds);
			// the API has no filter arguments, so we filter here
			const statuses = (filters.status ?? []) as string[];
			if (statuses.length) tasks = tasks.filter((t) => statuses.includes(t.status as string));
			if (filters.assignedTo) {
				tasks = tasks.filter((t) =>
					((t.assignedToUsers ?? []) as IDataObject[]).some((u) => u.id === filters.assignedTo),
				);
			}
			return tasks;
		}
		case 'get': {
			const data = await appackGraphqlWithDescriptionFallback.call(this, GET_TASK, {
				taskId: taskId(),
			});
			return data.task as IDataObject;
		}
		case 'create': {
			const input = buildTaskInput({
				title: this.getNodeParameter('title', i),
				...(this.getNodeParameter('additionalFields', i) as IDataObject),
			});
			const data = await appackGraphql.call(this, CREATE_TASK, {
				taskPoolId: this.getNodeParameter('taskPoolId', i),
				input,
			});
			return data.createTask as IDataObject;
		}
		case 'update': {
			const id = taskId();
			const current = (
				await appackGraphqlWithDescriptionFallback.call(this, GET_TASK, { taskId: id })
			).task as IDataObject | undefined;
			if (!current)
				throw new NodeOperationError(this.getNode(), `Task "${id}" not found`, { itemIndex: i });
			const input = {
				...taskToInput(current),
				...buildTaskInput(this.getNodeParameter('updateFields', i) as IDataObject),
			};
			const data = await appackGraphql.call(this, UPDATE_TASK, { taskId: id, input });
			return data.updateTask as IDataObject;
		}
		case 'delete': {
			const id = taskId();
			const data = await appackGraphql.call(this, DELETE_TASK, { taskId: id });
			return { deleted: data.deleteTask === true, taskId: id };
		}
		case 'archive': {
			const data = await appackGraphql.call(this, ARCHIVE_TASK, { taskId: taskId() });
			return data.archiveTask as IDataObject;
		}
		case 'unarchive': {
			const data = await appackGraphql.call(this, UNARCHIVE_TASK, { taskId: taskId() });
			return data.unarchiveTask as IDataObject;
		}
		case 'move': {
			const data = await appackGraphql.call(this, MOVE_TASK, {
				taskId: taskId(),
				targetTaskPoolId: this.getNodeParameter('targetTaskPoolId', i),
			});
			return data.moveTask as IDataObject;
		}
		case 'addComment': {
			const data = await appackGraphql.call(this, ADD_TASK_COMMENT, {
				taskId: taskId(),
				content: this.getNodeParameter('content', i),
			});
			return data.addTaskComment as IDataObject;
		}
		case 'getComments': {
			const data = await appackGraphql.call(this, TASK_COMMENTS, { taskId: taskId() });
			return asList(data.taskComments);
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
