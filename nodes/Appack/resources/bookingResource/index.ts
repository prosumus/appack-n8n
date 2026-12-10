import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { bookingComponentSelect, bookingResourceSelect } from '../../shared/descriptions';
import { FIND_BOOKING_RESOURCE_BY_ID, FIND_BOOKING_RESOURCES } from '../../shared/queries';
import { appackGraphql } from '../../shared/transport';

const show = { resource: ['bookingResource'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

export const bookingResourceDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{ name: 'Get', value: 'get', action: 'Get a booking resource' },
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many booking resources',
				description: 'List the bookable resources (rooms, devices, ...) of a booking component',
			},
		],
		default: 'getAll',
	},
	{
		...bookingComponentSelect,
		// also needed for "get", so that the resource list can be loaded
		displayOptions: forOps('getAll', 'get'),
	},
	{
		...bookingResourceSelect,
		displayOptions: forOps('get'),
	},
	{
		displayName: 'Active Only',
		name: 'activeOnly',
		type: 'boolean',
		default: true,
		description: 'Whether to return only active (bookable) resources',
		displayOptions: forOps('getAll'),
	},
];

export async function executeBookingResource(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'getAll': {
			const componentId = this.getNodeParameter('componentId', i, '', {
				extractValue: true,
			}) as string;
			const activeOnly = this.getNodeParameter('activeOnly', i) as boolean;
			const data = await appackGraphql.call(this, FIND_BOOKING_RESOURCES, {
				componentId,
				activeOnly,
			});
			return (data.findBookingResources ?? []) as IDataObject[];
		}
		case 'get': {
			const id = this.getNodeParameter('resourceId', i, '', { extractValue: true }) as string;
			const data = await appackGraphql.call(this, FIND_BOOKING_RESOURCE_BY_ID, { id });
			return data.findBookingResourceById as IDataObject;
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
