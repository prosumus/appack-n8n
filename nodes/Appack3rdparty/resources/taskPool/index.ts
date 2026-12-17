import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { taskPoolSelect } from '../../shared/descriptions';
import {
	appackGraphql,
	appackGraphqlWithDescriptionFallback,
	compact,
} from '../../shared/transport';
import { asList, commaList } from '../../shared/utils';
import {
	ADD_TASK_POOL_TEAM_MEMBER,
	ARCHIVE_TASK_POOL,
	CREATE_TASK_POOL,
	DELETE_TASK_POOL,
	MY_ARCHIVED_TASK_POOLS,
	MY_TASK_POOLS,
	REMOVE_TASK_POOL_TEAM_MEMBER,
	TASK_POOLS_BY_IDS,
	UNARCHIVE_TASK_POOL,
	UPDATE_TASK_POOL,
} from './queries';

const show = { resource: ['taskPool'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const poolFields: INodeProperties[] = [
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
	},
	{ displayName: 'Preview Image ID', name: 'previewImageId', type: 'string', default: '' },
	{
		displayName: 'Visible for Group IDs',
		name: 'visibleGroupIds',
		type: 'string',
		default: '',
		description: 'Comma-separated group IDs. Empty = visible for all.',
	},
];

export const taskPoolDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Add Team Member',
				value: 'addTeamMember',
				action: 'Add a team member to a task pool',
			},
			{
				name: 'Archive',
				value: 'archive',
				action: 'Archive a task pool',
				description: 'Archive a task pool with all its tasks',
			},
			{ name: 'Create', value: 'create', action: 'Create a task pool' },
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a task pool',
				description: 'Delete a task pool with all its tasks',
			},
			{ name: 'Get', value: 'get', action: 'Get a task pool' },
			{ name: 'Get Many', value: 'getAll', action: 'Get many task pools' },
			{
				name: 'Remove Team Member',
				value: 'removeTeamMember',
				action: 'Remove a team member from a task pool',
			},
			{ name: 'Unarchive', value: 'unarchive', action: 'Unarchive a task pool' },
			{ name: 'Update', value: 'update', action: 'Update a task pool' },
		],
		default: 'getAll',
	},
	{
		...taskPoolSelect,
		displayOptions: forOps(
			'get',
			'update',
			'delete',
			'archive',
			'unarchive',
			'addTeamMember',
			'removeTeamMember',
		),
	},
	{
		displayName: 'Archived',
		name: 'archived',
		type: 'boolean',
		default: false,
		description: 'Whether to return the archived task pools instead of the active ones',
		displayOptions: forOps('getAll'),
	},
	{
		displayName: 'Profile ID',
		name: 'profileId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('addTeamMember', 'removeTeamMember'),
	},

	// ----- create / update -----
	{
		displayName: 'Context ID',
		name: 'contextId',
		type: 'string',
		required: true,
		default: '',
		description: 'ID of the task management module or of the group space the pool belongs to',
		displayOptions: forOps('create'),
	},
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
		options: poolFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [{ displayName: 'Title', name: 'title', type: 'string', default: '' }, ...poolFields],
	},
];

function buildPoolInput(fields: IDataObject): IDataObject {
	const input = { ...fields };
	if ('visibleGroupIds' in input) input.visibleGroupIds = commaList(input.visibleGroupIds) ?? [];
	return input;
}

export async function executeTaskPool(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const taskPoolId = () => this.getNodeParameter('taskPoolId', i) as string;
	const getPool = async (id: string) => {
		const pools = asList(
			(
				await appackGraphqlWithDescriptionFallback.call(this, TASK_POOLS_BY_IDS, {
					taskPoolIds: [id],
				})
			).taskPoolsByIds,
		);
		if (!pools.length)
			throw new NodeOperationError(this.getNode(), `Task pool "${id}" not found`, { itemIndex: i });
		return pools[0];
	};

	switch (operation) {
		case 'getAll': {
			const archived = this.getNodeParameter('archived', i) as boolean;
			const data = await appackGraphqlWithDescriptionFallback.call(
				this,
				archived ? MY_ARCHIVED_TASK_POOLS : MY_TASK_POOLS,
			);
			return asList(archived ? data.myArchivedTaskPools : data.myTaskPools);
		}
		case 'get':
			return await getPool(taskPoolId());
		case 'create': {
			const input = compact(
				buildPoolInput({
					title: this.getNodeParameter('title', i),
					...(this.getNodeParameter('additionalFields', i) as IDataObject),
				}),
			);
			const data = await appackGraphql.call(this, CREATE_TASK_POOL, {
				contextId: this.getNodeParameter('contextId', i),
				input,
			});
			return data.createTaskPool as IDataObject;
		}
		case 'update': {
			// TaskPoolInput requires the title, so we start from the current pool.
			const id = taskPoolId();
			const current = await getPool(id);
			const input = Object.fromEntries(
				Object.entries({
					title: current.title,
					description: current.description,
					visibleGroupIds: current.visibleGroupIds,
					...buildPoolInput(this.getNodeParameter('updateFields', i) as IDataObject),
				}).filter(([, v]) => v !== null && v !== undefined),
			);
			const data = await appackGraphql.call(this, UPDATE_TASK_POOL, { taskPoolId: id, input });
			return data.updateTaskPool as IDataObject;
		}
		case 'delete': {
			const id = taskPoolId();
			const data = await appackGraphql.call(this, DELETE_TASK_POOL, { taskPoolId: id });
			return { deleted: data.deleteTaskPool === true, taskPoolId: id };
		}
		case 'archive': {
			const data = await appackGraphql.call(this, ARCHIVE_TASK_POOL, { taskPoolId: taskPoolId() });
			return data.archiveTaskPool as IDataObject;
		}
		case 'unarchive': {
			const data = await appackGraphql.call(this, UNARCHIVE_TASK_POOL, {
				taskPoolId: taskPoolId(),
			});
			return data.unarchiveTaskPool as IDataObject;
		}
		case 'addTeamMember': {
			const data = await appackGraphql.call(this, ADD_TASK_POOL_TEAM_MEMBER, {
				taskPoolId: taskPoolId(),
				profileId: this.getNodeParameter('profileId', i),
			});
			return data.addTaskPoolTeamMember as IDataObject;
		}
		case 'removeTeamMember': {
			const data = await appackGraphql.call(this, REMOVE_TASK_POOL_TEAM_MEMBER, {
				taskPoolId: taskPoolId(),
				profileId: this.getNodeParameter('profileId', i),
			});
			return data.removeTaskPoolTeamMember as IDataObject;
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
