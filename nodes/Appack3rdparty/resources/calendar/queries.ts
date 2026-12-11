export const CALENDAR_FIELDS = `
	id title description color componentIds ownedByGroupId
	readerGroupIds writerGroupIds readerRoles { enumId enumKey value } writerRoles { enumId enumKey value }
	categories { id title color }
	iCalUrl iCalLastSynced hints retainEventsForDays canRead canWrite
`;

export const LIST_CALENDARS = `query {
	listCalendars { ${CALENDAR_FIELDS} }
}`;

export const LIST_CALENDAR_BY_COMPONENT_ID = `query ($componentId: ID!) {
	listCalendarByComponentId(componentId: $componentId) { ${CALENDAR_FIELDS} }
}`;

export const GET_CALENDAR = `query ($calendarId: ID!) {
	getCalender(calendarId: $calendarId) { ${CALENDAR_FIELDS} }
}`;

export const CREATE_CALENDAR = `mutation ($data: CalendarInput!) {
	createCalendar(data: $data) { ${CALENDAR_FIELDS} }
}`;

export const UPDATE_CALENDAR = `mutation ($calendarId: ID!, $data: CalendarInput!) {
	updateCalendar(calendarId: $calendarId, data: $data) { ${CALENDAR_FIELDS} }
}`;

export const DELETE_CALENDAR = `mutation ($calendarId: ID!) {
	deleteCalendar(calendarId: $calendarId)
}`;

export const GET_CALENDAR_ICAL_FEED_URL = `query ($calendarId: ID!) {
	getCalendarICalFeedUrl(calendarId: $calendarId)
}`;

export const REFRESH_CALENDAR_FROM_ICAL = `mutation ($calendarId: ID!) {
	refreshCalendarFromICal(calendarId: $calendarId) { ${CALENDAR_FIELDS} }
}`;
