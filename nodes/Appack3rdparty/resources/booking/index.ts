import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import {
	bookingComponentSelect,
	bookingResourceSelect,
	returnAllOption,
} from '../../shared/descriptions';
import {
	APPROVE_BOOKING,
	CREATE_BOOKINGS,
	DELETE_BOOKING,
	FIND_BOOKING_HISTORY,
	FIND_BOOKINGS,
} from '../../shared/queries';
import { appackGraphql, appackGraphqlAllPages, compact } from '../../shared/transport';

const show = { resource: ['booking'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

export const bookingDescription: INodeProperties[] = [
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
				action: 'Approve a booking',
				description: 'Approve a booking that is waiting for approval',
			},
			{ name: 'Create', value: 'create', action: 'Create a booking' },
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a booking',
				description: 'Delete (cancel) a booking',
			},
			{
				name: 'Get History',
				value: 'getHistory',
				action: 'Get the booking history',
				description: 'Search bookings in a period of time',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many bookings',
				description: 'Get the current bookings of a booking component',
			},
		],
		default: 'getAll',
	},
	{
		...bookingComponentSelect,
		displayOptions: forOps('getAll', 'getHistory', 'create'),
	},
	{
		...bookingResourceSelect,
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Booking ID',
		name: 'bookingId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('approve', 'delete'),
	},

	// ----- getAll -----
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: forOps('getAll'),
		options: [
			{
				displayName: 'Booking Resource ID',
				name: 'resourceId',
				type: 'string',
				default: '',
				description: 'Only bookings of this resource',
			},
		],
	},

	// ----- getHistory -----
	{
		displayName: 'From',
		name: 'from',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('getHistory'),
	},
	{
		displayName: 'To',
		name: 'to',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('getHistory'),
	},
	...returnAllOption({ ...show, operation: ['getHistory'] }),
	{
		displayName: 'Filters',
		name: 'historyFilters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: forOps('getHistory'),
		options: [
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Free-text search in booker name and comment',
			},
			{
				displayName: 'Booking Resource IDs',
				name: 'resourceIds',
				type: 'string',
				default: '',
				description: 'Comma-separated IDs of booking resources',
			},
		],
	},

	// ----- create -----
	{
		displayName: 'Start',
		name: 'start',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'End',
		name: 'end',
		type: 'dateTime',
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
		options: [
			{ displayName: 'Comment', name: 'comment', type: 'string', default: '' },
			{
				displayName: 'Form Data (JSON)',
				name: 'formData',
				type: 'json',
				default: '{}',
				description: 'Answers to the booking form of the resource (property name → value)',
			},
			{
				displayName: 'Part IDs',
				name: 'partIds',
				type: 'string',
				default: '',
				description:
					'Only for divisible resources: comma-separated IDs of the parts to book. Empty = whole resource.',
			},
			{
				displayName: 'Participants',
				name: 'participants',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
			},
		],
	},

	// ----- delete -----
	{
		displayName: 'Comment',
		name: 'deleteComment',
		type: 'string',
		default: '',
		description: 'Reason for the cancellation',
		displayOptions: forOps('delete'),
	},
];

const toIso = (value: unknown) => new Date(value as string).toISOString();
const commaList = (value: unknown) =>
	typeof value === 'string' && value.trim()
		? value
				.split(',')
				.map((v) => v.trim())
				.filter(Boolean)
		: undefined;

export async function executeBooking(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'getAll': {
			const componentId = this.getNodeParameter('componentId', i, '', {
				extractValue: true,
			}) as string;
			const filters = this.getNodeParameter('filters', i) as IDataObject;
			const data = await appackGraphql.call(
				this,
				FIND_BOOKINGS,
				compact({ componentId, resourceId: filters.resourceId }),
			);
			return (data.findBookings ?? []) as IDataObject[];
		}
		case 'getHistory': {
			const componentId = this.getNodeParameter('componentId', i, '', {
				extractValue: true,
			}) as string;
			const filters = this.getNodeParameter('historyFilters', i) as IDataObject;
			const returnAll = this.getNodeParameter('returnAll', i) as boolean;
			const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
			const variables = compact({
				componentId,
				from: toIso(this.getNodeParameter('from', i)),
				to: toIso(this.getNodeParameter('to', i)),
				search: filters.search,
				resourceIds: commaList(filters.resourceIds),
			});
			return await appackGraphqlAllPages.call(
				this,
				FIND_BOOKING_HISTORY,
				'findBookingHistory',
				variables,
				limit,
			);
		}
		case 'create': {
			const additional = this.getNodeParameter('additionalFields', i) as IDataObject;
			const formData =
				typeof additional.formData === 'string'
					? (JSON.parse(additional.formData || '{}') as IDataObject)
					: additional.formData;
			const booking = compact({
				resourceId: this.getNodeParameter('resourceId', i, '', { extractValue: true }),
				start: toIso(this.getNodeParameter('start', i)),
				end: toIso(this.getNodeParameter('end', i)),
				comment: additional.comment,
				participants: additional.participants,
				partIds: commaList(additional.partIds),
				formData: formData && Object.keys(formData).length ? formData : undefined,
			});
			const data = await appackGraphql.call(this, CREATE_BOOKINGS, { bookings: [booking] });
			const created = (data.createBookings ?? []) as IDataObject[];
			return created[0] ?? {};
		}
		case 'approve': {
			const bookingId = this.getNodeParameter('bookingId', i) as string;
			const data = await appackGraphql.call(this, APPROVE_BOOKING, { bookingId });
			return data.approveBooking as IDataObject;
		}
		case 'delete': {
			const id = this.getNodeParameter('bookingId', i) as string;
			const comment = this.getNodeParameter('deleteComment', i) as string;
			const data = await appackGraphql.call(this, DELETE_BOOKING, compact({ id, comment }));
			return data.deleteBooking as IDataObject;
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
