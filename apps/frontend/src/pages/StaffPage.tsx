import { useState } from 'react';
import { Badge, Heading, Text, Textarea } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Stack } from '../components/ui/layout';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { Ticket, WhitelistApplication } from '../utils/types';
import { STAFF_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';

async function fetchPendingWhitelist(): Promise<WhitelistApplication[]> {
  const response = await api.get<{ applications: WhitelistApplication[] }>('/staff/whitelist');
  return response.data.applications;
}

async function fetchStaffTickets(): Promise<Ticket[]> {
  const response = await api.get<{ tickets: Ticket[] }>('/staff/tickets');
  return response.data.tickets;
}

export function StaffPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: pending } = useQuery({ queryKey: ['staff-whitelist'], queryFn: fetchPendingWhitelist });
  const { data: tickets } = useQuery({ queryKey: ['staff-tickets'], queryFn: fetchStaffTickets });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: 'APPROVED' | 'REJECTED'; notes?: string }) => {
      await api.post(`/staff/whitelist/${id}/review`, { status, notes });
    },
    onSuccess: () => {
      toast({ title: 'Whitelist atualizada', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['staff-whitelist'] });
    },
    onError: () => toast({ title: 'Erro ao revisar whitelist', status: 'error' }),
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, message }: { ticketId: string; message: string }) => {
      await api.post(`/staff/tickets/${ticketId}/reply`, { message });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-tickets'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ ticketId, status }: { ticketId: string; status: string }) => {
      await api.post(`/staff/tickets/${ticketId}/status`, { status });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['staff-tickets'] }),
  });

  return (
    <DashboardLayout title="Painel da equipe" links={STAFF_LINKS}>
      <Stack gap={10}>
        <SurfaceCard p={6}>
          <Heading size="lg" mb={2}>
            Whitelist pendentes
          </Heading>
          <Text color="text.muted">Analise respostas e aprove com apenas um clique.</Text>
        </SurfaceCard>
        <Stack gap={4}>
          {pending?.map((app) => (
            <WhitelistCard
              key={app.id}
              application={app}
              onReview={(status, notes) => reviewMutation.mutate({ id: app.id, status, notes })}
              isLoading={reviewMutation.isPending}
            />
          )) ?? <Text color="text.muted">Nenhuma whitelist aguardando revisão.</Text>}
        </Stack>

        <SurfaceCard p={6}>
          <Heading size="lg" mb={2}>
            Tickets para atendimento
          </Heading>
          <Text color="text.muted">Responda e atualize o status dos chamados dos jogadores.</Text>
        </SurfaceCard>
        <Stack gap={4}>
          {tickets?.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onReply={(message) => replyMutation.mutate({ ticketId: ticket.id, message })}
              onChangeStatus={(status) => statusMutation.mutate({ ticketId: ticket.id, status })}
              isLoading={replyMutation.isPending || statusMutation.isPending}
            />
          )) ?? <Text color="text.muted">Nenhum ticket aguardando atendimento.</Text>}
        </Stack>
      </Stack>
    </DashboardLayout>
  );
}

type WhitelistCardProps = {
  application: WhitelistApplication;
  onReview: (status: 'APPROVED' | 'REJECTED', notes?: string) => void;
  isLoading: boolean;
};

function WhitelistCard({ application, onReview, isLoading }: WhitelistCardProps) {
  const [notes, setNotes] = useState('');
  return (
    <SurfaceCard p={6}>
      <Stack gap={3}>
        <Stack direction="row" justify="space-between">
          <Text fontWeight="bold">{application.mode === 'OBJECTIVE' ? 'Objetiva' : 'Subjetiva'}</Text>
          <Badge colorScheme={statusColor(application.status)}>{application.status}</Badge>
        </Stack>
        {application.score !== null && application.score !== undefined && (
          <Text>Pontuação obtida: {application.score}%</Text>
        )}
        <Textarea
          placeholder="Notas para o jogador"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
        />
        <Stack direction={{ base: 'column', sm: 'row' }} gap={3}>
          <Button colorScheme="brand" onClick={() => onReview('APPROVED', notes)} isLoading={isLoading}>
            Aprovar
          </Button>
          <Button variant="outline" colorScheme="red" onClick={() => onReview('REJECTED', notes)} isLoading={isLoading}>
            Reprovar
          </Button>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

type TicketCardProps = {
  ticket: Ticket;
  onReply: (message: string) => void;
  onChangeStatus: (status: string) => void;
  isLoading: boolean;
};

function TicketCard({ ticket, onReply, onChangeStatus, isLoading }: TicketCardProps) {
  const [message, setMessage] = useState('');
  return (
    <SurfaceCard p={6}>
      <Stack gap={3}>
        <Stack direction={{ base: 'column', md: 'row' }} justify="space-between">
          <Text fontWeight="bold">{ticket.subject}</Text>
          <Badge colorScheme={statusColor(ticket.status)}>{ticket.status}</Badge>
        </Stack>
        <Stack gap={2}>
          {ticket.messages.map((msg) => (
            <SurfaceCard key={msg.id} bg="rgba(9, 14, 26, 0.8)" p={4}>
              <Text fontSize="sm" color="text.muted">
                {new Date(msg.createdAt).toLocaleString('pt-BR')}
              </Text>
              <Text>{msg.content}</Text>
            </SurfaceCard>
          ))}
        </Stack>
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Responder ao ticket"
          rows={3}
        />
        <Stack direction={{ base: 'column', sm: 'row' }} gap={3}>
          <Button
            colorScheme="brand"
            onClick={() => {
              if (!message) return;
              onReply(message);
              setMessage('');
            }}
            isLoading={isLoading}
          >
            Responder
          </Button>
          <Button variant="outline" onClick={() => onChangeStatus('RESOLVED')} isLoading={isLoading}>
            Marcar como resolvido
          </Button>
          <Button variant="outline" onClick={() => onChangeStatus('IN_PROGRESS')} isLoading={isLoading}>
            Marcar como em progresso
          </Button>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

function statusColor(status: string) {
  switch (status) {
    case 'APPROVED':
    case 'DELIVERED':
    case 'RESOLVED':
    case 'COMPLETED':
    case 'AUTO_APPROVED':
      return 'green';
    case 'PENDING':
    case 'IN_PROGRESS':
    case 'OPEN':
      return 'yellow';
    case 'REJECTED':
    case 'FAILED':
    case 'CANCELLED':
      return 'red';
    default:
      return 'brand';
  }
}
