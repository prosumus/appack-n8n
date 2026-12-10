import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	IPollFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

type AppackContext = IExecuteFunctions | ILoadOptionsFunctions | IPollFunctions;

interface GraphqlResponse {
	data?: IDataObject;
	errors?: Array<{ message: string; path?: string[]; extensions?: IDataObject }>;
}

/**
 * Sends one GraphQL request to the appack API and returns the `data` object.
 * GraphQL reports errors in an `errors` array, often with HTTP 200, so we check it ourselves.
 */
export async function appackGraphql(
	this: AppackContext,
	query: string,
	variables: IDataObject = {},
): Promise<IDataObject> {
	const credentials = await this.getCredentials('appackApi');

	const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'appackApi', {
		method: 'POST',
		url: credentials.endpoint as string,
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: { query, variables },
		json: true,
	})) as GraphqlResponse;

	if (response.errors?.length) {
		throw new NodeApiError(this.getNode(), response as unknown as JsonObject, {
			message: response.errors.map((e) => e.message).join('; '),
		});
	}

	return response.data ?? {};
}

/**
 * Loads pages of a query that takes a `PageRequest` (`page`, `size`, `sort`) and returns
 * a `*PagingResponse` (`content`, `totalcount`).
 *
 * @param field name of the query field in the response, e.g. `findUserProfile`
 * @param limit maximum number of items, `undefined` = all
 */
export async function appackGraphqlAllPages(
	this: AppackContext,
	query: string,
	field: string,
	variables: IDataObject,
	limit?: number,
	pageSize = 100,
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	const size = limit !== undefined ? Math.min(limit, pageSize) : pageSize;

	for (let page = 0; ; page++) {
		const data = await appackGraphql.call(this, query, { ...variables, page, size });
		const response = (data[field] ?? {}) as { content?: IDataObject[]; totalcount?: number };
		const content = response.content ?? [];
		results.push(...content);

		const done =
			content.length === 0 ||
			content.length < size ||
			results.length >= (response.totalcount ?? 0) ||
			(limit !== undefined && results.length >= limit);
		if (done) break;
	}

	return limit !== undefined ? results.slice(0, limit) : results;
}

/** Removes empty values, so that we don't overwrite fields with `""` in update mutations. */
export function compact(obj: IDataObject): IDataObject {
	return Object.fromEntries(
		Object.entries(obj).filter(([, v]) => v !== '' && v !== undefined && v !== null),
	);
}
