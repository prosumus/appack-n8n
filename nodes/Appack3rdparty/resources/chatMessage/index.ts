import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { chatChannelSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList } from '../../shared/utils';
import {
	DELETE_CHAT_MESSAGE,
	FIND_CHAT_MESSAGES,
	GET_CHAT_MESSAGE,
	GET_CHAT_MESSAGES,
	PINNED_CHAT_MESSAGES,
	SEND_CHAT_MESSAGE,
	UPDATE_CHAT_MESSAGE,
} from './queries';

const show = { resource: ['chatMessage'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

export const chatMessageDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Delete', value: 'delete', action: 'Delete a chat message' },
			{ name: 'Get', value: 'get', action: 'Get a chat message' },
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many chat messages',
				description: 'Get the messages of a channel',
			},
			{
				name: 'Get Pinned',
				value: 'getPinned',
				action: 'Get many pinned chat messages',
				description: 'Get the pinned messages of a channel',
			},
			{
				name: 'Search',
				value: 'search',
				action: 'Search chat messages',
				description: 'Search the messages of a channel',
			},
			{ name: 'Send', value: 'send', action: 'Send a chat message' },
			{
				name: 'Update',
				value: 'update',
				action: 'Update a chat message',
				description: 'Edit the text of a message or pin it',
			},
		],
		default: 'send',
	},
	{ ...chatChannelSelect, displayOptions: forOps('getAll', 'getPinned', 'search', 'send') },
	{
		displayName: 'Message ID',
		name: 'messageId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('get', 'update', 'delete'),
	},

	// ----- getAll -----
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: forOps('getAll'),
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: forOps('getAll'),
		options: [
			{
				displayName: 'Direction',
				name: 'order',
				type: 'options',
				options: [
					{ name: 'Past', value: 'PAST', description: 'Load older messages' },
					{ name: 'Future', value: 'FUTURE', description: 'Load newer messages' },
				],
				default: 'PAST',
				description:
					'Which messages to load, relative to "From". The result is always sorted chronologically.',
			},
			{
				displayName: 'From',
				name: 'from',
				type: 'string',
				default: '',
				description: 'Start point for paging, e.g. the ID of the oldest message you already have',
			},
		],
	},

	// ----- search -----
	{
		displayName: 'Text',
		name: 'text',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('search'),
	},

	// ----- send -----
	{
		displayName: 'Message',
		name: 'body',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		displayOptions: forOps('send'),
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('send'),
		options: [
			{
				displayName: 'Image URL',
				name: 'externalImage',
				type: 'string',
				default: '',
				description: 'URL of an image shown with the message',
			},
			{
				displayName: 'Quoted Message ID',
				name: 'quotedMessageId',
				type: 'string',
				default: '',
				description: 'Reply to this message',
			},
		],
	},

	// ----- update -----
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [
			{
				displayName: 'Message',
				name: 'body',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
			},
			{
				displayName: 'Pinned',
				name: 'pinned',
				type: 'boolean',
				default: false,
				description: 'Whether the message is pinned in the channel',
			},
		],
	},
];

export async function executeChatMessage(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const channel = () => this.getNodeParameter('channelId', i) as string;
	const messageId = () => this.getNodeParameter('messageId', i) as string;

	switch (operation) {
		case 'getAll': {
			const options = this.getNodeParameter('options', i) as IDataObject;
			const data = await appackGraphql.call(
				this,
				GET_CHAT_MESSAGES,
				compact({
					channel: channel(),
					order: options.order ?? 'PAST',
					from: options.from,
					limit: this.getNodeParameter('limit', i),
				}),
			);
			return asList(data.getChatMessages);
		}
		case 'get': {
			const data = await appackGraphql.call(this, GET_CHAT_MESSAGE, { id: messageId() });
			return data.getChatMessage as IDataObject;
		}
		case 'getPinned': {
			const data = await appackGraphql.call(this, PINNED_CHAT_MESSAGES, { channel: channel() });
			return asList(data.pinnedChatMessages);
		}
		case 'search': {
			const data = await appackGraphql.call(this, FIND_CHAT_MESSAGES, {
				channel: channel(),
				text: this.getNodeParameter('text', i),
			});
			return asList(data.findChatMessages);
		}
		case 'send': {
			const message = compact({
				body: this.getNodeParameter('body', i),
				...(this.getNodeParameter('additionalFields', i) as IDataObject),
			});
			const data = await appackGraphql.call(this, SEND_CHAT_MESSAGE, {
				channel: channel(),
				message,
			});
			return data.sendChatMessage as IDataObject;
		}
		case 'update': {
			const update = compact(this.getNodeParameter('updateFields', i) as IDataObject);
			const data = await appackGraphql.call(this, UPDATE_CHAT_MESSAGE, { id: messageId(), update });
			return data.updateChatMessage as IDataObject;
		}
		case 'delete': {
			const id = messageId();
			const data = await appackGraphql.call(this, DELETE_CHAT_MESSAGE, { message: id });
			return { deleted: data.deleteChatMessage === true, messageId: id };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
