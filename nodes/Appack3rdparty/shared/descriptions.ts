import type { INodeProperties } from 'n8n-workflow';

/** The resource-booking module (component) of the app. Almost every booking query needs it. */
export const bookingComponentSelect: INodeProperties = {
	displayName: 'Booking Component',
	name: 'componentId',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	description: 'The resource-booking module of the app',
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			typeOptions: { searchListMethod: 'searchComponents', searchable: true },
		},
		{
			displayName: 'ID',
			name: 'id',
			type: 'string',
			placeholder: 'e.g. 64f1c2...',
		},
	],
};

/** A bookable resource (room, device, ...). Depends on the selected booking component. */
export const bookingResourceSelect: INodeProperties = {
	displayName: 'Booking Resource',
	name: 'resourceId',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	description: 'The bookable resource, e.g. a room or a device',
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			typeOptions: { searchListMethod: 'searchBookingResources', searchable: true },
		},
		{
			displayName: 'ID',
			name: 'id',
			type: 'string',
		},
	],
};

export const returnAllOption = (show: Record<string, string[]>): INodeProperties[] => [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		displayOptions: { show },
		default: false,
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		displayOptions: { show: { ...show, returnAll: [false] } },
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
	},
];

/** A calendar of the app, chosen from a list. */
export const calendarSelect: INodeProperties = {
	displayName: 'Calendar Name or ID',
	name: 'calendarId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getCalendars' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

/** A chat channel created in the CMS, chosen from a list. */
export const chatChannelSelect: INodeProperties = {
	displayName: 'Channel Name or ID',
	name: 'channelId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getChatChannels' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

/** A group of the app, chosen from a list. */
export const groupSelect: INodeProperties = {
	displayName: 'Group Name or ID',
	name: 'groupId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getGroups' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};

export const taskPoolSelect: INodeProperties = {
	displayName: 'Task Pool Name or ID',
	name: 'taskPoolId',
	type: 'options',
	typeOptions: { loadOptionsMethod: 'getTaskPools' },
	required: true,
	default: '',
	description:
		'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
};
