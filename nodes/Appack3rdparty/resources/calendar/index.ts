import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { calendarSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, commaList } from '../../shared/utils';
import {
	CREATE_CALENDAR,
	DELETE_CALENDAR,
	GET_CALENDAR,
	GET_CALENDAR_ICAL_FEED_URL,
	LIST_CALENDAR_BY_COMPONENT_ID,
	LIST_CALENDARS,
	REFRESH_CALENDAR_FROM_ICAL,
	UPDATE_CALENDAR,
} from './queries';

const show = { resource: ['calendar'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

/** Fields of `CalendarInput`, shared by create and update. */
const calendarFields: INodeProperties[] = [
	{ displayName: 'Color', name: 'color', type: 'color', default: '#0f4072' },
	{
		displayName: 'Description',
		name: 'description',
		type: 'string',
		typeOptions: { rows: 3 },
		default: '',
	},
	{
		displayName: 'iCal URL',
		name: 'iCalUrl',
		type: 'string',
		default: '',
		description: 'URL of an external iCal source the calendar is synchronized with',
	},
	{
		displayName: 'Reader Group IDs',
		name: 'readerGroups',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of the groups that may read the calendar',
	},
	{
		displayName: 'Retain Events for Days',
		name: 'retainEventsForDays',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 0,
		description: 'How long past events are kept',
	},
	{
		displayName: 'Writer Group IDs',
		name: 'writerGroups',
		type: 'string',
		default: '',
		description: 'Comma-separated IDs of the groups that may create and edit events',
	},
];

export const calendarDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Create', value: 'create', action: 'Create a calendar' },
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a calendar',
				description: 'Delete a calendar and its events',
			},
			{ name: 'Get', value: 'get', action: 'Get a calendar' },
			{
				name: 'Get iCal Feed URL',
				value: 'getICalFeedUrl',
				action: 'Get the i cal feed URL of a calendar',
				description: 'Get a URL that external calendar apps can subscribe to',
			},
			{ name: 'Get Many', value: 'getAll', action: 'Get many calendars' },
			{
				name: 'Refresh From iCal',
				value: 'refreshFromICal',
				action: 'Refresh a calendar from its i cal source',
				description: 'Synchronize a calendar with its external iCal source now',
			},
			{ name: 'Update', value: 'update', action: 'Update a calendar' },
		],
		default: 'getAll',
	},
	{
		...calendarSelect,
		displayOptions: forOps('get', 'update', 'delete', 'getICalFeedUrl', 'refreshFromICal'),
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
				displayName: 'Component ID',
				name: 'componentId',
				type: 'string',
				default: '',
				description: 'Only calendars of this calendar module of the app',
			},
		],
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
		options: calendarFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [
			{ displayName: 'Title', name: 'title', type: 'string', default: '' },
			...calendarFields,
		],
	},
];

function buildCalendarInput(fields: IDataObject): IDataObject {
	return compact({
		...fields,
		readerGroups: commaList(fields.readerGroups),
		writerGroups: commaList(fields.writerGroups),
	});
}

export async function executeCalendar(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const calendarId = () => this.getNodeParameter('calendarId', i) as string;

	switch (operation) {
		case 'getAll': {
			const { componentId } = this.getNodeParameter('filters', i) as IDataObject;
			if (componentId) {
				const data = await appackGraphql.call(this, LIST_CALENDAR_BY_COMPONENT_ID, { componentId });
				return asList(data.listCalendarByComponentId);
			}
			const data = await appackGraphql.call(this, LIST_CALENDARS);
			return asList(data.listCalendars);
		}
		case 'get': {
			const data = await appackGraphql.call(this, GET_CALENDAR, { calendarId: calendarId() });
			return data.getCalender as IDataObject;
		}
		case 'create': {
			const data = await appackGraphql.call(this, CREATE_CALENDAR, {
				data: buildCalendarInput({
					title: this.getNodeParameter('title', i),
					...(this.getNodeParameter('additionalFields', i) as IDataObject),
				}),
			});
			return data.createCalendar as IDataObject;
		}
		case 'update': {
			const data = await appackGraphql.call(this, UPDATE_CALENDAR, {
				calendarId: calendarId(),
				data: buildCalendarInput(this.getNodeParameter('updateFields', i) as IDataObject),
			});
			return data.updateCalendar as IDataObject;
		}
		case 'delete': {
			const id = calendarId();
			const data = await appackGraphql.call(this, DELETE_CALENDAR, { calendarId: id });
			return { deleted: true, calendarId: id, result: data.deleteCalendar };
		}
		case 'getICalFeedUrl': {
			const id = calendarId();
			const data = await appackGraphql.call(this, GET_CALENDAR_ICAL_FEED_URL, { calendarId: id });
			return { calendarId: id, url: data.getCalendarICalFeedUrl };
		}
		case 'refreshFromICal': {
			const data = await appackGraphql.call(this, REFRESH_CALENDAR_FROM_ICAL, {
				calendarId: calendarId(),
			});
			return data.refreshCalendarFromICal as IDataObject;
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
