import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import {
	LIST_PUSH_CHANNELS,
	SEND_PUSH_NOTIFICATION_TO_DEVICES,
	SEND_PUSH_NOTIFICATION_TO_PROFILE,
} from '../../shared/queries';
import { appackGraphql, compact } from '../../shared/transport';

const show = { resource: ['pushNotification'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const commaList = (value: unknown): string[] | undefined =>
	typeof value === 'string' && value.trim()
		? value
				.split(',')
				.map((v) => v.trim())
				.filter(Boolean)
		: undefined;

export const pushNotificationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Get Channels',
				value: 'getChannels',
				action: 'Get push channels',
				description: 'List the push channels of the app',
			},
			{
				name: 'Send',
				value: 'send',
				action: 'Send a push notification',
				description: 'Send a push notification to channels, groups, roles or departments',
			},
			{
				name: 'Send to Profile',
				value: 'sendToProfile',
				action: 'Send a push notification to a user profile',
			},
		],
		default: 'send',
	},
	{
		displayName: 'Profile ID',
		name: 'profileId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('sendToProfile'),
	},
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		displayOptions: forOps('send', 'sendToProfile'),
	},
	{
		displayName: 'Mode',
		name: 'mode',
		type: 'options',
		options: [
			{ name: 'Test', value: 'TEST', description: 'Only for testing, not delivered to all users' },
			{ name: 'Normal', value: 'NORMAL', description: 'Deliver to all matching users' },
		],
		default: 'TEST',
		description: 'Start with Test – a sent push notification cannot be undone',
		displayOptions: forOps('send', 'sendToProfile'),
	},
	{
		displayName: 'Channel Names or IDs',
		name: 'channelIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getPushChannels' },
		default: [],
		description:
			'Push channels to send to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: forOps('send'),
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: forOps('send', 'sendToProfile'),
		options: [
			{
				displayName: 'Component ID',
				name: 'componentId',
				type: 'string',
				default: '',
				description: 'Module of the app that opens when the notification is tapped',
			},
			{
				displayName: 'Critical',
				name: 'critical',
				type: 'boolean',
				default: false,
				description: 'Whether this is a critical push notification',
			},
			{
				displayName: 'Department IDs',
				name: 'departmentIds',
				type: 'string',
				default: '',
				description: 'Comma-separated department keys. Combined with the other filters using AND.',
			},
			{
				displayName: 'Group IDs',
				name: 'groupIds',
				type: 'string',
				default: '',
				description: 'Comma-separated group IDs. Combined with the other filters using AND.',
			},
			{ displayName: 'Image URL', name: 'imageUrl', type: 'string', default: '' },
			{
				displayName: 'Role IDs',
				name: 'roleIds',
				type: 'string',
				default: '',
				description: 'Comma-separated role keys. Combined with the other filters using AND.',
			},
			{
				displayName: 'Schedule Date',
				name: 'sheduleDate',
				type: 'dateTime',
				default: '',
				description: 'Send the notification later at this time',
			},
			{
				displayName: 'Sound',
				name: 'sound',
				type: 'boolean',
				default: true,
				description: 'Whether the device plays a sound',
			},
			{ displayName: 'Title', name: 'title', type: 'string', default: '' },
			{
				displayName: 'URL',
				name: 'url',
				type: 'string',
				default: '',
				description: 'External URL linked with the notification',
			},
		],
	},
];

function buildNotification(this: IExecuteFunctions, i: number): IDataObject {
	const options = this.getNodeParameter('options', i) as IDataObject;
	return compact({
		...options,
		message: this.getNodeParameter('message', i),
		mode: this.getNodeParameter('mode', i),
		roleIds: commaList(options.roleIds),
		departmentIds: commaList(options.departmentIds),
		groupIds: commaList(options.groupIds),
	});
}

export async function executePushNotification(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'getChannels': {
			const data = await appackGraphql.call(this, LIST_PUSH_CHANNELS);
			return (data.listPushChannels ?? []) as IDataObject[];
		}
		case 'send': {
			const notification = buildNotification.call(this, i);
			const channelIds = this.getNodeParameter('channelIds', i) as string[];
			if (channelIds.length) notification.channelIds = channelIds;
			const data = await appackGraphql.call(this, SEND_PUSH_NOTIFICATION_TO_DEVICES, {
				notification,
			});
			return data.sendPushNotificationToDevices as IDataObject;
		}
		case 'sendToProfile': {
			const notification = buildNotification.call(this, i);
			const profileId = this.getNodeParameter('profileId', i) as string;
			const data = await appackGraphql.call(this, SEND_PUSH_NOTIFICATION_TO_PROFILE, {
				notification,
				profileId,
			});
			return data.sendPushNotificationToProfile as IDataObject;
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
