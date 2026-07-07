import api, { unwrap } from './api';
import type {
  Paginated,
  SupportTicket,
  SupportTicketDetail,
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

const BASE = '/admin/tickets';

export const reportService = {
  listTickets: (params: ListTicketsParams = {}) =>
    unwrap<Paginated<SupportTicket>>(api.get(BASE, { params })),

  getTicket: (id: string) =>
    unwrap<SupportTicketDetail>(api.get(`${BASE}/${id}`)),

  replyTicket: (id: string, body: string, isInternalNote = false) =>
    unwrap<TicketReply>(
      api.post(`${BASE}/${id}/reply`, { message: body, isInternalNote }),
    ),

  setTicketStatus: (id: string, status: TicketStatus) =>
    unwrap<SupportTicket>(api.patch(`${BASE}/${id}/status`, { status })),

  setTicketPriority: (id: string, priority: TicketPriority) =>
    unwrap<SupportTicket>(api.patch(`${BASE}/${id}/priority`, { priority })),
};

export default reportService;
