import api, { unwrap } from './api';
import type {
  Paginated,
  SupportTicket,
  SupportTicketDetail,
  TicketAuthor,
  TicketCategory,
  TicketPriority,
  TicketReply,
  TicketStatus,
} from '../types';

export interface ListTicketsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: '' | TicketStatus;
  priority?: '' | TicketPriority;
}

interface BackendTicketUser {
  id?: string | null;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
}

interface BackendTicket {
  id: string;
  subject?: string;
  description?: string;
  category?: string;
  priority?: string;
  status?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  resolvedAt?: string | null;
  replyCount?: number;
  repliesCount?: number;
  user?: BackendTicketUser | null;
  assignedAdmin?: { id?: string; name?: string } | null;
  replies?: BackendReply[];
}

interface BackendReply {
  id: string;
  ticketId?: string;
  message?: string;
  body?: string;
  createdAt?: string;
  attachments?: string[] | { url: string; name?: string }[];
  authorType?: string;
  author?: {
    id?: string | null;
    name?: string | null;
    email?: string | null;
    avatarUrl?: string | null;
  } | null;
}

interface BackendTicketsList {
  tickets?: BackendTicket[];
  data?: BackendTicket[];
  pagination?: { page?: number; limit?: number; total?: number };
  total?: number;
  page?: number;
  pageSize?: number;
}

const KNOWN_STATUSES = new Set<TicketStatus>(['open', 'in_progress', 'resolved', 'closed']);
const KNOWN_PRIORITIES = new Set<TicketPriority>(['low', 'medium', 'high', 'urgent']);
const KNOWN_CATEGORIES = new Set<TicketCategory>([
  'bug',
  'account',
  'abuse',
  'payment',
  'feature_request',
  'other',
]);

function mapStatus(status?: string): TicketStatus {
  if (status === 'pending_user') return 'in_progress';
  if (status && KNOWN_STATUSES.has(status as TicketStatus)) return status as TicketStatus;
  return 'open';
}

function mapPriority(priority?: string): TicketPriority {
  if (priority && KNOWN_PRIORITIES.has(priority as TicketPriority)) {
    return priority as TicketPriority;
  }
  return 'medium';
}

function mapCategory(category?: string): TicketCategory {
  if (category && KNOWN_CATEGORIES.has(category as TicketCategory)) {
    return category as TicketCategory;
  }
  if (category === 'general') return 'other';
  return 'other';
}

function mapUser(user?: BackendTicketUser | null): TicketAuthor {
  return {
    id: user?.id || 'unknown',
    name: user?.name || 'Unknown user',
    role: 'user',
    avatar: user?.avatarUrl || undefined,
  };
}

function mapReply(row: BackendReply, ticketId: string): TicketReply {
  const role: 'user' | 'admin' = row.authorType === 'admin' ? 'admin' : 'user';
  const attachments = (row.attachments || []).map((a, i) =>
    typeof a === 'string'
      ? { url: a, name: `Attachment ${i + 1}` }
      : { url: a.url, name: a.name || `Attachment ${i + 1}` },
  );
  return {
    id: row.id,
    ticketId: row.ticketId || ticketId,
    author: {
      id: row.author?.id || 'unknown',
      name: row.author?.name || (role === 'admin' ? 'Admin' : 'User'),
      role,
      avatar: row.author?.avatarUrl || undefined,
    },
    body: row.body || row.message || '',
    createdAt: row.createdAt || new Date().toISOString(),
    attachments,
  };
}

function mapTicket(row: BackendTicket): SupportTicket {
  return {
    id: row.id,
    subject: row.subject || '(no subject)',
    description: row.description || '',
    category: mapCategory(row.category),
    status: mapStatus(row.status),
    priority: mapPriority(row.priority),
    user: mapUser(row.user),
    assignedTo: row.assignedAdmin?.id
      ? {
          id: row.assignedAdmin.id,
          name: row.assignedAdmin.name || 'Admin',
          role: 'admin',
        }
      : undefined,
    createdAt: row.createdAt || new Date().toISOString(),
    updatedAt: row.updatedAt || row.createdAt || new Date().toISOString(),
    resolvedAt: row.resolvedAt || undefined,
    repliesCount: Number(row.repliesCount ?? row.replyCount ?? 0),
  };
}

function mapTicketDetail(row: BackendTicket): SupportTicketDetail {
  const base = mapTicket(row);
  const replies = (row.replies || []).map((r) => mapReply(r, row.id));
  return {
    ...base,
    replies,
    repliesCount: replies.length || base.repliesCount,
  };
}

/**
 * Support ticket service for /admin/reports.
 *
 * Maps to Core-Backend:
 *   GET   /admin/tickets
 *   GET   /admin/tickets/:id
 *   POST  /admin/tickets/:id/reply
 *   PATCH /admin/tickets/:id/status
 */
export const reportService = {
  listTickets: async (params: ListTicketsParams = {}): Promise<Paginated<SupportTicket>> => {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const payload = await unwrap<BackendTicketsList>(
      api.get('/admin/tickets', {
        params: {
          page,
          limit: pageSize,
          search: params.search || '',
          status: params.status || '',
          priority: params.priority || '',
        },
      }),
    );

    const rows = payload?.tickets ?? payload?.data ?? [];
    const data = rows.map(mapTicket);
    return {
      data,
      total: Number(payload?.pagination?.total ?? payload?.total ?? data.length),
      page: Number(payload?.pagination?.page ?? payload?.page ?? page),
      pageSize: Number(payload?.pagination?.limit ?? payload?.pageSize ?? pageSize),
    };
  },

  getTicket: async (id: string): Promise<SupportTicketDetail> => {
    const payload = await unwrap<BackendTicket | { ticket: BackendTicket }>(
      api.get(`/admin/tickets/${id}`),
    );
    const row =
      payload && typeof payload === 'object' && 'ticket' in payload
        ? (payload as { ticket: BackendTicket }).ticket
        : (payload as BackendTicket);
    return mapTicketDetail(row);
  },

  replyTicket: async (id: string, body: string): Promise<TicketReply> => {
    const payload = await unwrap<BackendReply | { reply: BackendReply }>(
      api.post(`/admin/tickets/${id}/reply`, { message: body }),
    );
    const row =
      payload && typeof payload === 'object' && 'reply' in payload
        ? (payload as { reply: BackendReply }).reply
        : (payload as BackendReply);
    return mapReply(row, id);
  },

  setTicketStatus: async (id: string, status: TicketStatus): Promise<SupportTicket> => {
    const payload = await unwrap<BackendTicket | { ticket: BackendTicket }>(
      api.patch(`/admin/tickets/${id}/status`, { status }),
    );
    const row =
      payload && typeof payload === 'object' && 'ticket' in payload
        ? (payload as { ticket: BackendTicket }).ticket
        : (payload as BackendTicket);
    return mapTicket(row);
  },

  setTicketPriority: async (id: string, priority: TicketPriority): Promise<SupportTicket> => {
    // Backend has no dedicated priority endpoint yet — keep UI responsive with a clear error.
    void id;
    void priority;
    throw Object.assign(new Error('Priority updates are not supported by the API yet.'), {
      status: 501,
      message: 'Priority updates are not supported by the API yet.',
    });
  },
};

export default reportService;
