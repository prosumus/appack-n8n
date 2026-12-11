import { PUSH_NOTIFICATION_FIELDS } from '../../shared/queries';

export const FIND_PUSH_NOTIFICATIONS = `query ($status: PushNotificationStatus!, $sort: Sort, $limit: Int) {
	findPushNotifications(status: $status, sort: $sort, limit: $limit) { ${PUSH_NOTIFICATION_FIELDS} componentId sound soundId critical }
}`;

export const UPDATE_PUSH_NOTIFICATION = `mutation ($id: ID!, $pushNotification: PushNotificationInput!) {
	updatePushNotification(id: $id, pushNotification: $pushNotification) { ${PUSH_NOTIFICATION_FIELDS} }
}`;

export const DELETE_PUSH_NOTIFICATION = `mutation ($id: ID!) {
	deletePushNotification(id: $id)
}`;

export const SEND_PUSH_NOTIFICATION_TO_EVENT_ATTENDEES = `mutation ($eventId: ID!, $profileIds: [String], $notification: PushNotificationInput) {
	sendPushNotificationToEventAttendees(eventId: $eventId, profileIds: $profileIds, notification: $notification)
}`;
