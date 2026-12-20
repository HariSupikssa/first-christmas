// One interface, two backends: DynamoDB in AWS, a Map when running locally or in tests.
const TTL_SECONDS = 60 * 60 * 24 * 60;

function memoryStore() {
  const rows = new Map();
  const key = (pk, sk) => `${pk}\u0000${sk}`;
  return {
    async put(item) { rows.set(key(item.pk, item.sk), { ...item }); },
    async get(pk, sk) { const r = rows.get(key(pk, sk)); return r ? { ...r } : null; },
    async query(pk, skPrefix = '') {
      return [...rows.values()]
        .filter((r) => r.pk === pk && r.sk.startsWith(skPrefix))
        .sort((a, b) => (a.sk < b.sk ? -1 : 1))
        .map((r) => ({ ...r }));
    },
  };
}

function dynamoStore(table) {
  const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
  const { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');
  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));
  return {
    async put(item) { await doc.send(new PutCommand({ TableName: table, Item: item })); },
    async get(pk, sk) {
      const r = await doc.send(new GetCommand({ TableName: table, Key: { pk, sk } }));
      return r.Item || null;
    },
    async query(pk, skPrefix = '') {
      const items = [];
      let last;
      do {
        const r = await doc.send(new QueryCommand({
          TableName: table,
          KeyConditionExpression: skPrefix ? 'pk = :pk AND begins_with(sk, :sk)' : 'pk = :pk',
          ExpressionAttributeValues: skPrefix ? { ':pk': pk, ':sk': skPrefix } : { ':pk': pk },
          ExclusiveStartKey: last,
        }));
        items.push(...r.Items);
        last = r.LastEvaluatedKey;
      } while (last);
      return items;
    },
  };
}

const expiry = () => Math.floor(Date.now() / 1000) + TTL_SECONDS;

module.exports = { memoryStore, dynamoStore, expiry };
