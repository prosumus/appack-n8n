import type {
	IAuthenticateGeneric,
	ICredentialDataDecryptedObject,
	ICredentialTestRequest,
	ICredentialType,
	IHttpRequestHelper,
	INodeProperties,
} from 'n8n-workflow';

/**
 * appack uses two tokens:
 * - the long-lived **API Token** (CMS: Settings → Developer → "Show token"), stored by the user
 * - a short-lived **Access Token** (valid 1 hour), fetched with the `getToken` query
 *
 * `preAuthentication` fetches the access token. Because `accessToken` is marked as
 * `expirable`, n8n calls `preAuthentication` again when a request fails with HTTP 401.
 */
export class AppackApi implements ICredentialType {
	name = 'appackApi';

	displayName = 'Appack (3rd-Party) API';

	icon = {
		light: 'file:../nodes/Appack3rdparty/appack.svg',
		dark: 'file:../nodes/Appack3rdparty/appack.dark.svg',
	} as const;

	documentationUrl = 'https://developer.appack.de/dev-guide/1/Verwendung.html';

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description: 'The API token from the appack CMS (Settings → Developer → Show token)',
		},
		{
			displayName: 'GraphQL Endpoint',
			name: 'endpoint',
			type: 'string',
			default: 'https://api.appack.de/graphql',
			description: 'Only change this for a test or staging system',
		},
		{
			displayName: 'Access Token',
			name: 'accessToken',
			type: 'hidden',
			typeOptions: { expirable: true, password: true },
			default: '',
		},
	];

	async preAuthentication(this: IHttpRequestHelper, credentials: ICredentialDataDecryptedObject) {
		const response = (await this.helpers.httpRequest({
			method: 'POST',
			url: credentials.endpoint as string,
			headers: {
				Authorization: `Bearer ${credentials.apiToken as string}`,
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
			body: { query: '{ getToken }' },
			json: true,
		})) as { data?: { getToken?: string }; errors?: Array<{ message: string }> };

		const accessToken = response.data?.getToken;
		if (!accessToken) {
			const reason = response.errors?.map((e) => e.message).join('; ') ?? 'no token returned';
			throw new Error(`Could not get an appack access token: ${reason}`);
		}

		return { accessToken };
	}

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.accessToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			method: 'POST',
			url: '={{$credentials.endpoint}}',
			body: { query: '{ whoami { appScope expiresAt claims } }' },
			json: true,
		},
		rules: [
			{
				// fails the test when whoami is null (e.g. missing permissions)
				type: 'responseSuccessBody',
				properties: {
					key: 'data.whoami',
					value: null,
					message: 'Token is not valid for the appack API',
				},
			},
		],
	};
}
