import { Badge, Box, Heading, Text } from '@chakra-ui/react';
import { SimpleGrid, Stack } from '../components/ui/layout';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { SurfaceCard } from '../components/SurfaceCard';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { Character, Ticket, WhitelistApplication } from '../utils/types';
import { USER_LINKS } from '../utils/navigation';

async function fetchWhitelist(): Promise<WhitelistApplication[]> {
  const response = await api.get<{ applications: WhitelistApplication[] }>('/whitelist/applications');
  return response.data.applications;
}

async function fetchTickets(): Promise<Ticket[]> {
  const response = await api.get<{ tickets: Ticket[] }>('/tickets');
  return response.data.tickets;
}

async function fetchCharacters(): Promise<Character[]> {
  const response = await api.get<{ characters: Character[] }>('/characters');
  return response.data.characters;
}

const statusColor: Record<string, string> = {
  PENDING: 'yellow',
  APPROVED: 'green',
  AUTO_APPROVED: 'green',
  REJECTED: 'red',
};

export function DashboardPage() {
  const { user, vipPurchases } = useAuth();
  const { data: whitelist } = useQuery({ queryKey: ['me-whitelist'], queryFn: fetchWhitelist });
  const { data: tickets } = useQuery({ queryKey: ['me-tickets'], queryFn: fetchTickets });
  const { data: characters } = useQuery({ queryKey: ['me-characters'], queryFn: fetchCharacters });

  return (
    <DashboardLayout title="Meu painel" links={USER_LINKS}>
      <Stack gap={10}>
        <Box>
          <Heading size="lg" mb={2}>
            Bem-vindo, {user?.displayName}
          </Heading>
          <Text color="text.muted">
            Acompanhe aqui o status da whitelist, VIPs ativos, tickets e personagens conectados à sua conta.
          </Text>
        </Box>

        <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
          <SummaryCard title="Whitelist" value={`${whitelist?.[0]?.status ?? 'Sem envio'}`}>
            Revise o resultado das suas últimas tentativas e envie novas respostas quando estiver disponível.
          </SummaryCard>
          <SummaryCard title="VIPs ativos" value={`${vipPurchases.length}`}>
            Gerencie renovações, pagamentos e receba alertas automáticos direto no Discord.
          </SummaryCard>
        </SimpleGrid>

        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={8}>
          <DashboardInfoCard title="Status da whitelist">
            {whitelist && whitelist.length > 0 ? (
              whitelist.slice(0, 3).map((entry) => (
                <Box key={entry.id} mb={4}>
                  <Badge colorScheme={statusColor[entry.status] ?? 'gray'}>{entry.status}</Badge>
                  <Text fontSize="sm" color="text.muted" mt={1}>
                    Enviado em {new Date(entry.createdAt).toLocaleString('pt-BR')}{' '}
                    {entry.score ? `• Pontuação ${entry.score}%` : ''}
                  </Text>
                  {entry.reviewerNotes && (
                    <Text fontSize="sm" color="whiteAlpha.700">
                      Observações: {entry.reviewerNotes}
                    </Text>
                  )}
                </Box>
              ))
            ) : (
              <Text color="text.muted">Nenhuma inscrição ainda. Clique em Whitelist para enviar a sua.</Text>
            )}
          </DashboardInfoCard>

          <DashboardInfoCard title="Últimas compras VIP">
            {vipPurchases.length > 0 ? (
              vipPurchases.slice(0, 3).map((purchase) => (
                <Box key={purchase.id} mb={4}>
                  <Text fontWeight="semibold">{purchase.vipPlan.name}</Text>
                  <Text fontSize="sm" color="text.muted">
                    {purchase.status} • {new Date(purchase.createdAt).toLocaleDateString('pt-BR')}
                  </Text>
                </Box>
              ))
            ) : (
              <Text color="text.muted">Você ainda não possui VIPs ativos.</Text>
            )}
          </DashboardInfoCard>

          <DashboardInfoCard title="Tickets recentes">
            {tickets && tickets.length > 0 ? (
              tickets.slice(0, 3).map((ticket) => (
                <Box key={ticket.id} mb={4}>
                  <Text fontWeight="semibold">{ticket.subject}</Text>
                  <Text fontSize="sm" color="text.muted">
                    {ticket.status} • {new Date(ticket.updatedAt).toLocaleDateString('pt-BR')}
                  </Text>
                </Box>
              ))
            ) : (
              <Text color="text.muted">Nenhum ticket aberto. Precisa de ajuda? Abra um ticket.</Text>
            )}
          </DashboardInfoCard>

          <DashboardInfoCard title="Personagem ativo">
            {characters && characters.length > 0 ? (
              characters
                .filter((character) => character.isActive)
                .slice(0, 1)
                .map((character) => (
                  <Box key={character.id}>
                    <Text fontWeight="semibold">{character.name}</Text>
                    <Text fontSize="sm" color="text.muted">
                      Criado em {new Date(character.createdAt).toLocaleDateString('pt-BR')}
                    </Text>
                  </Box>
                ))
            ) : (
              <Text color="text.muted">Nenhum personagem ativo no momento.</Text>
            )}
          </DashboardInfoCard>
        </SimpleGrid>
      </Stack>
    </DashboardLayout>
  );
}

function SummaryCard({
  title,
  value,
  children,
}: {
  title: string;
  value: string | number;
  children: ReactNode;
}) {
  return (
    <SurfaceCard p={6} bg="rgba(15, 23, 42, 0.75)">
      <Text fontSize="sm" color="whiteAlpha.600" textTransform="uppercase" letterSpacing="0.2em">
        {title}
      </Text>
      <Text fontSize="3xl" fontWeight="bold" color="brand.400" mt={3}>
        {value}
      </Text>
      <Text color="text.muted" mt={3}>
        {children}
      </Text>
    </SurfaceCard>
  );
}

function DashboardInfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SurfaceCard p={6}>
      <Heading size="md" mb={4}>
        {title}
      </Heading>
      {children}
    </SurfaceCard>
  );
}
