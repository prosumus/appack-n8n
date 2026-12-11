import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { calendarSelect } from '../../shared/descriptions';
import { appackGraphql, compact } from '../../shared/transport';
import { asList, toIso } from '../../shared/utils';
import {
	APPROVE_CALENDAR_EVENT_REGISTRATION,
	CANCEL_CALENDAR_EVENT_REGISTRATION,
	ENFORCE_CALENDAR_EVENT_REGISTRATION,
	LIST_CALENDAR_EVENT_REGISTRATIONS,
	LIST_CALENDAR_EVENT_REGISTRATIONS_IN_PERIOD,
	REJECT_CALENDAR_EVENT_REGISTRATION,
} from './queries';

const show = { resource: ['calendarEventRegistration'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

export const calendarEventRegistrationDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Approve',
				value: 'approve',
				action: 'Approve an event registration',
				description: 'Approve a registration that is waiting for approval',
			},
			{ name: 'Cancel', value: 'cancel', action: 'Cancel an event registration' },
			{
				name: 'Create',
				value: 'create',
				action: 'Register attendees for an event',
				description: 'Register attendees as administrator. Limits and deadlines are not checked.',
			},
			{ name: 'Get Many', value: 'getAll', action: 'Get many registrations of an event' },
			{
				name: 'Get Many in Period',
				value: 'getAllInPeriod',
				action: 'Get many registrations made in a period',
				description: 'Get the registrations that were made in a period of time',
			},
			{
				name: 'Reject',
				value: 'reject',
				action: 'Reject an event registration',
				description: 'Reject a registration that is waiting for approval',
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Event ID',
		name: 'eventId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('getAll', 'create'),
	},
	{
		displayName: 'Registration ID',
		name: 'registrationId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('approve', 'reject', 'cancel'),
	},
	{
		displayName: 'Comment',
		name: 'comment',
		type: 'string',
		default: '',
		description: 'Message for the person who registered',
		displayOptions: forOps('approve', 'reject', 'cancel'),
	},

	// ----- getAllInPeriod -----
	{
		displayName: 'From',
		name: 'from',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('getAllInPeriod'),
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('getAllInPeriod'),
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: forOps('getAllInPeriod'),
		options: [
			{
				...calendarSelect,
				required: false,
				description: 'Only registrations for events of this calendar',
			},
		],
	},

	// ----- create -----
	{
		displayName: 'Attendees',
		name: 'attendees',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Attendee',
		default: {},
		description: 'One seat is booked per attendee',
		displayOptions: forOps('create'),
		options: [
			{
				displayName: 'Attendee',
				name: 'attendee',
				values: [
					{
						displayName: 'Comment',
						name: 'comment',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Email',
						name: 'email',
						type: 'string',
						placeholder: 'name@email.com',
						default: '',
					},
					{
						displayName: 'First Name',
						name: 'firstname',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Last Name',
						name: 'name',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Phone Number',
						name: 'phoneNumber',
						type: 'string',
						default: '',
					},
					{
						displayName: 'Profile ID',
						name: 'profileId',
						type: 'string',
						default: '',
						description: 'User profile of the attendee, if known',
					},
				],
			},
		],
	},
];

export async function executeCalendarEventRegistration(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	const registrationId = () => this.getNodeParameter('registrationId', i) as string;
	const comment = () => this.getNodeParameter('comment', i) as string;

	switch (operation) {
		case 'getAll': {
			const calendarEventId = this.getNodeParameter('eventId', i) as string;
			const data = await appackGraphql.call(this, LIST_CALENDAR_EVENT_REGISTRATIONS, {
				calendarEventId,
			});
			return asList(data.listCalendarEventRegistrations);
		}
		case 'getAllInPeriod': {
			const filters = this.getNodeParameter('filters', i) as IDataObject;
			const range = {
				from: toIso(this.getNodeParameter('from', i)),
				to: toIso(this.getNodeParameter('to', i)),
			};
			const data = await appackGraphql.call(
				this,
				LIST_CALENDAR_EVENT_REGISTRATIONS_IN_PERIOD,
				compact({ range, calendarId: filters.calendarId }),
			);
			return asList(data.listCalendarEventRegistrationsInPeriod);
		}
		case 'create': {
			const attendees = (
				(this.getNodeParameter('attendees', i) as { attendee?: IDataObject[] }).attendee ?? []
			).map((a) => compact(a));
			const request = { calendarEventId: this.getNodeParameter('eventId', i), attendees };
			const data = await appackGraphql.call(this, ENFORCE_CALENDAR_EVENT_REGISTRATION, { request });
			return asList(data.enforceCalendarEventRegistration);
		}
		case 'approve': {
			const data = await appackGraphql.call(
				this,
				APPROVE_CALENDAR_EVENT_REGISTRATION,
				compact({ registrationId: registrationId(), comment: comment() }),
			);
			return data.approveCalendarEventRegistration as IDataObject;
		}
		case 'reject': {
			const id = registrationId();
			const data = await appackGraphql.call(
				this,
				REJECT_CALENDAR_EVENT_REGISTRATION,
				compact({ registrationId: id, comment: comment() }),
			);
			return {
				rejected: true,
				registrationId: id,
				event: data.rejectPendingCalendarEventRegistration,
			};
		}
		case 'cancel': {
			const id = registrationId();
			const data = await appackGraphql.call(
				this,
				CANCEL_CALENDAR_EVENT_REGISTRATION,
				compact({ registrationId: id, reason: comment() }),
			);
			return { cancelled: true, registrationId: id, event: data.cancelCalendarEventRegistration };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
