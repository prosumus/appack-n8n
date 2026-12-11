import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { chatChannelSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, commaList } from '../../shared/utils';
import {
	CREATE_CHAT_CHANNEL,
	GET_CHAT_CHANNEL,
	GET_CHAT_CHANNEL_SETTINGS,
	GET_CHAT_CHANNELS,
	REMOVE_CHAT_CHANNEL,
	UPDATE_CHAT_CHANNEL,
} from './queries';

const show = { resource: ['chatChannel'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const LIST_FIELDS = [
	'visibleByProfileRoles',
	'visibleByDepartments',
	'visibleByGroups',
	'autoSubscribedRoles',
	'autoSubscribedGroups',
	'directAdminProfilesIds',
];

/** Fields of `ChatChannelInput` offered in the UI (create and update). */
const channelFields: INodeProperties[] = [
	{
		displayName: 'Active',
		name: 'active',
		type: 'boolean',
		default: true,
		description: 'Whether the channel is active',
	},
	{
		displayName: 'Admin Group ID',
		name: 'adminGroupId',
		type: 'string',
		default: '',
		description: 'Members of this group administer the channel',
	},
	{
		displayName: 'Admin Profile IDs',
		name: 'directAdminProfilesIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of user profiles that administer the channel',
	},
	{
		displayName: 'Allow Pseudonyms',
		name: 'allowPseudonyms',
		type: 'boolean',
		default: false,
		description: 'Whether members may use a nickname',
	},
	{
		displayName: 'Allow Reactions',
		name: 'allowReactions',
		type: 'boolean',
		default: true,
		description: 'Whether members may react to messages',
	},
	{
		displayName: 'Auto-Subscribed Group IDs',
		name: 'autoSubscribedGroups',
		type: 'string',
		default: '',
		description: 'Comma-separated group IDs whose members are subscribed automatically',
	},
	{
		displayName: 'Auto-Subscribed Role Keys',
		name: 'autoSubscribedRoles',
		type: 'string',
		default: '',
		description: 'Comma-separated role keys whose holders are subscribed automatically',
	},
	{ displayName: 'Background Color', name: 'backgroundColor', type: 'color', default: '' },
	{
		displayName: 'History Visible',
		name: 'historyVisible',
		type: 'boolean',
		default: true,
		description: 'Whether new members see older messages',
	},
	{
		displayName: 'PIN Code',
		name: 'pinCode',
		type: 'string',
		typeOptions: { password: true },
		default: '',
		description: 'PIN needed to join the channel',
	},
	{
		displayName: 'Read Only',
		name: 'readOnly',
		type: 'boolean',
		default: false,
		description: 'Whether only admins can write',
	},
	{
		displayName: 'Requires Join Approval',
		name: 'requiresJoinApproval',
		type: 'boolean',
		default: false,
		description: 'Whether an admin must approve join requests',
	},
	{
		displayName: 'Visible for Department Keys',
		name: 'visibleByDepartments',
		type: 'string',
		default: '',
		description: 'Comma-separated department keys. Empty = visible for all.',
	},
	{
		displayName: 'Visible for Group IDs',
		name: 'visibleByGroups',
		type: 'string',
		default: '',
		description: 'Comma-separated group IDs. Empty = visible for all.',
	},
	{
		displayName: 'Visible for Role Keys',
		name: 'visibleByProfileRoles',
		type: 'string',
		default: '',
		description: 'Comma-separated role keys. Empty = visible for all.',
	},
];

export const chatChannelDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Create', value: 'create', action: 'Create a chat channel' },
			{ name: 'Delete', value: 'delete', action: 'Delete a chat channel' },
			{ name: 'Get', value: 'get', action: 'Get a chat channel' },
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many chat channels',
				description: 'Get the channels created in the CMS',
			},
			{ name: 'Update', value: 'update', action: 'Update a chat channel' },
		],
		default: 'getAll',
	},
	{ ...chatChannelSelect, displayOptions: forOps('get', 'update', 'delete') },
	{
		displayName: 'Label',
		name: 'label',
		type: 'string',
		required: true,
		default: '',
		description: 'Name of the channel',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('create'),
		options: channelFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [
			{ displayName: 'Label', name: 'label', type: 'string', default: '' },
			...channelFields,
		],
	},
];

function buildChannelInput(fields: IDataObject): IDataObject {
	const input = { ...fields };
	for (const key of LIST_FIELDS) if (key in input) input[key] = commaList(input[key]) ?? [];
	return input;
}

export async function executeChatChannel(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const channelId = () => this.getNodeParameter('channelId', i) as string;

	switch (operation) {
		case 'getAll': {
			const data = await appackGraphql.call(this, GET_CHAT_CHANNELS);
			return asList(data.getChatChannels);
		}
		case 'get': {
			const data = await appackGraphql.call(this, GET_CHAT_CHANNEL, { channelId: channelId() });
			return data.getChatChannel as IDataObject;
		}
		case 'create': {
			const input = compact(
				buildChannelInput({
					label: this.getNodeParameter('label', i),
					...(this.getNodeParameter('additionalFields', i) as IDataObject),
				}),
			);
			const data = await appackGraphql.call(this, CREATE_CHAT_CHANNEL, { input });
			return data.createChatChannel as IDataObject;
		}
		case 'update': {
			// ChatChannelInput replaces the whole channel configuration, so we start from the current values.
			const id = channelId();
			const current = (await appackGraphql.call(this, GET_CHAT_CHANNEL_SETTINGS, { channelId: id }))
				.getChatChannel as IDataObject | undefined;
			if (!current)
				throw new NodeOperationError(this.getNode(), `Chat channel "${id}" not found`, {
					itemIndex: i,
				});

			const updates = buildChannelInput(this.getNodeParameter('updateFields', i) as IDataObject);
			const input = Object.fromEntries(
				Object.entries({ ...current, ...updates }).filter(([, v]) => v !== null && v !== undefined),
			);
			const data = await appackGraphql.call(this, UPDATE_CHAT_CHANNEL, { id, input });
			return data.updateChatChannel as IDataObject;
		}
		case 'delete': {
			const id = channelId();
			const data = await appackGraphql.call(this, REMOVE_CHAT_CHANNEL, { id });
			return { deleted: data.removeChatChannel === true, channelId: id };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
