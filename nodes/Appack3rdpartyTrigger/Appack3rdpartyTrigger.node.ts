import type {
	IDataObject,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { bookingComponentSelect } from '../Appack3rdparty/shared/descriptions';
import { searchComponents } from '../Appack3rdparty/shared/methods';
import { FIND_BOOKINGS, FIND_USER_PROFILES_MODIFIED_SINCE } from '../Appack3rdparty/shared/queries';
import { appackGraphql } from '../Appack3rdparty/shared/transport';

/**
 * appack has no webhooks, so this trigger polls the API.
 * The time of the last poll is stored in the workflow's static data.
 */
export class Appack3rdpartyTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Appack (3rd-party) Trigger',
		name: 'appack3rdpartyTrigger',
		icon: { light: 'file:appack.svg', dark: 'file:appack.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when user profiles or bookings change in appack',
		defaults: { name: 'Appack (3rd-party) Trigger' },
		polling: true,
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'appackApi', required: true }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'New Booking', value: 'newBooking', description: 'A booking was created' },
					{
						name: 'User Profile Changed',
						value: 'userProfileChanged',
						description: 'A user profile was created or updated',
					},
				],
				default: 'userProfileChanged',
			},
			{
				...bookingComponentSelect,
				displayOptions: { show: { event: ['newBooking'] } },
			},
		],
	};

	methods = {
		listSearch: { searchComponents },
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const staticData = this.getWorkflowStaticData('node') as { lastPoll?: string };
		const event = this.getNodeParameter('event') as string;
		const isManual = this.getMode() === 'manual';

		const now = new Date().toISOString();
		// First run: start now (don't emit the whole history). Manual test: look back 7 days.
		const since =
			staticData.lastPoll ??
			(isManual ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() : now);

		let items: IDataObject[] = [];

		if (event === 'userProfileChanged') {
			const data = await appackGraphql.call(this, FIND_USER_PROFILES_MODIFIED_SINCE, { since });
			items = (data.findUserProfilesModifiedSince ?? []) as IDataObject[];
		}

		if (event === 'newBooking') {
			const componentId = this.getNodeParameter('componentId', '', {
				extractValue: true,
			}) as string;
			// TODO: findBookings returns the current bookings of the component. Check whether it
			// also contains past bookings, and whether findBookingHistory is better for large apps.
			const data = await appackGraphql.call(this, FIND_BOOKINGS, { componentId });
			const bookings = (data.findBookings ?? []) as IDataObject[];
			const sinceMs = Date.parse(since);
			items = bookings.filter(
				(b) => typeof b.creationDate === 'string' && Date.parse(b.creationDate) > sinceMs,
			);
		}

		if (!isManual) staticData.lastPoll = now;

		if (!items.length) return null;

		return [this.helpers.returnJsonArray(isManual ? items.slice(0, 1) : items)];
	}
}
