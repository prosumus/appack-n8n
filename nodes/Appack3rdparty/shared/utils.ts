import type { IDataObject } from 'n8n-workflow';

/** "a, b,c" → ["a", "b", "c"]; empty input → undefined (so `compact` drops it). */
export function commaList(value: unknown): string[] | undefined {
	if (Array.isArray(value)) return value.length ? (value as string[]) : undefined;
	if (typeof value !== 'string' || !value.trim()) return undefined;
	return value
		.split(',')
		.map((v) => v.trim())
		.filter(Boolean);
}

/** n8n dateTime parameter → ISO string with time zone, as the appack `Date` scalar expects. */
export function toIso(value: unknown): string | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	return new Date(value as string).toISOString();
}

/** A `json` parameter may arrive as string or as object (when set via expression). */
export function parseJson(value: unknown): IDataObject | undefined {
	const parsed =
		typeof value === 'string' ? (JSON.parse(value || '{}') as IDataObject) : (value as IDataObject);
	return parsed && Object.keys(parsed).length ? parsed : undefined;
}

/** Returns the items of a list response, or an empty array. */
export function asList(value: unknown): IDataObject[] {
	return Array.isArray(value) ? (value as IDataObject[]) : [];
}
