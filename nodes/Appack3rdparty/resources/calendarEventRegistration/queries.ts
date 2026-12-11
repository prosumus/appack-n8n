export const CALENDAR_EVENT_REGISTRATION_FIELDS = `
	id creationDate calendarEventId calendarId status waitingPosition comment payed formData
	clientId client { id name firstname email }
	seat { id userProfileId name firstname email phoneNumber comment }
`;

/** The mutations that return the updated event only select a few fields of it. */
const EVENT_SUMMARY = 'id title dateStart registrationCount maxSignUps';

export const LIST_CALENDAR_EVENT_REGISTRATIONS = `query ($calendarEventId: ID) {
	listCalendarEventRegistrations(calendarEventId: $calendarEventId) { ${CALENDAR_EVENT_REGISTRATION_FIELDS} }
}`;

export const LIST_CALENDAR_EVENT_REGISTRATIONS_IN_PERIOD = `query ($range: DateRange!, $calendarId: ID) {
	listCalendarEventRegistrationsInPeriod(range: $range, calendarId: $calendarId) { ${CALENDAR_EVENT_REGISTRATION_FIELDS} }
}`;

export const ENFORCE_CALENDAR_EVENT_REGISTRATION = `mutation ($request: CalendarEventRegistrationRequest) {
	enforceCalendarEventRegistration(request: $request) { ${CALENDAR_EVENT_REGISTRATION_FIELDS} }
}`;

export const APPROVE_CALENDAR_EVENT_REGISTRATION = `mutation ($registrationId: ID!, $comment: String) {
	approveCalendarEventRegistration(registrationId: $registrationId, comment: $comment) { ${CALENDAR_EVENT_REGISTRATION_FIELDS} }
}`;

export const REJECT_CALENDAR_EVENT_REGISTRATION = `mutation ($registrationId: ID!, $comment: String) {
	rejectPendingCalendarEventRegistration(registrationId: $registrationId, comment: $comment) { ${EVENT_SUMMARY} }
}`;

export const CANCEL_CALENDAR_EVENT_REGISTRATION = `mutation ($registrationId: ID!, $reason: String) {
	cancelCalendarEventRegistration(registrationId: $registrationId, reason: $reason) { ${EVENT_SUMMARY} }
}`;
