import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_PROJECT_ID = firebaseConfig.projectId;
export const GOOGLE_CHAT_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${WORKSPACE_PROJECT_ID}`;

export class WorkspaceApiError extends Error {
  status: number;
  service: 'calendar' | 'chat';
  isUnauthorized: boolean;
  isChatAppNotFound: boolean;
  isConsumerAccountUnsupported: boolean;

  constructor(
    message: string,
    status: number,
    service: 'calendar' | 'chat'
  ) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
    this.service = service;
    this.isUnauthorized = status === 401;

    const lower = message.toLowerCase();
    this.isChatAppNotFound =
      service === 'chat' &&
      (status === 404 ||
        lower.includes('google chat app not found') ||
        lower.includes('configure the app in the google cloud console'));

    this.isConsumerAccountUnsupported =
      service === 'chat' &&
      !this.isChatAppNotFound &&
      (status === 403 ||
        lower.includes('google workspace') ||
        lower.includes('consumer') ||
        lower.includes('chat is disabled') ||
        lower.includes('not enabled for chat'));
  }
}

async function workspaceFetch<T>(
  url: string,
  accessToken: string,
  service: 'calendar' | 'chat',
  init?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {})
    }
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let payload: any = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!res.ok) {
    const apiMessage =
      payload?.error?.message ||
      payload?.message ||
      `Google ${service === 'chat' ? 'Chat' : 'Calendar'} API error (${res.status})`;
    throw new WorkspaceApiError(apiMessage, res.status, service);
  }

  return payload as T;
}

// =======================
// Google Calendar API v3
// =======================

export interface GoogleCalendarListEntry {
  id: string;
  summary: string;
  primary?: boolean;
  backgroundColor?: string;
  accessRole?: string;
}

export interface GoogleCalendarEventDateTime {
  dateTime?: string;
  date?: string;
  timeZone?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  status?: string;
  start?: GoogleCalendarEventDateTime;
  end?: GoogleCalendarEventDateTime;
  creator?: { email?: string; displayName?: string };
}

export interface CalendarEventUpsertInput {
  summary: string;
  description?: string;
  location?: string;
  startIso: string;
  endIso: string;
  timeZone?: string;
}

export async function listCalendars(accessToken: string): Promise<GoogleCalendarListEntry[]> {
  const data = await workspaceFetch<{ items?: GoogleCalendarListEntry[] }>(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    accessToken,
    'calendar'
  );
  return data.items ?? [];
}

export async function listCalendarEvents(
  accessToken: string,
  calendarId = 'primary',
  options?: { timeMin?: string; maxResults?: number }
): Promise<GoogleCalendarEvent[]> {
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: String(options?.maxResults ?? 25),
    timeMin: options?.timeMin ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  });

  const data = await workspaceFetch<{ items?: GoogleCalendarEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    accessToken,
    'calendar'
  );
  return data.items ?? [];
}

export async function createCalendarEvent(
  accessToken: string,
  calendarId: string,
  input: CalendarEventUpsertInput
): Promise<GoogleCalendarEvent> {
  const timeZone = input.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return workspaceFetch<GoogleCalendarEvent>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    accessToken,
    'calendar',
    {
      method: 'POST',
      body: JSON.stringify({
        summary: input.summary,
        description: input.description || undefined,
        location: input.location || undefined,
        start: { dateTime: input.startIso, timeZone },
        end: { dateTime: input.endIso, timeZone }
      })
    }
  );
}

export async function updateCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  input: CalendarEventUpsertInput
): Promise<GoogleCalendarEvent> {
  const timeZone = input.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  return workspaceFetch<GoogleCalendarEvent>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    accessToken,
    'calendar',
    {
      method: 'PATCH',
      body: JSON.stringify({
        summary: input.summary,
        description: input.description ?? '',
        location: input.location ?? '',
        start: { dateTime: input.startIso, timeZone },
        end: { dateTime: input.endIso, timeZone }
      })
    }
  );
}

export async function deleteCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  await workspaceFetch<void>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    accessToken,
    'calendar',
    { method: 'DELETE' }
  );
}

// =======================
// Google Chat API v1
// =======================

export interface GoogleChatSpace {
  name: string;
  type?: string;
  spaceType?: 'SPACE' | 'GROUP_CHAT' | 'DIRECT_MESSAGE' | string;
  displayName?: string;
  singleUserBotDm?: boolean;
  threaded?: boolean;
  spaceUri?: string;
  spaceDetails?: {
    description?: string;
    guidelines?: string;
  };
}

export interface GoogleChatEmojiReactionSummary {
  emoji?: { unicode?: string };
  reactionCount?: number;
}

export interface GoogleChatMessage {
  name: string;
  sender?: {
    name?: string;
    displayName?: string;
    type?: string;
  };
  createTime?: string;
  text?: string;
  formattedText?: string;
  thread?: { name?: string };
  emojiReactionSummaries?: GoogleChatEmojiReactionSummary[];
}

export interface GoogleChatMembership {
  name: string;
  member?: {
    name?: string;
    displayName?: string;
    type?: string;
  };
  role?: string;
}

export async function listChatSpaces(accessToken: string): Promise<GoogleChatSpace[]> {
  const data = await workspaceFetch<{ spaces?: GoogleChatSpace[] }>(
    'https://chat.googleapis.com/v1/spaces?pageSize=50',
    accessToken,
    'chat'
  );
  return data.spaces ?? [];
}

export async function createChatSpace(
  accessToken: string,
  displayName: string,
  description?: string
): Promise<GoogleChatSpace> {
  return workspaceFetch<GoogleChatSpace>(
    'https://chat.googleapis.com/v1/spaces',
    accessToken,
    'chat',
    {
      method: 'POST',
      body: JSON.stringify({
        spaceType: 'SPACE',
        displayName,
        ...(description ? { spaceDetails: { description } } : {})
      })
    }
  );
}

export async function listSpaceMessages(
  accessToken: string,
  spaceName: string,
  pageSize = 35
): Promise<GoogleChatMessage[]> {
  const params = new URLSearchParams({
    orderBy: 'createTime desc',
    pageSize: String(pageSize)
  });
  const data = await workspaceFetch<{ messages?: GoogleChatMessage[] }>(
    `https://chat.googleapis.com/v1/${spaceName}/messages?${params.toString()}`,
    accessToken,
    'chat'
  );
  const messages = data.messages ?? [];
  return [...messages].reverse();
}

export async function sendSpaceMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<GoogleChatMessage> {
  return workspaceFetch<GoogleChatMessage>(
    `https://chat.googleapis.com/v1/${spaceName}/messages`,
    accessToken,
    'chat',
    {
      method: 'POST',
      body: JSON.stringify({ text })
    }
  );
}

export async function deleteChatMessage(
  accessToken: string,
  messageName: string
): Promise<void> {
  await workspaceFetch<void>(
    `https://chat.googleapis.com/v1/${messageName}`,
    accessToken,
    'chat',
    { method: 'DELETE' }
  );
}

export async function createMessageReaction(
  accessToken: string,
  messageName: string,
  unicodeEmoji: string
): Promise<void> {
  await workspaceFetch<unknown>(
    `https://chat.googleapis.com/v1/${messageName}/reactions`,
    accessToken,
    'chat',
    {
      method: 'POST',
      body: JSON.stringify({
        emoji: { unicode: unicodeEmoji }
      })
    }
  );
}

export async function listSpaceMembers(
  accessToken: string,
  spaceName: string
): Promise<GoogleChatMembership[]> {
  const data = await workspaceFetch<{ memberships?: GoogleChatMembership[] }>(
    `https://chat.googleapis.com/v1/${spaceName}/members?pageSize=50`,
    accessToken,
    'chat'
  );
  return data.memberships ?? [];
}
