import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
	LIST_PUSH_CHANNELS,
	SEND_PUSH_NOTIFICATION_TO_DEVICES,
	SEND_PUSH_NOTIFICATION_TO_PROFILE,
} from '../../shared/queries';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, commaList, toIso } from '../../shared/utils';
import {
	DELETE_PUSH_NOTIFICATION,
	FIND_PUSH_NOTIFICATIONS,
	SEND_PUSH_NOTIFICATION_TO_EVENT_ATTENDEES,
	UPDATE_PUSH_NOTIFICATION,
} from './queries';

const show = { resource: ['pushNotification'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const SEND_OPS = ['send', 'sendToProfile', 'sendToEventAttendees'];

/** Fields of `PushNotificationInput` besides message and mode (send and update). */
const notificationFields: INodeProperties[] = [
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
];

const modeOption: INodeProperties = {
	displayName: 'Mode',
	name: 'mode',
	type: 'options',
	options: [
		{ name: 'Test', value: 'TEST', description: 'Only for testing, not delivered to all users' },
		{ name: 'Normal', value: 'NORMAL', description: 'Deliver to all matching users' },
	],
	default: 'TEST',
	description: 'Start with Test – a sent push notification cannot be undone',
};

export const pushNotificationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a push notification',
				description: 'Delete a push notification, e.g. a scheduled one',
			},
			{
				name: 'Get Channels',
				value: 'getChannels',
				action: 'Get push channels',
				description: 'List the push channels of the app',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many push notifications',
				description: 'List scheduled, sent or currently processed push notifications',
			},
			{
				name: 'Send',
				value: 'send',
				action: 'Send a push notification',
				description: 'Send a push notification to channels, groups, roles or departments',
			},
			{
				name: 'Send to Event Attendees',
				value: 'sendToEventAttendees',
				action: 'Send a push notification to event attendees',
				description: 'Send a push notification to the registered attendees of a calendar event',
			},
			{
				name: 'Send to Profile',
				value: 'sendToProfile',
				action: 'Send a push notification to a user profile',
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a push notification',
				description: 'Change a scheduled push notification',
			},
		],
		default: 'send',
	},

	// ----- getAll -----
	{
		displayName: 'Status',
		name: 'status',
		type: 'options',
		options: [
			{ name: 'In Progress', value: 'IN_PROGRESS' },
			{ name: 'Scheduled', value: 'SCHEDULED' },
			{ name: 'Sent', value: 'SENT' },
		],
		default: 'SENT',
		displayOptions: forOps('getAll'),
	},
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
		displayName: 'Sort Order',
		name: 'sortOrder',
		type: 'options',
		options: [
			{ name: 'Newest First', value: 'DESC' },
			{ name: 'Oldest First', value: 'ASC' },
		],
		default: 'DESC',
		description: 'Sort by dispatch date',
		displayOptions: forOps('getAll'),
	},

	// ----- update / delete -----
	{
		displayName: 'Push Notification ID',
		name: 'notificationId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('update', 'delete'),
	},

	// ----- send* -----
	{
		displayName: 'Profile ID',
		name: 'profileId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('sendToProfile'),
	},
	{
		displayName: 'Event ID',
		name: 'eventId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('sendToEventAttendees'),
	},
	{
		displayName: 'Only Profile IDs',
		name: 'attendeeProfileIds',
		type: 'string',
		default: '',
		description:
			'Comma-separated profile IDs. Only these attendees get the notification. Empty = all attendees with a profile.',
		displayOptions: forOps('sendToEventAttendees'),
	},
	{
		displayName: 'Message',
		name: 'message',
		type: 'string',
		typeOptions: { rows: 3 },
		required: true,
		default: '',
		displayOptions: forOps(...SEND_OPS),
	},
	{ ...modeOption, displayOptions: forOps(...SEND_OPS) },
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
		displayOptions: forOps(...SEND_OPS),
		options: notificationFields,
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
				displayName: 'Channel IDs',
				name: 'channelIds',
				type: 'string',
				default: '',
				description: 'Comma-separated push channel IDs',
			},
			{
				displayName: 'Message',
				name: 'message',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
			},
			{ ...modeOption, description: 'Test or normal delivery' },
			...notificationFields,
		],
	},
];

/** Turns the UI values into a `PushNotificationInput` (lists and dates converted). */
function toNotificationInput(fields: IDataObject): IDataObject {
	return compact({
		...fields,
		roleIds: commaList(fields.roleIds),
		departmentIds: commaList(fields.departmentIds),
		groupIds: commaList(fields.groupIds),
		channelIds: commaList(fields.channelIds),
		sheduleDate: toIso(fields.sheduleDate),
	});
}

function buildNotification(this: IExecuteFunctions, i: number): IDataObject {
	return toNotificationInput({
		...(this.getNodeParameter('options', i) as IDataObject),
		message: this.getNodeParameter('message', i),
		mode: this.getNodeParameter('mode', i),
	});
}

/** Fields of a `PushNotification` that can be sent back in a `PushNotificationInput`. */
const INPUT_FIELDS = [
	'mode',
	'message',
	'title',
	'url',
	'imageUrl',
	'componentId',
	'sound',
	'soundId',
	'roleIds',
	'departmentIds',
	'groupIds',
	'channelIds',
	'sheduleDate',
	'critical',
];

export async function executePushNotification(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'getChannels': {
			const data = await appackGraphql.call(this, LIST_PUSH_CHANNELS);
			return asList(data.listPushChannels);
		}
		case 'getAll': {
			const data = await appackGraphql.call(this, FIND_PUSH_NOTIFICATIONS, {
				status: this.getNodeParameter('status', i),
				limit: this.getNodeParameter('limit', i),
				sort: { direction: this.getNodeParameter('sortOrder', i), property: 'dispatchDate' },
			});
			return asList(data.findPushNotifications);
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
			const data = await appackGraphql.call(this, SEND_PUSH_NOTIFICATION_TO_PROFILE, {
				notification: buildNotification.call(this, i),
				profileId: this.getNodeParameter('profileId', i),
			});
			return data.sendPushNotificationToProfile as IDataObject;
		}
		case 'sendToEventAttendees': {
			const eventId = this.getNodeParameter('eventId', i) as string;
			const data = await appackGraphql.call(
				this,
				SEND_PUSH_NOTIFICATION_TO_EVENT_ATTENDEES,
				compact({
					eventId,
					profileIds: commaList(this.getNodeParameter('attendeeProfileIds', i)),
					notification: buildNotification.call(this, i),
				}),
			);
			return { eventId, attendeesWithProfile: data.sendPushNotificationToEventAttendees };
		}
		case 'update': {
			// PushNotificationInput needs the whole notification (message is required),
			// so we start from the scheduled notification.
			const id = this.getNodeParameter('notificationId', i) as string;
			const scheduled = asList(
				(
					await appackGraphql.call(this, FIND_PUSH_NOTIFICATIONS, {
						status: 'SCHEDULED',
						limit: 1000,
					})
				).findPushNotifications,
			);
			const current = scheduled.find((n) => n.id === id);
			if (!current) {
				throw new NodeOperationError(
					this.getNode(),
					`No scheduled push notification with ID "${id}"`,
					{
						itemIndex: i,
						description: 'Only push notifications that have not been sent yet can be updated',
					},
				);
			}
			const base = Object.fromEntries(
				INPUT_FIELDS.filter((k) => current[k] != null).map((k) => [k, current[k]]),
			);
			const pushNotification = {
				...base,
				...toNotificationInput(this.getNodeParameter('updateFields', i) as IDataObject),
			};
			const data = await appackGraphql.call(this, UPDATE_PUSH_NOTIFICATION, {
				id,
				pushNotification,
			});
			return data.updatePushNotification as IDataObject;
		}
		case 'delete': {
			const id = this.getNodeParameter('notificationId', i) as string;
			const data = await appackGraphql.call(this, DELETE_PUSH_NOTIFICATION, { id });
			return { deleted: true, id: data.deletePushNotification ?? id };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
