import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { returnAllOption } from '../../shared/descriptions';
import {
	CREATE_USER_PROFILE,
	DELETE_USER_PROFILE,
	FIND_ONE_USER_PROFILE,
	FIND_USER_PROFILE,
	FIND_USER_PROFILES_MODIFIED_SINCE,
	UPDATE_USER_PROFILE,
} from '../../shared/queries';
import { appackGraphql, appackGraphqlAllPages, compact } from '../../shared/transport';

const show = { resource: ['userProfile'] };
const forOps = (...operation: string[]) => ({ show: { ...show, operation } });

/** Fields of `UserProfileInput` offered in the UI. Others can be set via "Custom Fields (JSON)". */
const profileFields: INodeProperties[] = [
	{ displayName: 'City', name: 'city', type: 'string', default: '' },
	{ displayName: 'Entry Date', name: 'entryDate', type: 'dateTime', default: '' },
	{ displayName: 'Exit Date', name: 'exitDate', type: 'dateTime', default: '' },
	{
		displayName: 'External ID',
		name: 'externalId',
		type: 'string',
		default: '',
		description: 'ID of the profile in your external system (CRM, member database, ...)',
	},
	{ displayName: 'First Name', name: 'firstname', type: 'string', default: '' },
	{
		displayName: 'Group IDs',
		name: 'groupIds',
		type: 'string',
		default: '',
		description: 'Comma-separated group IDs',
	},
	{
		displayName: 'Locked',
		name: 'locked',
		type: 'boolean',
		default: false,
		description: 'Whether the profile is locked',
	},
	{ displayName: 'Membership Number', name: 'membershipNumber', type: 'string', default: '' },
	{
		displayName: 'Membership Status',
		name: 'membershipStatus',
		type: 'string',
		default: '',
		placeholder: 'e.g. active',
	},
	{ displayName: 'Phone', name: 'phone', type: 'string', default: '' },
	{ displayName: 'Phone Mobile', name: 'phoneMobile', type: 'string', default: '' },
	{ displayName: 'Postcode', name: 'postcode', type: 'string', default: '' },
	{ displayName: 'Street', name: 'street', type: 'string', default: '' },
	{ displayName: 'Title', name: 'title', type: 'string', default: '' },
];

const enumValueCollection = (displayName: string, name: string): INodeProperties => ({
	displayName,
	name,
	type: 'fixedCollection',
	typeOptions: { multipleValues: true },
	default: {},
	description: 'Values of a custom enum of the app (see Settings → Enums in the CMS)',
	options: [
		{
			displayName: 'Value',
			name: 'values',
			values: [
				{
					displayName: 'Enum ID',
					name: 'enumId',
					type: 'string',
					default: '',
					placeholder: 'e.g. 00_Appack_TEMPLATE-roles',
				},
				{
					displayName: 'Enum Key',
					name: 'enumKey',
					type: 'string',
					default: '',
					placeholder: 'e.g. M',
				},
				{
					displayName: 'Value',
					name: 'value',
					type: 'string',
					default: '',
					placeholder: 'e.g. Mitglied',
				},
			],
		},
	],
});

export const userProfileDescription: INodeProperties[] = [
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
				action: 'Create a user profile',
				description: 'Create a new app user',
			},
			{ name: 'Delete', value: 'delete', action: 'Delete a user profile' },
			{ name: 'Get', value: 'get', action: 'Get a user profile' },
			{
				name: 'Get Changed Since',
				value: 'getChangedSince',
				action: 'Get user profiles changed since a date',
				description: 'Get user profiles modified since a point in time',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many user profiles',
				description: 'Search user profiles',
			},
			{ name: 'Update', value: 'update', action: 'Update a user profile' },
		],
		default: 'getAll',
	},
	{
		displayName: 'Profile ID',
		name: 'profileId',
		type: 'string',
		required: true,
		default: '',
		displayOptions: forOps('get', 'update', 'delete'),
	},
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		required: true,
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Last Name',
		name: 'name',
		type: 'string',
		default: '',
		displayOptions: forOps('create'),
	},
	{
		displayName: 'Since',
		name: 'since',
		type: 'dateTime',
		required: true,
		default: '',
		displayOptions: forOps('getChangedSince'),
	},
	{
		displayName: 'Search',
		name: 'search',
		type: 'string',
		default: '',
		description: 'Free-text search, e.g. a name',
		displayOptions: forOps('getAll'),
	},
	...returnAllOption({ ...show, operation: ['getAll'] }),
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('create'),
		options: profileFields,
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: forOps('update'),
		options: [
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
			},
			{ displayName: 'Last Name', name: 'name', type: 'string', default: '' },
			...profileFields,
		],
	},
	{
		...enumValueCollection('Roles', 'roles'),
		displayOptions: forOps('create', 'update'),
	},
	{
		...enumValueCollection('Departments', 'departments'),
		displayOptions: forOps('create', 'update'),
	},
	{
		displayName: 'Custom Fields (JSON)',
		name: 'customFields',
		type: 'json',
		default: '{}',
		description: 'Project-specific fields of the profile (customFields)',
		displayOptions: forOps('create', 'update'),
	},
];

/** Builds a `UserProfileInput` from the node parameters. */
function buildUserProfileInput(
	this: IExecuteFunctions,
	i: number,
	fields: IDataObject,
): IDataObject {
	const input: IDataObject = compact({ ...fields });

	if (typeof input.groupIds === 'string') {
		input.groupIds = input.groupIds
			.split(',')
			.map((id) => id.trim())
			.filter(Boolean);
	}

	for (const key of ['roles', 'departments']) {
		const values = (this.getNodeParameter(key, i, {}) as { values?: IDataObject[] }).values;
		if (values?.length) input[key] = values;
	}

	const customFields = this.getNodeParameter('customFields', i, '{}');
	const parsed =
		typeof customFields === 'string'
			? (JSON.parse(customFields || '{}') as IDataObject)
			: (customFields as IDataObject);
	if (Object.keys(parsed).length) input.customFields = parsed;

	return input;
}

export async function executeUserProfile(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<IDataObject | IDataObject[]> {
	switch (operation) {
		case 'get': {
			const profileId = this.getNodeParameter('profileId', i) as string;
			const data = await appackGraphql.call(this, FIND_ONE_USER_PROFILE, { profileId });
			return data.findOneUserProfile as IDataObject;
		}
		case 'getAll': {
			const search = this.getNodeParameter('search', i) as string;
			const returnAll = this.getNodeParameter('returnAll', i) as boolean;
			const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
			return await appackGraphqlAllPages.call(
				this,
				FIND_USER_PROFILE,
				'findUserProfile',
				{ search },
				limit,
			);
		}
		case 'getChangedSince': {
			const since = this.getNodeParameter('since', i) as string;
			const data = await appackGraphql.call(this, FIND_USER_PROFILES_MODIFIED_SINCE, {
				since: new Date(since).toISOString(),
			});
			return (data.findUserProfilesModifiedSince ?? []) as IDataObject[];
		}
		case 'create': {
			const fields = {
				email: this.getNodeParameter('email', i),
				name: this.getNodeParameter('name', i),
				...(this.getNodeParameter('additionalFields', i) as IDataObject),
			};
			const userProfile = buildUserProfileInput.call(this, i, fields);
			const data = await appackGraphql.call(this, CREATE_USER_PROFILE, { userProfile });
			return data.createUserProfile as IDataObject;
		}
		case 'update': {
			const id = this.getNodeParameter('profileId', i) as string;
			const userProfile = buildUserProfileInput.call(
				this,
				i,
				this.getNodeParameter('updateFields', i) as IDataObject,
			);
			const data = await appackGraphql.call(this, UPDATE_USER_PROFILE, { id, userProfile });
			return data.updateUserProfile as IDataObject;
		}
		case 'delete': {
			const id = this.getNodeParameter('profileId', i) as string;
			const data = await appackGraphql.call(this, DELETE_USER_PROFILE, { id });
			return { deleted: true, id: data.deleteUserProfile };
		}
	}
	throw new Error(`Unknown operation "${operation}"`);
}
