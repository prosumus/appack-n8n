export const CALENDAR_EVENT_FIELDS = `
	id calendarId seriesId title subTitle description timeZoneId dateStart dateEnd allDay
	categories { id title }
	location { id title street postalCode city }
	detailLink registrationRequired publicRegistrationAllowed requiresApproval waitingListEnabled
	maxSignUps minSignUps maxAdditionalSignUps registrationCount
	cancelled cancellationReason contactId contactGroupId lastModificationDate
`;

export const FIND_CALENDAR_EVENTS = `query ($calendarIds: [ID]!, $range: DateRange, $search: String) {
	findCalendarEvents(calendarIds: $calendarIds, range: $range, search: $search) { ${CALENDAR_EVENT_FIELDS} }
}`;

export const GET_CALENDAR_EVENT = `query ($calendarEventId: ID!) {
	getCalendarEventById(calendarEventId: $calendarEventId) { ${CALENDAR_EVENT_FIELDS} }
}`;

export const CREATE_CALENDAR_EVENTS = `mutation ($calendarId: ID!, $data: CalendarEventTemplate!) {
	createCalendarEvents(calendarId: $calendarId, data: $data) { ${CALENDAR_EVENT_FIELDS} }
}`;

export const UPDATE_CALENDAR_EVENTS = `mutation ($eventId: ID!, $seriesId: ID, $data: CalendarEventTemplate!, $scope: ModificationScope!) {
	updateCalendarEvents(eventId: $eventId, seriesId: $seriesId, data: $data, scope: $scope) { ${CALENDAR_EVENT_FIELDS} }
}`;

export const DELETE_CALENDAR_EVENT = `mutation ($id: ID!, $scope: ModificationScope!) {
	deleteCalendarEvent(id: $id, scope: $scope)
}`;
