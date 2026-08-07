import api, { unwrap } from './api';
import type {
  Paginated,
  SupportTicket,
  SupportTicketDetail,
  TicketPriority,
  TicketReply,
  TicketStatus,
} from '../types';
import {
  normalizeSupportTicket,
  normalizeSupportTicketDetail,
  normalizeTicketList,
  normalizeTicketReply,
} from '../utils/normalizeApi';

export interface ListTicketsParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: '' | TicketStatus;
  priority?: '' | TicketPriority;
}

/**
 * Support ticket service. Powers /admin/reports (the Support Center).
 *
 * Backend contract:
 *   GET   /admin/tickets?page=&limit=&status=&priority=&search=
 *   GET   /admin/tickets/:id
 *   POST  /admin/tickets/:id/reply          body: { message }
 *   PATCH /admin/tickets/:id/status         body: { status }
 *   PATCH /admin/tickets/:id/priority       body: { priority }
 */
export const reportService = {
  listTickets: async (params: ListTicketsParams = {}): Promise<Paginated<SupportTicket>> => {
    const res = await unwrap<unknown>(
      api.get('/admin/tickets', {
        params: {
          page: params.page ?? 1,
          limit: params.pageSize ?? 20,
          search: params.search || undefined,
          status: params.status || undefined,
          priority: params.priority || undefined,
        },
      }),
    );
    return normalizeTicketList(res);
  },

  getTicket: async (id: string): Promise<SupportTicketDetail> => {
    const res = await unwrap<{ ticket?: Record<string, unknown> } | Record<string, unknown>>(
      api.get(`/admin/tickets/${id}`),
    );
    const raw =
      res && typeof res === 'object' && 'ticket' in res
        ? ((res.ticket ?? {}) as Record<string, unknown>)
        : (res as Record<string, unknown>);
    return normalizeSupportTicketDetail(raw);
  },

  replyTicket: async (id: string, body: string): Promise<TicketReply> => {
    const res = await unwrap<{ reply?: Record<string, unknown> } | Record<string, unknown>>(
      api.post(`/admin/tickets/${id}/reply`, { message: body }),
    );
    const raw =
      res && typeof res === 'object' && 'reply' in res
        ? ((res.reply ?? {}) as Record<string, unknown>)
        : (res as Record<string, unknown>);
    return normalizeTicketReply(raw);
  },

  setTicketStatus: async (id: string, status: TicketStatus): Promise<SupportTicket> => {
    const res = await unwrap<{ ticket?: Record<string, unknown> } | Record<string, unknown>>(
      api.patch(`/admin/tickets/${id}/status`, { status }),
    );
    const raw =
      res && typeof res === 'object' && 'ticket' in res
        ? ((res.ticket ?? {}) as Record<string, unknown>)
        : (res as Record<string, unknown>);
    return normalizeSupportTicket(raw);
  },

  setTicketPriority: async (id: string, priority: TicketPriority): Promise<SupportTicket> => {
    const res = await unwrap<{ ticket?: Record<string, unknown> } | Record<string, unknown>>(
      api.patch(`/admin/tickets/${id}/priority`, { priority }),
    );
    const raw =
      res && typeof res === 'object' && 'ticket' in res
        ? ((res.ticket ?? {}) as Record<string, unknown>)
        : (res as Record<string, unknown>);
    return normalizeSupportTicket(raw);
  },
};

export default reportService;
