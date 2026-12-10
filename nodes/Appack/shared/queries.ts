/**
 * GraphQL documents used by the nodes.
 * Signatures checked against https://developer.appack.de/api/index.html (schema from 2026-11-26).
 *
 * The field selections are a sensible default. Use the "Custom GraphQL" resource
 * if you need other fields.
 */

// ---------- fragments ----------

const ENUM_VALUE = 'enumId enumKey value';

export const USER_PROFILE_FIELDS = `
	id externalId email name firstname title salutation { ${ENUM_VALUE} }
	roles { ${ENUM_VALUE} } departments { ${ENUM_VALUE} } groups { id name }
	membershipNumber membershipStatus phone phoneMobile street postcode city country { ${ENUM_VALUE} }
	birthday entryDate exitDate locked accountActive created lastModified customFields tagIds
`;

export const PUSH_NOTIFICATION_FIELDS = `
	id status mode title message url imageUrl sheduleDate dispatchDate
	channelIds roleIds departmentIds groupIds androidUsers iphoneUsers pending
`;

export const BOOKING_RESOURCE_FIELDS = `
	id name text link tags active pool poolId requiredBookingApproval
	bookingAllowedGroupIds responsibleProfileId bookingFormId rule schedules
`;

export const BOOKING_FIELDS = `
	id status start end comment participants payed creationDate partIds
	profileId profileName profileMail formData
	resource { id name }
	slots { start end }
`;

// ---------- user profile ----------

export const FIND_ONE_USER_PROFILE = `query ($profileId: String!) {
	findOneUserProfile(profileId: $profileId) { ${USER_PROFILE_FIELDS} }
}`;

export const FIND_USER_PROFILE = `query ($search: String, $page: Int, $size: Int) {
	findUserProfile(search: $search, page: { page: $page, size: $size, sort: { direction: ASC, property: "name" } }) {
		totalcount
		content { ${USER_PROFILE_FIELDS} }
	}
}`;

export const FIND_USER_PROFILES_MODIFIED_SINCE = `query ($since: Date) {
	findUserProfilesModifiedSince(since: $since) { ${USER_PROFILE_FIELDS} }
}`;

export const CREATE_USER_PROFILE = `mutation ($userProfile: UserProfileInput!) {
	createUserProfile(userProfile: $userProfile) { ${USER_PROFILE_FIELDS} }
}`;

export const UPDATE_USER_PROFILE = `mutation ($id: ID!, $userProfile: UserProfileInput!) {
	updateUserProfile(id: $id, userProfile: $userProfile) { ${USER_PROFILE_FIELDS} }
}`;

export const DELETE_USER_PROFILE = `mutation ($id: ID!) {
	deleteUserProfile(id: $id)
}`;

// ---------- push notification ----------

export const LIST_PUSH_CHANNELS = `query {
	listPushChannels { id number name description active autoSubscribe subscriptionCount allowedGroupIds }
}`;

export const SEND_PUSH_NOTIFICATION_TO_DEVICES = `mutation ($notification: PushNotificationInput) {
	sendPushNotificationToDevices(notification: $notification) { ${PUSH_NOTIFICATION_FIELDS} }
}`;

export const SEND_PUSH_NOTIFICATION_TO_PROFILE = `mutation ($notification: PushNotificationInput, $profileId: String!) {
	sendPushNotificationToProfile(notification: $notification, profileId: $profileId) { ${PUSH_NOTIFICATION_FIELDS} }
}`;

// ---------- booking ----------

export const FIND_BOOKINGS = `query ($componentId: ID!, $resourceId: String) {
	findBookings(componentId: $componentId, resourceId: $resourceId) { ${BOOKING_FIELDS} }
}`;

export const FIND_BOOKING_HISTORY = `query ($componentId: ID!, $from: Date!, $to: Date!, $search: String, $resourceIds: [String!], $page: Int!, $size: Int!) {
	findBookingHistory(componentId: $componentId, request: { from: $from, to: $to, search: $search, resourceIds: $resourceIds, page: $page, size: $size }) {
		totalcount
		content { ${BOOKING_FIELDS} }
	}
}`;

export const CREATE_BOOKINGS = `mutation ($bookings: [BookingInput]!) {
	createBookings(bookings: $bookings) { ${BOOKING_FIELDS} }
}`;

export const APPROVE_BOOKING = `mutation ($bookingId: ID!) {
	approveBooking(bookingId: $bookingId) { ${BOOKING_FIELDS} }
}`;

export const DELETE_BOOKING = `mutation ($id: ID!, $comment: String) {
	deleteBooking(id: $id, comment: $comment) { ${BOOKING_FIELDS} }
}`;

// ---------- booking resource ----------

export const FIND_BOOKING_RESOURCES = `query ($componentId: String!, $activeOnly: Boolean) {
	findBookingResources(componentId: $componentId, activeOnly: $activeOnly) { ${BOOKING_RESOURCE_FIELDS} }
}`;

export const FIND_BOOKING_RESOURCE_BY_ID = `query ($id: ID!) {
	findBookingResourceById(id: $id) { ${BOOKING_RESOURCE_FIELDS} }
}`;

// ---------- app structure ----------

export const LIST_COMPONENT_REFERENCES = `query {
	listComponentReferences { ref name title type }
}`;
