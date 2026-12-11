import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { bookingDescription, executeBooking } from './resources/booking';
import { bookingResourceDescription, executeBookingResource } from './resources/bookingResource';
import { calendarDescription, executeCalendar } from './resources/calendar';
import { calendarEventDescription, executeCalendarEvent } from './resources/calendarEvent';
import {
	calendarEventRegistrationDescription,
	executeCalendarEventRegistration,
} from './resources/calendarEventRegistration';
import { chatChannelDescription, executeChatChannel } from './resources/chatChannel';
import { chatMessageDescription, executeChatMessage } from './resources/chatMessage';
import { customGraphqlDescription, executeCustomGraphql } from './resources/customGraphql';
import { executeGroup, groupDescription } from './resources/group';
import { executePushNotification, pushNotificationDescription } from './resources/pushNotification';
import { executeTask, taskDescription } from './resources/task';
import { executeTaskPool, taskPoolDescription } from './resources/taskPool';
import { executeUserProfile, userProfileDescription } from './resources/userProfile';
import {
	getCalendars,
	getChatChannels,
	getGroups,
	getPushChannels,
	getTaskPools,
	searchBookingResources,
	searchComponents,
} from './shared/methods';

type ResourceHandler = (
	this: IExecuteFunctions,
	operation: string,
	i: number,
) => Promise<IDataObject | IDataObject[]>;

const handlers: Record<string, ResourceHandler> = {
	userProfile: executeUserProfile,
	pushNotification: executePushNotification,
	booking: executeBooking,
	bookingResource: executeBookingResource,
	calendar: executeCalendar,
	calendarEvent: executeCalendarEvent,
	calendarEventRegistration: executeCalendarEventRegistration,
	chatChannel: executeChatChannel,
	chatMessage: executeChatMessage,
	customGraphql: executeCustomGraphql,
	group: executeGroup,
	task: executeTask,
	taskPool: executeTaskPool,
};

/**
 * Programmatic-style node: the appack API is GraphQL (one POST endpoint), so the
 * declarative `routing` style does not fit (request bodies are GraphQL documents,
 * errors arrive in an `errors` array with HTTP 200, paging needs `totalcount`).
 */
export class Appack3rdparty implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Appack (3rd-Party)',
		name: 'appack3rdparty',
		icon: { light: 'file:appack.svg', dark: 'file:appack.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Consume the appack API',
		defaults: { name: 'Appack (3rd-Party)' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'appackApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Booking', value: 'booking' },
					{ name: 'Booking Resource', value: 'bookingResource' },
					{ name: 'Calendar', value: 'calendar' },
					{ name: 'Calendar Event', value: 'calendarEvent' },
					{ name: 'Calendar Event Registration', value: 'calendarEventRegistration' },
					{ name: 'Chat Channel', value: 'chatChannel' },
					{ name: 'Chat Message', value: 'chatMessage' },
					{ name: 'Custom GraphQL', value: 'customGraphql' },
					{ name: 'Group', value: 'group' },
					{ name: 'Push Notification', value: 'pushNotification' },
					{ name: 'Task', value: 'task' },
					{ name: 'Task Pool', value: 'taskPool' },
					{ name: 'User Profile', value: 'userProfile' },
				],
				default: 'userProfile',
			},
			...userProfileDescription,
			...pushNotificationDescription,
			...bookingDescription,
			...bookingResourceDescription,
			...calendarDescription,
			...calendarEventDescription,
			...calendarEventRegistrationDescription,
			...chatChannelDescription,
			...chatMessageDescription,
			...groupDescription,
			...taskPoolDescription,
			...taskDescription,
			...customGraphqlDescription,
		],
	};

	methods = {
		listSearch: { searchComponents, searchBookingResources },
		loadOptions: { getCalendars, getChatChannels, getGroups, getPushChannels, getTaskPools },
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const handler = handlers[resource];
				if (!handler) {
					throw new NodeOperationError(this.getNode(), `Unknown resource "${resource}"`, {
						itemIndex: i,
					});
				}

				const result = await handler.call(this, operation, i);
				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(result),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				// Both constructors return an already wrapped error unchanged.
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				if (error instanceof SyntaxError) {
					throw new NodeOperationError(this.getNode(), `Invalid JSON: ${error.message}`, {
						itemIndex: i,
					});
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
