import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { groupSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, commaList } from '../../shared/utils';
import {
	ADD_GROUP_MEMBER,
	ANSWER_GROUP_ACCESS_REQUEST,
	CREATE_GROUP,
	DELETE_GROUP,
	DELETE_GROUP_MEMBER,
	DEMOTE_TO_GROUP_MEMBER,
	GET_GROUP,
	LIST_GROUP_REQUESTS,
	LIST_GROUPS,
	PROMOTE_TO_GROUP_LEADER,
	UPDATE_GROUP,
} from './queries';

const show = { resource: ['group'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const LIST_FIELDS = ['memberIds', 'leaderIds', 'roles', 'tagIds'];

/** Fields of `GroupInput` offered in the UI (create and update). */
const groupFields: INodeProperties[] = [
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
	},
	{
		displayName: 'Group Space Enabled',
		name: 'groupSpaceEnabled',
		type: 'boolean',
		default: false,
		description: 'Whether the group has a group space (files, calendar, ...)',
	},
	{
		displayName: 'Key',
		name: 'key',
		type: 'string',
		default: '',
		description: 'Short key, used e.g. when importing user profiles from Excel',
	},
	{
		displayName: 'Leader Profile IDs',
		name: 'leaderIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of the group leaders',
	},
	{
		displayName: 'Listed Group',
		name: 'listedGroup',
		type: 'boolean',
		default: false,
		description: 'Whether the group is listed in the app',
	},
	{
		displayName: 'Member Profile IDs',
		name: 'memberIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of the members. On update this replaces all members.',
	},
	{
		displayName: 'Public Group',
		name: 'publicGroup',
		type: 'boolean',
		default: false,
		description: 'Whether users can join without invitation or request',
	},
	{
		displayName: 'Role Keys',
		name: 'roles',
		type: 'string',
		default: '',
		description:
			'Comma-separated role keys. Holders of these roles are members of the group (role-based group).',
	},
	{
		displayName: 'Tag IDs',
		name: 'tagIds',
		type: 'string',
		default: '',
		description: 'Comma-separated tag IDs',
	},
];

export const groupDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Add Member', value: 'addMember', action: 'Add a member to a group' },
			{
				name: 'Answer Access Request',
				value: 'answerAccessRequest',
				action: 'Answer a group access request',
				description: 'Allow or deny a request to join a group',
			},
			{ name: 'Create', value: 'create', action: 'Create a group' },
			{ name: 'Delete', value: 'delete', action: 'Delete a group' },
			{ name: 'Demote Leaders', value: 'demoteLeaders', action: 'Demote group leaders to members' },
			{ name: 'Get', value: 'get', action: 'Get a group' },
			{
				name: 'Get Access Requests',
				value: 'getAccessRequests',
				action: 'Get many group access requests',
				description: 'Get the open requests to join a group',
			},
			{ name: 'Get Many', value: 'getAll', action: 'Get many groups' },
			{
				name: 'Promote to Leaders',
				value: 'promoteLeaders',
				action: 'Promote members to group leaders',
			},
			{ name: 'Remove Member', value: 'removeMember', action: 'Remove a member from a group' },
			{ name: 'Update', value: 'update', action: 'Update a group' },
		],
		default: 'getAll',
	},
	{
		...groupSelect,
		displayOptions: forOps(
			'get',
			'update',
			'delete',
			'addMember',
			'removeMember',
			'promoteLeaders',
			'demoteLeaders',
		),
	},

	// ----- getAll -----
	{
		displayName: 'Listed Groups Only',
		name: 'listedGroupsOnly',
		type: 'boolean',
		default: false,
		description: 'Whether to return only the groups that are listed in the app',
		displayOptions: forOps('getAll'),
	},

	// ----- members -----
	{
		displayName: 'Profile ID',
		name: 'profileId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('addMember', 'removeMember'),
	},
	{
		displayName: 'Send Welcome Message',
		name: 'sendWelcome',
		type: 'boolean',
		default: false,
		description: 'Whether the new member gets a welcome message',
		displayOptions: forOps('addMember'),
	},
	{
		displayName: 'Profile IDs',
		name: 'memberIds',
		type: 'string',
		required: true,
		default: '',
		description: 'Comma-separated IDs of group members',
		displayOptions: forOps('promoteLeaders', 'demoteLeaders'),
	},

	// ----- access requests -----
	{
		displayName: 'Request ID',
		name: 'requestId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('answerAccessRequest'),
	},
	{
		displayName: 'Answer',
		name: 'answer',
		type: 'options',
		options: [
			{ name: 'Allow', value: 'ALLOW' },
			{ name: 'Deny', value: 'DENY' },
		],
		default: 'ALLOW',
		displayOptions: forOps('answerAccessRequest'),
	},
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		default: '',
		description: 'Message for the person who asked to join',
		displayOptions: forOps('answerAccessRequest'),
	},

	// ----- create / update -----
	{
		displayName: 'Name',
		name: 'name',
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
		options: groupFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [{ displayName: 'Name', name: 'name', type: 'string', default: '' }, ...groupFields],
	},
];

function buildGroupInput(fields: IDataObject): IDataObject {
	const input = { ...fields };
	for (const key of LIST_FIELDS) if (key in input) input[key] = commaList(input[key]) ?? [];
	return input;
}

export async function executeGroup(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const id = () => this.getNodeParameter('groupId', i) as string;

	switch (operation) {
		case 'getAll': {
			const listedGroupsOnly = this.getNodeParameter('listedGroupsOnly', i) as boolean;
			const data = await appackGraphql.call(this, LIST_GROUPS, { listedGroupsOnly });
			return asList(data.listGroups);
		}
		case 'get': {
			const data = await appackGraphql.call(this, GET_GROUP, { id: id() });
			return data.getGroup as IDataObject;
		}
		case 'create': {
			const group = compact(
				buildGroupInput({
					name: this.getNodeParameter('name', i),
					...(this.getNodeParameter('additionalFields', i) as IDataObject),
				}),
			);
			const data = await appackGraphql.call(this, CREATE_GROUP, { group });
			return data.createGroup as IDataObject;
		}
		case 'update': {
			// GroupInput holds the whole group (name is required), so we start from the current values.
			const groupId = id();
			const current = (await appackGraphql.call(this, GET_GROUP, { id: groupId })).getGroup as
				| IDataObject
				| undefined;
			if (!current)
				throw new NodeOperationError(this.getNode(), `Group "${groupId}" not found`, {
					itemIndex: i,
				});

			const tags = (current.tags ?? []) as IDataObject[];
			const base: IDataObject = {
				name: current.name,
				key: current.key,
				description: current.description,
				publicGroup: current.publicGroup,
				listedGroup: current.listedGroup,
				roles: current.roles,
				iconId: current.iconId,
				memberIds: current.memberIds,
				leaderIds: current.leaderIds,
				groupSpaceEnabled: current.groupSpaceEnabled,
				tagIds: tags.map((t) => t.id),
			};
			const updates = buildGroupInput(this.getNodeParameter('updateFields', i) as IDataObject);
			const group = Object.fromEntries(
				Object.entries({ ...base, ...updates }).filter(([, v]) => v !== null && v !== undefined),
			);
			const data = await appackGraphql.call(this, UPDATE_GROUP, { id: groupId, group });
			return data.updateGroup as IDataObject;
		}
		case 'delete': {
			const data = await appackGraphql.call(this, DELETE_GROUP, { id: id() });
			return { deleted: true, ...(data.deleteGroup as IDataObject) };
		}
		case 'addMember': {
			const data = await appackGraphql.call(this, ADD_GROUP_MEMBER, {
				id: id(),
				profile: this.getNodeParameter('profileId', i),
				sendWelcome: this.getNodeParameter('sendWelcome', i),
			});
			return data.addGroupMember as IDataObject;
		}
		case 'removeMember': {
			const data = await appackGraphql.call(this, DELETE_GROUP_MEMBER, {
				id: id(),
				profile: this.getNodeParameter('profileId', i),
			});
			return data.deleteGroupMember as IDataObject;
		}
		case 'promoteLeaders':
		case 'demoteLeaders': {
			const memberIds = commaList(this.getNodeParameter('memberIds', i)) ?? [];
			const query =
				operation === 'promoteLeaders' ? PROMOTE_TO_GROUP_LEADER : DEMOTE_TO_GROUP_MEMBER;
			const data = await appackGraphql.call(this, query, { id: id(), memberIds });
			return (
				operation === 'promoteLeaders' ? data.promoteToGroupLeader : data.demoteToGroupMember
			) as IDataObject;
		}
		case 'getAccessRequests': {
			const data = await appackGraphql.call(this, LIST_GROUP_REQUESTS);
			return asList(data.listGroupRequests);
		}
		case 'answerAccessRequest': {
			const requestId = this.getNodeParameter('requestId', i) as string;
			const answer = compact({
				requestId,
				answer: this.getNodeParameter('answer', i),
				message: this.getNodeParameter('message', i),
			});
			const data = await appackGraphql.call(this, ANSWER_GROUP_ACCESS_REQUEST, { answer });
			return { requestId, answer: answer.answer, success: data.answerGroupAccessRequest === true };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
