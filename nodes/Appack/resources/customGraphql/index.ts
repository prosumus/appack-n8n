import type { IDataObject, IExecuteFunctions, INodeProperties } from 'n8n-workflow';
import { appackGraphql } from '../../shared/transport';

const show = { resource: ['customGraphql'] };

export const customGraphqlDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		options: [
			{
				name: 'Execute Query',
				value: 'execute',
				action: 'Execute a query or mutation',
				description: 'Run any query or mutation of the appack API',
			},
		],
		default: 'execute',
	},
	{
		displayName: 'Query',
		name: 'query',
		type: 'string',
		typeOptions: { rows: 8 },
		required: true,
		default: '',
		placeholder: 'query { listPushChannels { name } }',
		description:
			'GraphQL query or mutation. Reference: <a href="https://developer.appack.de/api/index.html">developer.appack.de/api</a>.',
		displayOptions: { show },
	},
	{
		displayName: 'Variables (JSON)',
		name: 'variables',
		type: 'json',
		default: '{}',
		displayOptions: { show },
	},
];

export async function executeCustomGraphql(
	this: IExecuteFunctions,
	_operation: string,
	i: number,
): Promise<IDataObject> {
	const query = this.getNodeParameter('query', i) as string;
	const rawVariables = this.getNodeParameter('variables', i, '{}');
	const variables =
		typeof rawVariables === 'string'
			? (JSON.parse(rawVariables || '{}') as IDataObject)
			: (rawVariables as IDataObject);
	return await appackGraphql.call(this, query, variables);
}
