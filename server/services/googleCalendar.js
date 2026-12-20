
const { google } = require("googleapis");

const GoogleConnection = require("../models/GoogleConnection");
const { decryptToken } = require("../utils/googleTokens");

// Get an authenticated Google Calendar client
async function getGoogleCalendar() {
  const connection = await GoogleConnection.findOne({
    accountKey: "primary",
  });

  if (!connection) {
    throw new Error("Google Calendar is not connected");
  }

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  const refreshToken = decryptToken(
    connection.encryptedRefreshToken
  );

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
  });

  return google.calendar({
    version: "v3",
    auth: oauth2Client,
  });
}

// Calculate event end time (30 minutes after start)
function calculateEndTime(date, time) {
  const [hours, minutes] = time.split(":").map(Number);

  const dateObject = new Date(
    `${date}T00:00:00Z`
  );

  dateObject.setUTCMinutes(
    hours * 60 + minutes + 30
  );

  const endDate = dateObject.toISOString().slice(0, 10);

  const endHours = String(
    dateObject.getUTCHours()
  ).padStart(2, "0");

  const endMinutes = String(
    dateObject.getUTCMinutes()
  ).padStart(2, "0");

  return {
    date: endDate,
    time: `${endHours}:${endMinutes}`,
  };
}

// Build calendar event details
function buildEvent(customer) {
  const { name, phone, propertyType, location, notes } = customer;

  const date = customer.followUpDate;
  const time = customer.followUpTime;

  if (!date || !time) {
    throw new Error(
      "Follow-up date and time are required"
    );
  }

  const { date: endDate, time: endTime } =
    calculateEndTime(date, time);

  return {
    summary: `Customer Follow-up - ${name}`,

    description: [
      `Customer: ${name}`,
      `Phone: ${phone}`,
      `Property Type: ${propertyType || "Not specified"}`,
      `Location: ${location || "Not specified"}`,
      `Notes: ${notes || "No notes"}`,
      "",
      "Created by EstateFollow",
    ].join("\n"),

    start: {
      dateTime: `${date}T${time}:00`,
      timeZone: "Asia/Kolkata",
    },

    end: {
      dateTime: `${endDate}T${endTime}:00`,
      timeZone: "Asia/Kolkata",
    },

    reminders: {
  useDefault: false,
  overrides: [
    {
      method: "email",
      minutes: 1440, // 24 hours before
    },
    {
      method: "popup",
      minutes: 30, // 30 minutes before
    },
    {
      method: "popup",
      minutes: 10, // 10 minutes before
    },
  ],
},
  };
}

// Create a Google Calendar event
async function createCalendarEvent(customer) {
  const calendar = await getGoogleCalendar();

  const event = await calendar.events.insert({
    calendarId: "primary",
    requestBody: buildEvent(customer),
  });

  return event.data.id;
}

// Update an existing Google Calendar event
async function updateCalendarEvent(eventId, customer) {
  const calendar = await getGoogleCalendar();

  await calendar.events.update({
    calendarId: "primary",
    eventId,
    requestBody: buildEvent(customer),
  });
}

// Delete a Google Calendar event
async function deleteCalendarEvent(eventId) {
  const calendar = await getGoogleCalendar();

  await calendar.events.delete({
    calendarId: "primary",
    eventId,
  });
}

module.exports = {
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
};
