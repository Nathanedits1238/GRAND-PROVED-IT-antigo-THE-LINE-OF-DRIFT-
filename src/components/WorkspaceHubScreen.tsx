import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  MessageSquare,
  RefreshCw,
  Plus,
  Trash2,
  Pencil,
  Send,
  LogOut,
  AlertTriangle,
  ExternalLink,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  X,
  Loader2,
  ShieldAlert
} from 'lucide-react';
import { GameLanguage, PlayerProfile } from '../types/game';
import { normalizeLanguage } from '../i18n/translations';
import {
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  invalidateWorkspaceToken,
  logoutWorkspace
} from '../services/googleWorkspaceAuth';
import {
  CalendarEventUpsertInput,
  createCalendarEvent,
  createChatSpace,
  createMessageReaction,
  deleteCalendarEvent,
  deleteChatMessage,
  GOOGLE_CHAT_CONSOLE_URL,
  GoogleCalendarEvent,
  GoogleCalendarListEntry,
  GoogleChatMembership,
  GoogleChatMessage,
  GoogleChatSpace,
  listCalendarEvents,
  listCalendars,
  listChatSpaces,
  listSpaceMembers,
  listSpaceMessages,
  sendSpaceMessage,
  updateCalendarEvent,
  WorkspaceApiError,
  WORKSPACE_PROJECT_ID
} from '../services/googleWorkspaceApi';

interface WorkspaceHubScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onUpdateProfile: (updates: Partial<PlayerProfile>) => void;
}

type WorkspaceTab = 'calendar' | 'chat';

interface PendingConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  onConfirm: () => Promise<void>;
}

const WS_TEXT: Record<
  GameLanguage,
  {
    title: string;
    subtitle: string;
    checkingAuth: string;
    connectTitle: string;
    connectDesc: string;
    calendarUnlock: string;
    chatUnlock: string;
    signOut: string;
    tabCalendar: string;
    tabChat: string;
    refresh: string;
    newEvent: string;
    editEvent: string;
    eventTitle: string;
    startTime: string;
    endTime: string;
    location: string;
    description: string;
    save: string;
    cancel: string;
    confirm: string;
    delete: string;
    noEvents: string;
    selectCalendar: string;
    spacesTitle: string;
    newSpace: string;
    spaceNamePlaceholder: string;
    spaceDescPlaceholder: string;
    noSpaces: string;
    selectSpaceHint: string;
    noMessages: string;
    messagePlaceholder: string;
    send: string;
    members: string;
    chatPrereqTitle: string;
    chatPrereqAccountNote: string;
    chatPrereqConsoleLink: string;
    reauthPrompt: string;
    signinBlocked: string;
  }
> = {
  pt: {
    title: 'Central Google Workspace',
    subtitle: 'Gerencie sua agenda e espaços de equipe diretamente no painel',
    checkingAuth: 'Verificando sessão do Google Workspace...',
    connectTitle: 'Conectar Google Calendar & Google Chat',
    connectDesc:
      'Entre com sua conta Google para visualizar e gerenciar eventos no Google Calendar e conversar nos espaços do Google Chat com sua permissão.',
    calendarUnlock: 'Google Calendar: listar calendários, criar, editar e excluir eventos reais.',
    chatUnlock: 'Google Chat: listar e criar espaços, ler e enviar mensagens e reações.',
    signOut: 'Desconectar',
    tabCalendar: 'Google Calendar',
    tabChat: 'Google Chat',
    refresh: 'Atualizar',
    newEvent: 'Novo Evento',
    editEvent: 'Editar Evento',
    eventTitle: 'Título do evento',
    startTime: 'Início',
    endTime: 'Término',
    location: 'Local (opcional)',
    description: 'Descrição (opcional)',
    save: 'Salvar Alterações',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Excluir',
    noEvents: 'Nenhum evento encontrado neste calendário.',
    selectCalendar: 'Calendário',
    spacesTitle: 'Espaços',
    newSpace: 'Novo Espaço',
    spaceNamePlaceholder: 'Nome do espaço (ex: Equipe Drift)',
    spaceDescPlaceholder: 'Descrição opcional',
    noSpaces: 'Nenhum espaço do Google Chat encontrado nesta conta.',
    selectSpaceHint: 'Selecione um espaço para visualizar as mensagens.',
    noMessages: 'Nenhuma mensagem neste espaço ainda.',
    messagePlaceholder: 'Escreva uma mensagem para o Google Chat...',
    send: 'Enviar',
    members: 'Membros',
    chatPrereqTitle: 'Configuração necessária para Google Chat',
    chatPrereqAccountNote:
      'Nota: A API do Google Chat exige uma conta Google Workspace Business/Enterprise (contas pessoais @gmail.com não são suportadas) e a configuração única do app no Console.',
    chatPrereqConsoleLink: 'Configurar App no Google Cloud Console',
    reauthPrompt: 'Sua sessão Google expirou (401). Faça login novamente para continuar.',
    signinBlocked: 'Login cancelado ou bloqueado. Permita pop-ups para conectar sua conta Google.'
  },
  en: {
    title: 'Google Workspace Hub',
    subtitle: 'Manage your live Google Calendar events and Google Chat spaces',
    checkingAuth: 'Checking Google Workspace session...',
    connectTitle: 'Connect Google Calendar & Google Chat',
    connectDesc:
      'Sign in with Google to view and update your Google Calendar events and communicate in Google Chat spaces with your permission.',
    calendarUnlock: 'Google Calendar: browse calendars, create, edit, and delete events.',
    chatUnlock: 'Google Chat: browse and create spaces, send messages, and add reactions.',
    signOut: 'Sign out',
    tabCalendar: 'Google Calendar',
    tabChat: 'Google Chat',
    refresh: 'Refresh',
    newEvent: 'New Event',
    editEvent: 'Edit Event',
    eventTitle: 'Event title',
    startTime: 'Start',
    endTime: 'End',
    location: 'Location (optional)',
    description: 'Description (optional)',
    save: 'Save Changes',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    noEvents: 'No upcoming events found on this calendar.',
    selectCalendar: 'Calendar',
    spacesTitle: 'Spaces',
    newSpace: 'New Space',
    spaceNamePlaceholder: 'Space name (e.g. Race Crew)',
    spaceDescPlaceholder: 'Optional description',
    noSpaces: 'No Google Chat spaces found on this account.',
    selectSpaceHint: 'Select a space to view and send messages.',
    noMessages: 'No messages in this space yet.',
    messagePlaceholder: 'Write a message to Google Chat...',
    send: 'Send',
    members: 'Members',
    chatPrereqTitle: 'Google Chat Setup Prerequisite',
    chatPrereqAccountNote:
      'Note: The Google Chat API requires a Business or Enterprise Google Workspace account (consumer @gmail.com accounts are not supported) plus one-time Chat app configuration in Cloud Console.',
    chatPrereqConsoleLink: 'Configure Chat App in Google Cloud Console',
    reauthPrompt: 'Your Google session expired (401). Please sign in again to continue.',
    signinBlocked: 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
  },
  es: {
    title: 'Centro Google Workspace',
    subtitle: 'Administra tus eventos de Google Calendar y espacios de Google Chat',
    checkingAuth: 'Verificando sesión de Google Workspace...',
    connectTitle: 'Conectar Google Calendar y Google Chat',
    connectDesc:
      'Inicia sesión con Google para ver y actualizar tus eventos de Google Calendar y conversar en espacios de Google Chat con tu permiso.',
    calendarUnlock: 'Google Calendar: ver calendarios, crear, editar y eliminar eventos.',
    chatUnlock: 'Google Chat: ver y crear espacios, enviar mensajes y reacciones.',
    signOut: 'Cerrar sesión',
    tabCalendar: 'Google Calendar',
    tabChat: 'Google Chat',
    refresh: 'Actualizar',
    newEvent: 'Nuevo Evento',
    editEvent: 'Editar Evento',
    eventTitle: 'Título del evento',
    startTime: 'Inicio',
    endTime: 'Fin',
    location: 'Ubicación (opcional)',
    description: 'Descripción (opcional)',
    save: 'Guardar Cambios',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Eliminar',
    noEvents: 'No se encontraron eventos próximos en este calendario.',
    selectCalendar: 'Calendario',
    spacesTitle: 'Espacios',
    newSpace: 'Nuevo Espacio',
    spaceNamePlaceholder: 'Nombre del espacio',
    spaceDescPlaceholder: 'Descripción opcional',
    noSpaces: 'No se encontraron espacios de Google Chat.',
    selectSpaceHint: 'Selecciona un espacio para ver los mensajes.',
    noMessages: 'Aún no hay mensajes en este espacio.',
    messagePlaceholder: 'Escribe un mensaje para Google Chat...',
    send: 'Enviar',
    members: 'Miembros',
    chatPrereqTitle: 'Requisito previo de Google Chat',
    chatPrereqAccountNote:
      'Nota: Google Chat API requiere una cuenta de Google Workspace Business/Enterprise (cuentas @gmail.com personales no son compatibles) y configurar la app en Cloud Console.',
    chatPrereqConsoleLink: 'Configurar App en Google Cloud Console',
    reauthPrompt: 'Tu sesión de Google expiró (401). Inicia sesión nuevamente.',
    signinBlocked: 'Inicio de sesión cancelado o bloqueado. Permite las ventanas emergentes.'
  },
  ko: {
    title: 'Google Workspace 허브',
    subtitle: '실시간 Google Calendar 일정 및 Google Chat 스페이스 관리',
    checkingAuth: 'Google Workspace 세션을 확인하는 중...',
    connectTitle: 'Google Calendar 및 Google Chat 연결',
    connectDesc:
      'Google 계정으로 로그인하면 권한 동의 후 Google Calendar 일정을 조회·수정하고 Google Chat 스페이스에서 메시지를 주고받을 수 있습니다.',
    calendarUnlock: 'Google Calendar: 캘린더 목록 및 일정 생성·수정·삭제',
    chatUnlock: 'Google Chat: 스페이스 목록·생성, 메시지 전송 및 반응 추가',
    signOut: '로그아웃',
    tabCalendar: 'Google Calendar',
    tabChat: 'Google Chat',
    refresh: '새로고침',
    newEvent: '새 일정',
    editEvent: '일정 수정',
    eventTitle: '일정 제목',
    startTime: '시작',
    endTime: '종료',
    location: '위치 (선택)',
    description: '설명 (선택)',
    save: '변경 저장',
    cancel: '취소',
    confirm: '확인',
    delete: '삭제',
    noEvents: '예정된 일정이 없습니다.',
    selectCalendar: '캘린더',
    spacesTitle: '스페이스',
    newSpace: '새 스페이스',
    spaceNamePlaceholder: '스페이스 이름',
    spaceDescPlaceholder: '설명 (선택)',
    noSpaces: 'Google Chat 스페이스가 없습니다.',
    selectSpaceHint: '스페이스를 선택해 메시지를 확인하세요.',
    noMessages: '아직 메시지가 없습니다.',
    messagePlaceholder: 'Google Chat에 보낼 메시지 입력...',
    send: '전송',
    members: '멤버',
    chatPrereqTitle: 'Google Chat 사전 설정 필요',
    chatPrereqAccountNote:
      '참고: Google Chat API는 Business 또는 Enterprise Google Workspace 계정(@gmail.com 개인 계정 미지원) 및 Cloud Console 앱 설정이 필요합니다.',
    chatPrereqConsoleLink: 'Google Cloud Console에서 앱 설정',
    reauthPrompt: 'Google 인증이 만료되었습니다(401). 다시 로그인해 주세요.',
    signinBlocked: '로그인이 취소되었거나 차단되었습니다. 팝업 차단을 해제해 주세요.'
  },
  zh: {
    title: 'Google Workspace 中心',
    subtitle: '直接管理您的实时 Google Calendar 日程与 Google Chat 聊天室',
    checkingAuth: '正在检查 Google Workspace 登录状态...',
    connectTitle: '连接 Google Calendar 与 Google Chat',
    connectDesc:
      '使用 Google 账号登录后，经您授权即可查看与编辑 Google Calendar 日程，并在 Google Chat 聊天室收发消息。',
    calendarUnlock: 'Google Calendar：浏览日历、创建、编辑和删除日程。',
    chatUnlock: 'Google Chat：浏览与创建聊天室、发送消息与表情回应。',
    signOut: '退出登录',
    tabCalendar: 'Google Calendar',
    tabChat: 'Google Chat',
    refresh: '刷新',
    newEvent: '新建日程',
    editEvent: '编辑日程',
    eventTitle: '日程标题',
    startTime: '开始时间',
    endTime: '结束时间',
    location: '地点（可选）',
    description: '说明（可选）',
    save: '保存更改',
    cancel: '取消',
    confirm: '确认',
    delete: '删除',
    noEvents: '当前日历中没有近期日程。',
    selectCalendar: '选择日历',
    spacesTitle: '聊天室',
    newSpace: '新建聊天室',
    spaceNamePlaceholder: '聊天室名称',
    spaceDescPlaceholder: '可选说明',
    noSpaces: '未找到 Google Chat 聊天室。',
    selectSpaceHint: '选择一个聊天室查看消息。',
    noMessages: '此聊天室暂无消息。',
    messagePlaceholder: '输入 Google Chat 消息...',
    send: '发送',
    members: '成员',
    chatPrereqTitle: 'Google Chat 前置配置提示',
    chatPrereqAccountNote:
      '提示：Google Chat API 需要 Google Workspace 企业/商业版账号（不支持个人 @gmail.com 账号），并需在 Cloud Console 中配置 Chat 应用。',
    chatPrereqConsoleLink: '前往 Google Cloud Console 配置应用',
    reauthPrompt: 'Google 会话已过期 (401)，请重新登录。',
    signinBlocked: '登录被取消或拦截，请允许弹窗后重试。'
  }
};

function toLocalDateTimeInput(iso?: string, fallbackOffsetHours = 1): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + fallbackOffsetHours * 3600 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatEventWindow(ev: GoogleCalendarEvent): string {
  const startRaw = ev.start?.dateTime || ev.start?.date;
  const endRaw = ev.end?.dateTime || ev.end?.date;
  if (!startRaw) return '';
  const sDate = new Date(startRaw);
  const eDate = endRaw ? new Date(endRaw) : null;
  if (Number.isNaN(sDate.getTime())) return startRaw;

  const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
  if (isAllDay) {
    return sDate.toLocaleDateString();
  }
  const sStr = sDate.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const eStr =
    eDate && !Number.isNaN(eDate.getTime())
      ? eDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';
  return eStr ? `${sStr} – ${eStr}` : sStr;
}

export const WorkspaceHubScreen: React.FC<WorkspaceHubScreenProps> = ({
  profile,
  onBack,
  onUpdateProfile
}) => {
  const lang = normalizeLanguage(profile.language);
  const copy = WS_TEXT[lang];

  // Auth State Machine (never seed fake data while signed out)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calendar');
  const [statusBanner, setStatusBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Calendar State
  const [calendars, setCalendars] = useState<GoogleCalendarListEntry[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('primary');
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isLoadingCalendar, setIsLoadingCalendar] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Event Editor Modal State
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<GoogleCalendarEvent | null>(null);
  const [eventSummary, setEventSummary] = useState('');
  const [eventStart, setEventStart] = useState('');
  const [eventEnd, setEventEnd] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventDesc, setEventDesc] = useState('');

  // Chat State
  const [spaces, setSpaces] = useState<GoogleChatSpace[]>([]);
  const [selectedSpaceName, setSelectedSpaceName] = useState<string | null>(null);
  const [messages, setMessages] = useState<GoogleChatMessage[]>([]);
  const [members, setMembers] = useState<GoogleChatMembership[]>([]);
  const [isLoadingSpaces, setIsLoadingSpaces] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [chatApiError, setChatApiError] = useState<WorkspaceApiError | null>(null);
  const [chatFallbackError, setChatFallbackError] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');

  // Create Space State
  const [showNewSpaceForm, setShowNewSpaceForm] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [newSpaceDesc, setNewSpaceDesc] = useState('');

  // Mandatory Explicit Confirmation Modal State
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [isExecutingConfirm, setIsExecutingConfirm] = useState(false);

  const handleApiError = useCallback(
    (err: unknown, context: 'calendar' | 'chat') => {
      if (err instanceof WorkspaceApiError) {
        if (err.isUnauthorized) {
          invalidateWorkspaceToken();
          setToken(null);
          setNeedsAuth(true);
          setAuthNotice(copy.reauthPrompt);
          return;
        }
        if (context === 'calendar') {
          setCalendarError(err.message);
        } else {
          setChatApiError(err);
          setChatFallbackError(err.message);
        }
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unexpected Workspace error';
      if (context === 'calendar') setCalendarError(msg);
      else setChatFallbackError(msg);
    },
    [copy.reauthPrompt]
  );

  const fetchCalendarData = useCallback(
    async (accessToken: string, calendarId = selectedCalendarId) => {
      setIsLoadingCalendar(true);
      setCalendarError(null);
      try {
        const [calList, evList] = await Promise.all([
          listCalendars(accessToken),
          listCalendarEvents(accessToken, calendarId)
        ]);
        setCalendars(calList);
        setEvents(evList);
      } catch (err) {
        handleApiError(err, 'calendar');
      } finally {
        setIsLoadingCalendar(false);
      }
    },
    [handleApiError, selectedCalendarId]
  );

  const fetchSpaceDetails = useCallback(
    async (accessToken: string, spaceName: string) => {
      setIsLoadingMessages(true);
      setChatApiError(null);
      setChatFallbackError(null);
      try {
        const [msgs, mems] = await Promise.all([
          listSpaceMessages(accessToken, spaceName),
          listSpaceMembers(accessToken, spaceName).catch(() => [])
        ]);
        setMessages(msgs);
        setMembers(mems);
      } catch (err) {
        handleApiError(err, 'chat');
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [handleApiError]
  );

  const fetchChatSpaces = useCallback(
    async (accessToken: string) => {
      setIsLoadingSpaces(true);
      setChatApiError(null);
      setChatFallbackError(null);
      try {
        const list = await listChatSpaces(accessToken);
        setSpaces(list);
        const nextSpace =
          (selectedSpaceName && list.some((s) => s.name === selectedSpaceName)
            ? selectedSpaceName
            : list[0]?.name) ?? null;
        setSelectedSpaceName(nextSpace);
        if (nextSpace) {
          await fetchSpaceDetails(accessToken, nextSpace);
        } else {
          setMessages([]);
          setMembers([]);
        }
      } catch (err) {
        handleApiError(err, 'chat');
      } finally {
        setIsLoadingSpaces(false);
      }
    },
    [fetchSpaceDetails, handleApiError, selectedSpaceName]
  );

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        if (signedInUser.email) {
          onUpdateProfile({ cloudAccountEmail: signedInUser.email });
        }
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [onUpdateProfile]);

  useEffect(() => {
    if (!token || needsAuth) return;
    if (activeTab === 'calendar') {
      void fetchCalendarData(token, selectedCalendarId);
    } else {
      void fetchChatSpaces(token);
    }
  }, [activeTab, token, needsAuth, selectedCalendarId, fetchCalendarData, fetchChatSpaces]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await signInWithGoogleWorkspace();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      if (result.user.email) {
        onUpdateProfile({ cloudAccountEmail: result.user.email });
      }
    } catch (err) {
      console.error('Google Workspace sign-in error:', err);
      setAuthNotice(copy.signinBlocked);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutWorkspace();
    setToken(null);
    setUser(null);
    setNeedsAuth(true);
    setCalendars([]);
    setEvents([]);
    setSpaces([]);
    setMessages([]);
    setMembers([]);
    setSelectedSpaceName(null);
    setChatApiError(null);
    setChatFallbackError(null);
    setCalendarError(null);
  };

  const openCreateEventModal = () => {
    setEditingEvent(null);
    setEventSummary('');
    setEventStart(toLocalDateTimeInput(undefined, 1));
    setEventEnd(toLocalDateTimeInput(undefined, 2));
    setEventLocation('');
    setEventDesc('');
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: GoogleCalendarEvent) => {
    setEditingEvent(ev);
    setEventSummary(ev.summary ?? '');
    setEventStart(toLocalDateTimeInput(ev.start?.dateTime || ev.start?.date, 1));
    setEventEnd(toLocalDateTimeInput(ev.end?.dateTime || ev.end?.date, 2));
    setEventLocation(ev.location ?? '');
    setEventDesc(ev.description ?? '');
    setEventModalOpen(true);
  };

  const showToast = (kind: 'success' | 'error', text: string) => {
    setStatusBanner({ kind, text });
    window.setTimeout(() => setStatusBanner(null), 4000);
  };

  const requestConfirmEventSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !eventSummary.trim() || !eventStart || !eventEnd) return;

    const startIso = new Date(eventStart).toISOString();
    const endIso = new Date(eventEnd).toISOString();
    const payload: CalendarEventUpsertInput = {
      summary: eventSummary.trim(),
      description: eventDesc.trim(),
      location: eventLocation.trim(),
      startIso,
      endIso
    };

    const targetCal = calendars.find((c) => c.id === selectedCalendarId)?.summary ?? 'Primary';
    const isEdit = Boolean(editingEvent);

    setPendingConfirm({
      title: isEdit ? copy.editEvent : copy.newEvent,
      description: isEdit
        ? `Atualizar o evento "${payload.summary}" no calendário "${targetCal}" (${new Date(startIso).toLocaleString()})?`
        : `Criar o evento "${payload.summary}" no calendário "${targetCal}" (${new Date(startIso).toLocaleString()})?`,
      confirmLabel: copy.confirm,
      onConfirm: async () => {
        if (editingEvent) {
          await updateCalendarEvent(token, selectedCalendarId, editingEvent.id, payload);
          showToast('success', `"${payload.summary}" atualizado.`);
        } else {
          await createCalendarEvent(token, selectedCalendarId, payload);
          showToast('success', `"${payload.summary}" criado no Google Calendar.`);
        }
        setEventModalOpen(false);
        await fetchCalendarData(token, selectedCalendarId);
      }
    });
  };

  const requestConfirmDeleteEvent = (ev: GoogleCalendarEvent) => {
    if (!token) return;
    const title = ev.summary || '(Sem título)';
    setPendingConfirm({
      title: copy.delete,
      description: `Excluir permanentemente o evento "${title}" do Google Calendar? Esta ação não pode ser desfeita.`,
      confirmLabel: copy.delete,
      isDestructive: true,
      onConfirm: async () => {
        await deleteCalendarEvent(token, selectedCalendarId, ev.id);
        showToast('success', `"${title}" removido do Google Calendar.`);
        await fetchCalendarData(token, selectedCalendarId);
      }
    });
  };

  const requestConfirmCreateSpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newSpaceName.trim()) return;
    const name = newSpaceName.trim();
    const desc = newSpaceDesc.trim();
    setPendingConfirm({
      title: copy.newSpace,
      description: `Criar o espaço "${name}" no Google Chat?`,
      confirmLabel: copy.confirm,
      onConfirm: async () => {
        const created = await createChatSpace(token, name, desc || undefined);
        setShowNewSpaceForm(false);
        setNewSpaceName('');
        setNewSpaceDesc('');
        setSelectedSpaceName(created.name);
        showToast('success', `Espaço "${name}" criado.`);
        await fetchChatSpaces(token);
      }
    });
  };

  const requestConfirmSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedSpaceName || !draftMessage.trim()) return;
    const text = draftMessage.trim();
    const spaceLabel =
      spaces.find((s) => s.name === selectedSpaceName)?.displayName || selectedSpaceName;

    setPendingConfirm({
      title: copy.send,
      description: `Enviar mensagem no espaço "${spaceLabel}": "${text}"?`,
      confirmLabel: copy.send,
      onConfirm: async () => {
        await sendSpaceMessage(token, selectedSpaceName, text);
        setDraftMessage('');
        showToast('success', 'Mensagem enviada ao Google Chat.');
        await fetchSpaceDetails(token, selectedSpaceName);
      }
    });
  };

  const requestConfirmReaction = (msg: GoogleChatMessage, emoji: string) => {
    if (!token || !selectedSpaceName) return;
    const preview = (msg.text || '').slice(0, 48);
    setPendingConfirm({
      title: `Reagir com ${emoji}`,
      description: `Adicionar reação ${emoji} na mensagem "${preview}${preview.length >= 48 ? '...' : ''}"?`,
      confirmLabel: copy.confirm,
      onConfirm: async () => {
        await createMessageReaction(token, msg.name, emoji);
        await fetchSpaceDetails(token, selectedSpaceName);
      }
    });
  };

  const requestConfirmDeleteMessage = (msg: GoogleChatMessage) => {
    if (!token || !selectedSpaceName) return;
    const preview = (msg.text || '').slice(0, 48);
    setPendingConfirm({
      title: copy.delete,
      description: `Excluir permanentemente a mensagem "${preview}${preview.length >= 48 ? '...' : ''}" do Google Chat?`,
      confirmLabel: copy.delete,
      isDestructive: true,
      onConfirm: async () => {
        await deleteChatMessage(token, msg.name);
        showToast('success', 'Mensagem excluída do Google Chat.');
        await fetchSpaceDetails(token, selectedSpaceName);
      }
    });
  };

  const executePendingConfirmation = async () => {
    if (!pendingConfirm) return;
    setIsExecutingConfirm(true);
    try {
      await pendingConfirm.onConfirm();
      setPendingConfirm(null);
    } catch (err) {
      setPendingConfirm(null);
      handleApiError(err, activeTab);
      if (err instanceof Error) {
        showToast('error', err.message);
      }
    } finally {
      setIsExecutingConfirm(false);
    }
  };

  const activeSpace = useMemo(
    () => spaces.find((s) => s.name === selectedSpaceName) ?? null,
    [spaces, selectedSpaceName]
  );

  // Loading state while auth is verified
  if (isCheckingAuth) {
    return (
      <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 gap-3">
        <Loader2 className="w-8 h-8 text-[#b3893b] animate-spin" />
        <p className="text-sm text-zinc-400">{copy.checkingAuth}</p>
      </div>
    );
  }

  // Signed-out landing state (no mocked/fake data)
  if (needsAuth) {
    return (
      <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
        <header className="max-w-3xl mx-auto w-full flex items-center gap-3 pb-4 border-b border-zinc-800">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {copy.title}
            </h1>
            <p className="text-xs text-zinc-400">{copy.subtitle}</p>
          </div>
        </header>

        <div className="max-w-xl mx-auto w-full my-auto py-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 sm:p-8 flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center text-[#b3893b]">
                <CalendarIcon className="w-5 h-5" />
              </div>
              <div className="w-11 h-11 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center text-[#b3893b]">
                <MessageSquare className="w-5 h-5" />
              </div>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold uppercase text-zinc-50">
                {copy.connectTitle}
              </h2>
              <p className="text-sm text-zinc-300 mt-1.5 leading-relaxed">{copy.connectDesc}</p>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2.5 text-xs text-zinc-300">
              <div className="flex items-start gap-2.5">
                <CalendarIcon className="w-4 h-4 text-[#b3893b] shrink-0 mt-0.5" />
                <span>{copy.calendarUnlock}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <MessageSquare className="w-4 h-4 text-[#b3893b] shrink-0 mt-0.5" />
                <span>{copy.chatUnlock}</span>
              </div>
            </div>

            {authNotice && (
              <div className="text-xs text-amber-300 bg-zinc-950 border border-amber-500/40 rounded-lg px-3.5 py-2.5 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{authNotice}</span>
              </div>
            )}

            <div className="pt-1 flex flex-col items-start gap-3">
              <button
                type="button"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="block w-full h-full"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingIn ? '...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>

              <p className="text-[11px] text-zinc-500 leading-relaxed">
                {copy.chatPrereqAccountNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Signed-in Live Workspace Hub
  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {copy.title}
            </h1>
            <p className="text-xs text-zinc-400">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (!token) return;
              if (activeTab === 'calendar') void fetchCalendarData(token, selectedCalendarId);
              else void fetchChatSpaces(token);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#b3893b]" />
            <span>{copy.refresh}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-red-300 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.signOut}</span>
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full my-5 flex flex-col gap-4 flex-1">
        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold border transition ${
              activeTab === 'calendar'
                ? 'bg-[#b3893b] text-zinc-950 border-[#b3893b]'
                : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            <span>{copy.tabCalendar}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold border transition ${
              activeTab === 'chat'
                ? 'bg-[#b3893b] text-zinc-950 border-[#b3893b]'
                : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{copy.tabChat}</span>
          </button>
        </div>

        {statusBanner && (
          <div
            className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
              statusBanner.kind === 'success'
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/50 border-red-500/40 text-red-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusBanner.text}</span>
          </div>
        )}

        {/* GOOGLE CALENDAR VIEW */}
        {activeTab === 'calendar' && (
          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900 border border-zinc-800 rounded-xl p-4">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  {copy.selectCalendar}:
                </span>
                <select
                  value={selectedCalendarId}
                  onChange={(e) => setSelectedCalendarId(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                >
                  <option value="primary">Primary Calendar</option>
                  {calendars
                    .filter((c) => !c.primary)
                    .map((cal) => (
                      <option key={cal.id} value={cal.id}>
                        {cal.summary}
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="button"
                onClick={openCreateEventModal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs transition"
              >
                <Plus className="w-4 h-4" />
                <span>{copy.newEvent}</span>
              </button>
            </div>

            {calendarError && (
              <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-4 text-xs text-red-200 flex items-center justify-between gap-3">
                <span>{calendarError}</span>
                <button
                  type="button"
                  onClick={() => token && fetchCalendarData(token, selectedCalendarId)}
                  className="px-3 py-1.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-100 font-bold"
                >
                  {copy.refresh}
                </button>
              </div>
            )}

            {isLoadingCalendar ? (
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-xl bg-zinc-900/70 border border-zinc-800 animate-pulse"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-400">
                {copy.noEvents}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl p-4 flex items-start justify-between gap-4 transition"
                  >
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <h3 className="text-sm font-bold text-zinc-100 truncate">
                        {ev.summary || '(Sem título)'}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1 text-amber-400/90 font-mono">
                          <Clock className="w-3.5 h-3.5" />
                          {formatEventWindow(ev)}
                        </span>
                        {ev.location && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                            {ev.location}
                          </span>
                        )}
                      </div>
                      {ev.description && (
                        <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{ev.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditEventModal(ev)}
                        className="p-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-amber-400 transition"
                        title={copy.editEvent}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => requestConfirmDeleteEvent(ev)}
                        className="p-2 rounded-lg bg-zinc-950 hover:bg-red-950/60 border border-zinc-800 text-zinc-400 hover:text-red-400 transition"
                        title={copy.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* GOOGLE CHAT VIEW */}
        {activeTab === 'chat' && (
          <section className="flex flex-col gap-4">
            {(chatApiError?.isChatAppNotFound || chatApiError?.isConsumerAccountUnsupported) && (
              <div className="bg-amber-950/35 border border-amber-500/45 rounded-xl p-4 flex flex-col gap-2.5">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-amber-300">{copy.chatPrereqTitle}</h3>
                    <p className="text-xs text-zinc-200 mt-1 break-words">{chatApiError.message}</p>
                    <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
                      {copy.chatPrereqAccountNote} (Project ID: <span className="font-mono">{WORKSPACE_PROJECT_ID}</span>)
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-7">
                  <a
                    href={GOOGLE_CHAT_CONSOLE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs transition"
                  >
                    <span>{copy.chatPrereqConsoleLink}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            )}

            {chatFallbackError &&
              !chatApiError?.isChatAppNotFound &&
              !chatApiError?.isConsumerAccountUnsupported && (
                <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-4 text-xs text-red-200">
                  {chatFallbackError}
                </div>
              )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[420px]">
              {/* Spaces Sidebar */}
              <div className="md:col-span-4 bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    {copy.spacesTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewSpaceForm((v) => !v)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-amber-400 transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{copy.newSpace}</span>
                  </button>
                </div>

                {showNewSpaceForm && (
                  <form
                    onSubmit={requestConfirmCreateSpace}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex flex-col gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={newSpaceName}
                      onChange={(e) => setNewSpaceName(e.target.value)}
                      placeholder={copy.spaceNamePlaceholder}
                      className="bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                    />
                    <input
                      type="text"
                      value={newSpaceDesc}
                      onChange={(e) => setNewSpaceDesc(e.target.value)}
                      placeholder={copy.spaceDescPlaceholder}
                      className="bg-zinc-900 border border-zinc-700 rounded px-2.5 py-1.5 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowNewSpaceForm(false)}
                        className="px-2.5 py-1 rounded text-[11px] bg-zinc-800 text-zinc-300"
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded text-[11px] font-bold bg-[#b3893b] text-zinc-950"
                      >
                        {copy.confirm}
                      </button>
                    </div>
                  </form>
                )}

                {isLoadingSpaces ? (
                  <div className="flex flex-col gap-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-11 rounded-lg bg-zinc-950 animate-pulse" />
                    ))}
                  </div>
                ) : spaces.length === 0 ? (
                  <p className="text-xs text-zinc-500 p-2">{copy.noSpaces}</p>
                ) : (
                  <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[340px]">
                    {spaces.map((space) => {
                      const active = space.name === selectedSpaceName;
                      return (
                        <button
                          key={space.name}
                          type="button"
                          onClick={() => {
                            setSelectedSpaceName(space.name);
                            if (token) void fetchSpaceDetails(token, space.name);
                          }}
                          className={`text-left px-3 py-2.5 rounded-lg border text-xs transition ${
                            active
                              ? 'bg-zinc-950 border-[#b3893b] text-zinc-100'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                          }`}
                        >
                          <div className="font-bold truncate">
                            {space.displayName || space.name}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-500 truncate mt-0.5">
                            {space.spaceType || space.type || 'SPACE'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Messages Thread */}
              <div className="md:col-span-8 bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between gap-3">
                {!activeSpace ? (
                  <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">
                    {copy.selectSpaceHint}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-800">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-zinc-100 truncate">
                          {activeSpace.displayName || activeSpace.name}
                        </h3>
                        {activeSpace.spaceDetails?.description && (
                          <p className="text-[11px] text-zinc-400 truncate">
                            {activeSpace.spaceDetails.description}
                          </p>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-md shrink-0">
                        <Users className="w-3.5 h-3.5 text-[#b3893b]" />
                        {members.length} {copy.members}
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto max-h-[300px] flex flex-col gap-2.5 pr-1">
                      {isLoadingMessages ? (
                        <div className="flex flex-col gap-2">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-14 rounded-lg bg-zinc-950 animate-pulse" />
                          ))}
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-xs text-zinc-500 py-8">
                          {copy.noMessages}
                        </div>
                      ) : (
                        messages.map((msg) => (
                          <div
                            key={msg.name}
                            className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex flex-col gap-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-amber-400">
                                {msg.sender?.displayName || msg.sender?.name || 'Member'}
                              </span>
                              <div className="flex items-center gap-2">
                                {msg.createTime && (
                                  <span className="text-[10px] font-mono text-zinc-500">
                                    {new Date(msg.createTime).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => requestConfirmDeleteMessage(msg)}
                                  className="text-zinc-500 hover:text-red-400 transition"
                                  title={copy.delete}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <p className="text-xs text-zinc-200 whitespace-pre-wrap break-words">
                              {msg.text || msg.formattedText || ''}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {msg.emojiReactionSummaries?.map((r, rIdx) => (
                                <span
                                  key={`${msg.name}_r_${rIdx}`}
                                  className="text-[10px] bg-zinc-900 border border-zinc-700 rounded px-1.5 py-0.5 text-zinc-200"
                                >
                                  {r.emoji?.unicode} {r.reactionCount ?? 1}
                                </span>
                              ))}
                              {['👍', '🔥', '🏁'].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => requestConfirmReaction(msg, emoji)}
                                  className="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded px-1.5 py-0.5 transition"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={requestConfirmSendMessage}
                      className="flex items-center gap-2 pt-2 border-t border-zinc-800"
                    >
                      <input
                        type="text"
                        value={draftMessage}
                        onChange={(e) => setDraftMessage(e.target.value)}
                        placeholder={copy.messagePlaceholder}
                        className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                      />
                      <button
                        type="submit"
                        disabled={!draftMessage.trim()}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] disabled:opacity-45 text-zinc-950 font-bold text-xs transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{copy.send}</span>
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Create / Edit Calendar Event Modal */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={requestConfirmEventSave}
            className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-5 flex flex-col gap-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-100">
                {editingEvent ? copy.editEvent : copy.newEvent}
              </h3>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-zinc-400">{copy.eventTitle}</label>
              <input
                type="text"
                required
                value={eventSummary}
                onChange={(e) => setEventSummary(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-zinc-400">{copy.startTime}</label>
                <input
                  type="datetime-local"
                  required
                  value={eventStart}
                  onChange={(e) => setEventStart(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-zinc-400">{copy.endTime}</label>
                <input
                  type="datetime-local"
                  required
                  value={eventEnd}
                  onChange={(e) => setEventEnd(e.target.value)}
                  className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-zinc-400">{copy.location}</label>
              <input
                type="text"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold text-zinc-400">{copy.description}</label>
              <textarea
                rows={3}
                value={eventDesc}
                onChange={(e) => setEventDesc(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100 outline-none focus:border-[#b3893b] resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-xs font-semibold text-zinc-200"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-xs font-bold text-zinc-950"
              >
                {copy.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MANDATORY Explicit Confirmation Dialog */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-5 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  pendingConfirm.isDestructive ? 'text-red-400' : 'text-amber-400'
                }`}
              />
              <div>
                <h3 className="text-sm font-bold text-zinc-100">{pendingConfirm.title}</h3>
                <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                  {pendingConfirm.description}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                disabled={isExecutingConfirm}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                disabled={isExecutingConfirm}
                onClick={executePendingConfirmation}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  pendingConfirm.isDestructive
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950'
                }`}
              >
                {isExecutingConfirm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{pendingConfirm.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
