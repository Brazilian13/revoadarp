import { useState } from 'react';
import { Heading, Input, Text, Textarea } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Stack } from '../components/ui/layout';
import { FormControl, FormLabel } from '../components/FormControl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../contexts/AuthContext';
import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { Ticket } from '../utils/types';
import { USER_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';
async function fetchTickets(): Promise<Ticket[]> {
  const response = await api.get<{ tickets: Ticket[] }>('/tickets');
  return response.data.tickets;
}

export function TicketsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: tickets } = useQuery({ queryKey: ['tickets'], queryFn: fetchTickets });

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('Suporte');
  const [message, setMessage] = useState('');

  const createTicket = useMutation({
    mutationFn: async () => {
      await api.post('/tickets', { subject, category, message });
    },
    onSuccess: () => {
      toast({ title: 'Ticket criado com sucesso!', status: 'success' });
      setSubject('');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: () => {
      toast({ title: 'Erro ao criar ticket', status: 'error' });
    },
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, content }: { ticketId: string; content: string }) => {
      await api.post(`/tickets/${ticketId}/messages`, { message: content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });

  return (
    <DashboardLayout title="Tickets" links={USER_LINKS}>
      <Stack gap={10}>
        <SurfaceCard p={6}>
          <Heading size="lg" mb={2}>
            Abrir novo ticket
          </Heading>
          <Text color="text.muted">Precisa de ajuda? Fale com a equipe através de tickets organizados.</Text>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Stack gap={4}>
            <FormControl isRequired>
              <FormLabel>Assunto</FormLabel>
              <Input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Ex: Problema com whitelist" />
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Categoria</FormLabel>
              <Input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Categoria" />
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Mensagem</FormLabel>
              <Textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                placeholder="Descreva seu problema ou dúvida"
              />
            </FormControl>
            <Button colorScheme="brand" onClick={() => createTicket.mutate()} isLoading={createTicket.isPending} size="lg">
              Enviar ticket
            </Button>
          </Stack>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Heading size="sm" mb={4}>
            Seus tickets
          </Heading>
          <Stack gap={4}>
            {tickets?.map((ticket) => (
              <SurfaceCard key={ticket.id} p={5} bg="rgba(15, 23, 42, 0.85)">
                <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" mb={3}>
                  <Text fontWeight="bold">{ticket.subject}</Text>
                  <Text color="text.muted">{ticket.status}</Text>
                </Stack>
                <Stack gap={3}>
                  {ticket.messages.map((msg) => (
                    <SurfaceCard key={msg.id} bg="rgba(9, 14, 26, 0.8)" p={4}>
                      <Text fontSize="sm" color="text.muted">
                        {msg.authorId === user?.id ? 'Você' : 'Equipe'} em {new Date(msg.createdAt).toLocaleString('pt-BR')}
                      </Text>
                      <Text>{msg.content}</Text>
                    </SurfaceCard>
                  ))}
                </Stack>
                <ReplyBox
                  onSend={(content) => replyMutation.mutate({ ticketId: ticket.id, content })}
                  isLoading={replyMutation.isPending}
                />
              </SurfaceCard>
            )) ?? <Text color="text.muted">Nenhum ticket aberto.</Text>}
          </Stack>
        </SurfaceCard>
      </Stack>
    </DashboardLayout>
  );
}

function ReplyBox({ onSend, isLoading }: { onSend: (message: string) => void; isLoading: boolean }) {
  const [content, setContent] = useState('');

  return (
    <Stack mt={4} gap={3}>
      <Textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Enviar mensagem"
        rows={3}
      />
      <Button
        colorScheme="brand"
        onClick={() => {
          if (!content) return;
          onSend(content);
          setContent('');
        }}
        isLoading={isLoading}
        alignSelf="flex-start"
      >
        Responder
      </Button>
    </Stack>
  );
}
