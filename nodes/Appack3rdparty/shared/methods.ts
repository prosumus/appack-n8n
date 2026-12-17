import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchResult,
	INodePropertyOptions,
} from 'n8n-workflow';
import { LIST_CALENDARS } from '../resources/calendar/queries';
import { GET_CHAT_CHANNELS } from '../resources/chatChannel/queries';
import { LIST_GROUPS } from '../resources/group/queries';
import { MY_TASK_POOLS } from '../resources/taskPool/queries';
import { appackGraphql, appackGraphqlWithDescriptionFallback } from './transport';
import { FIND_BOOKING_RESOURCES, LIST_COMPONENT_REFERENCES, LIST_PUSH_CHANNELS } from './queries';

function matches(text: string, filter?: string): boolean {
	return !filter || text.toLowerCase().includes(filter.toLowerCase());
}

/**
 * Lists the modules (components) of the app.
 * TODO: verify that `ref` is the component ID the booking queries expect and
 * filter on the resource-booking type once the enum values are known.
 */
export async function searchComponents(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const data = await appackGraphql.call(this, LIST_COMPONENT_REFERENCES);
	const components = (data.listComponentReferences ?? []) as IDataObject[];

	return {
		results: components
			.map((c) => ({
				name: `${(c.title ?? c.name ?? c.ref) as string} (${c.type as string})`,
				value: c.ref as string,
			}))
			.filter((c) => matches(c.name, filter)),
	};
}

export async function searchBookingResources(
	this: ILoadOptionsFunctions,
	filter?: string,
): Promise<INodeListSearchResult> {
	const componentId = this.getNodeParameter('componentId', undefined, {
		extractValue: true,
	}) as string;
	if (!componentId) return { results: [] };

	const data = await appackGraphql.call(this, FIND_BOOKING_RESOURCES, {
		componentId,
		activeOnly: false,
	});
	const resources = (data.findBookingResources ?? []) as IDataObject[];

	return {
		results: resources
			.map((r) => ({ name: r.name as string, value: r.id as string }))
			.filter((r) => matches(r.name, filter)),
	};
}

export async function getPushChannels(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const data = await appackGraphql.call(this, LIST_PUSH_CHANNELS);
	const channels = (data.listPushChannels ?? []) as IDataObject[];

	return channels.map((c) => ({
		name: c.name as string,
		value: c.id as string,
		description: c.description as string | undefined,
	}));
}

export async function getCalendars(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const data = await appackGraphql.call(this, LIST_CALENDARS);
	const calendars = (data.listCalendars ?? []) as IDataObject[];

	return calendars.map((c) => ({
		name: c.title as string,
		value: c.id as string,
		description: c.description as string | undefined,
	}));
}

export async function getChatChannels(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const data = await appackGraphql.call(this, GET_CHAT_CHANNELS);
	const channels = (data.getChatChannels ?? []) as IDataObject[];

	return channels.map((c) => ({
		name: c.label as string,
		value: c.id as string,
		description: c.description as string | undefined,
	}));
}

export async function getGroups(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const data = await appackGraphql.call(this, LIST_GROUPS, { listedGroupsOnly: false });
	const groups = (data.listGroups ?? []) as IDataObject[];

	return groups.map((g) => ({
		name: g.name as string,
		value: g.id as string,
		description: g.description as string | undefined,
	}));
}

export async function getTaskPools(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const data = await appackGraphqlWithDescriptionFallback.call(this, MY_TASK_POOLS);
	const pools = (data.myTaskPools ?? []) as IDataObject[];

	return pools.map((p) => ({
		name: p.title as string,
		value: p.id as string,
		description: (p.description as string) || undefined,
	}));
}
