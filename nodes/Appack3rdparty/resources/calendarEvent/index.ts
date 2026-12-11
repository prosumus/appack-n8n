import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { calendarSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, commaList, toIso } from '../../shared/utils';
import {
	CREATE_CALENDAR_EVENTS,
	DELETE_CALENDAR_EVENT,
	FIND_CALENDAR_EVENTS,
	GET_CALENDAR_EVENT,
	UPDATE_CALENDAR_EVENTS,
} from './queries';

const show = { resource: ['calendarEvent'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

const DEFAULT_TIME_ZONE = 'Europe/Berlin';

/** Fields of `CalendarEventTemplate` offered in the UI (create and update). */
const eventFields: INodeProperties[] = [
	{
		displayName: 'All Day',
		name: 'allDay',
		type: 'boolean',
		default: false,
		description: 'Whether the event lasts all day',
	},
	{ displayName: 'Cancellation Reason', name: 'cancellationReason', type: 'string', default: '' },
	{
		displayName: 'Cancelled',
		name: 'cancelled',
		type: 'boolean',
		default: false,
		description:
			'Whether the event is cancelled. Cancelled events stay visible, registrations are blocked.',
	},
	{
		displayName: 'Category IDs',
		name: 'categoryIds',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of categories of the calendar',
	},
	{
		displayName: 'Contact Profile ID',
		name: 'contactId',
		type: 'string',
		default: '',
		description: 'User profile of the contact person',
	},
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		description: 'Can contain HTML',
	},
	{
		displayName: 'Detail Link',
		name: 'detailLink',
		type: 'string',
		default: '',
		description: 'Link to more information',
	},
	{ displayName: 'Location ID', name: 'locationId', type: 'string', default: '' },
	{
		displayName: 'Max Sign-Ups',
		name: 'maxSignUps',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
		description: 'Maximum number of participants',
	},
	{
		displayName: 'Min Sign-Ups',
		name: 'minSignUps',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
		description: 'Minimum number of participants for the event to take place',
	},
	{
		displayName: 'Public Registration Allowed',
		name: 'publicRegistrationAllowed',
		type: 'boolean',
		default: false,
		description: 'Whether people without an app account can register',
	},
	{
		displayName: 'Registration Required',
		name: 'registrationRequired',
		type: 'boolean',
		default: false,
		description: 'Whether participants must register',
	},
	{
		displayName: 'Requires Approval',
		name: 'requiresApproval',
		type: 'boolean',
		default: false,
		description: 'Whether registrations must be approved by the person responsible',
	},
	{
		displayName: 'Recurrence Rule (RRULE)',
		name: 'rrule',
		type: 'string',
		default: '',
		placeholder: 'FREQ=WEEKLY;COUNT=10',
		description:
			'Creates a series of events. See <a href="https://jakubroztocil.github.io/rrule/">RRULE syntax</a>.',
	},
	{ displayName: 'Subtitle', name: 'subTitle', type: 'string', default: '' },
	{
		displayName: 'Time Zone',
		name: 'timeZoneId',
		type: 'string',
		default: DEFAULT_TIME_ZONE,
		placeholder: 'Europe/Berlin',
	},
	{
		displayName: 'Waiting List Enabled',
		name: 'waitingListEnabled',
		type: 'boolean',
		default: false,
		description: 'Whether a waiting list is kept when the event is full',
	},
];

const scopeOption: INodeProperties = {
	displayName: 'Scope',
	name: 'scope',
	type: 'options',
	options: [
		{ name: 'This Event Only', value: 'SELECTED' },
		{ name: 'This and Following Events of the Series', value: 'SUBSEQUENT' },
		{ name: 'All Events of the Series', value: 'ALL' },
	],
	default: 'SELECTED',
	description: 'Which events of a series are affected',
};

export const calendarEventDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a calendar event',
				description: 'Create an event or a series of events',
			},
			{ name: 'Delete', value: 'delete', action: 'Delete a calendar event' },
			{ name: 'Get', value: 'get', action: 'Get a calendar event' },
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many calendar events',
				description: 'Search the events of one or more calendars',
			},
			{ name: 'Update', value: 'update', action: 'Update a calendar event' },
		],
		default: 'getAll',
	},

	// ----- getAll -----
	{
		displayName: 'Calendar Names or IDs',
		name: 'calendarIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getCalendars' },
		required: true,
		default: [],
		description:
			'Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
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
				displayName: 'From',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'Only events from this date. Use together with To.',
			},
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Free-text search in title, subtitle and categories',
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'Only events until this date. Use together with From.',
			},
		],
	},

	// ----- get / update / delete -----
	{
		displayName: 'Event ID',
		name: 'eventId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('get', 'update', 'delete'),
	},
	{ ...scopeOption, displayOptions: forOps('update', 'delete') },

	// ----- create -----
	{ ...calendarSelect, displayOptions: forOps('create') },
	{
		displayName: 'Title',
		name: 'title',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Start',
		name: 'dateStart',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'End',
		name: 'dateEnd',
		type: 'dateTime',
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
		options: eventFields,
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
			{ displayName: 'End', name: 'dateEnd', type: 'dateTime', default: '' },
			{ displayName: 'Start', name: 'dateStart', type: 'dateTime', default: '' },
			{ displayName: 'Title', name: 'title', type: 'string', default: '' },
			...eventFields,
		],
	},
];

function buildEventTemplate(fields: IDataObject): IDataObject {
	return compact({
		...fields,
		dateStart: toIso(fields.dateStart),
		dateEnd: toIso(fields.dateEnd),
		categoryIds: commaList(fields.categoryIds),
	});
}

export async function executeCalendarEvent(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'getAll': {
			const calendarIds = this.getNodeParameter('calendarIds', i) as string[];
			const filters = this.getNodeParameter('filters', i) as IDataObject;
			if (!!filters.from !== !!filters.to) {
				throw new NodeOperationError(this.getNode(), 'Set both "From" and "To" to filter by date', {
					itemIndex: i,
				});
			}
			const range = filters.from ? { from: toIso(filters.from), to: toIso(filters.to) } : undefined;
			const data = await appackGraphql.call(
				this,
				FIND_CALENDAR_EVENTS,
				compact({ calendarIds, range, search: filters.search }),
			);
			return asList(data.findCalendarEvents);
		}
		case 'get': {
			const calendarEventId = this.getNodeParameter('eventId', i) as string;
			const data = await appackGraphql.call(this, GET_CALENDAR_EVENT, { calendarEventId });
			return data.getCalendarEventById as IDataObject;
		}
		case 'create': {
			const fields = {
				timeZoneId: DEFAULT_TIME_ZONE,
				title: this.getNodeParameter('title', i),
				dateStart: this.getNodeParameter('dateStart', i),
				dateEnd: this.getNodeParameter('dateEnd', i),
				...(this.getNodeParameter('additionalFields', i) as IDataObject),
			};
			const data = await appackGraphql.call(this, CREATE_CALENDAR_EVENTS, {
				calendarId: this.getNodeParameter('calendarId', i),
				data: buildEventTemplate(fields),
			});
			// a series (RRULE) creates several events
			return asList(data.createCalendarEvents);
		}
		case 'update': {
			const eventId = this.getNodeParameter('eventId', i) as string;
			const scope = this.getNodeParameter('scope', i) as string;
			// The template needs the time zone, and series updates need the series ID: read them from the event.
			const current = (
				await appackGraphql.call(this, GET_CALENDAR_EVENT, { calendarEventId: eventId })
			).getCalendarEventById as IDataObject | undefined;
			if (!current)
				throw new NodeOperationError(this.getNode(), `Event "${eventId}" not found`, {
					itemIndex: i,
				});

			const data = await appackGraphql.call(
				this,
				UPDATE_CALENDAR_EVENTS,
				compact({
					eventId,
					scope,
					seriesId: scope === 'SELECTED' ? undefined : current.seriesId,
					data: buildEventTemplate({
						timeZoneId: current.timeZoneId,
						...(this.getNodeParameter('updateFields', i) as IDataObject),
					}),
				}),
			);
			return asList(data.updateCalendarEvents);
		}
		case 'delete': {
			const id = this.getNodeParameter('eventId', i) as string;
			const scope = this.getNodeParameter('scope', i) as string;
			const data = await appackGraphql.call(this, DELETE_CALENDAR_EVENT, { id, scope });
			return { deleted: true, eventId: id, scope, result: data.deleteCalendarEvent };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
