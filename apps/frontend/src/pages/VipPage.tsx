import { useState } from 'react';
import type { AxiosError } from 'axios';
import { Badge, Heading, Text } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Stack } from '../components/ui/layout';
import { Select } from '../components/ui/Select';
import { FormControl, FormLabel } from '../components/FormControl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { PaymentInstructions, VipPlan, VipPurchase } from '../utils/types';
import { USER_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';

async function fetchVipPlans(): Promise<VipPlan[]> {
  const response = await api.get<{ plans: VipPlan[] }>('/vip/plans');
  return response.data.plans;
}

async function fetchPurchases(): Promise<VipPurchase[]> {
  const response = await api.get<{ purchases: VipPurchase[] }>('/vip/purchases');
  return response.data.purchases;
}

export function VipPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: plans } = useQuery({ queryKey: ['vip-plans'], queryFn: fetchVipPlans });
  const { data: purchases } = useQuery({ queryKey: ['vip-purchases'], queryFn: fetchPurchases });

  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [provider, setProvider] = useState<'MANUAL' | 'PAYPAL' | 'MERCADOPAGO'>('MANUAL');

  const mutation = useMutation({
    mutationFn: async () => {
      if (!selectedPlan) {
        throw new Error('Selecione um plano');
      }
      const response = await api.post<{ purchase: VipPurchase; paymentInstructions: PaymentInstructions }>(
        '/vip/purchase',
        {
          vipPlanId: selectedPlan,
          paymentProvider: provider,
        },
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast({ title: 'Pedido criado com sucesso!', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['vip-purchases'] });
      if (data.paymentInstructions) {
        toast({
          title: data.paymentInstructions.type,
          description: data.paymentInstructions.message,
          status: 'info',
          duration: 7000,
        });
      }
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast({
        title: 'Não foi possível iniciar a compra',
        description: error.response?.data?.message ?? 'Tente novamente mais tarde',
        status: 'error',
      });
    },
  });

  return (
    <DashboardLayout title="Planos VIP" links={USER_LINKS}>
      <Stack gap={10}>
        <SurfaceCard p={6}>
          <Heading size="lg" mb={2}>
            Seus benefícios exclusivos
          </Heading>
          <Text color="text.muted">
            Escolha um plano VIP e acompanhe a entrega automática na cidade e no Discord. Configure pagamentos manuais, PayPal ou Mercado Pago conforme sua estratégia.
          </Text>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Stack gap={4}>
            <FormControl isRequired>
              <FormLabel>Plano desejado</FormLabel>
              <Select
                placeholder="Selecione um plano"
                value={selectedPlan}
                onChange={(event) => setSelectedPlan(event.target.value)}
              >
                {plans?.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} — R$ {(plan.priceCents / 100).toFixed(2)}
                  </option>
                ))}
              </Select>
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Forma de pagamento</FormLabel>
              <Select value={provider} onChange={(event) => setProvider(event.target.value as typeof provider)}>
                <option value="MANUAL">Pagamento manual / PIX</option>
                <option value="PAYPAL">PayPal</option>
                <option value="MERCADOPAGO">Mercado Pago</option>
              </Select>
            </FormControl>
            <Button colorScheme="brand" onClick={() => mutation.mutate()} isLoading={mutation.isPending} size="lg">
              Criar pedido de VIP
            </Button>
          </Stack>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Heading size="sm" mb={4}>
            Histórico de pedidos
          </Heading>
          <Stack gap={4}>
            {purchases?.map((purchase) => (
              <SurfaceCard key={purchase.id} p={5} bg="rgba(15, 23, 42, 0.85)">
                <Stack direction={{ base: 'column', md: 'row' }} justify="space-between">
                  <Text fontWeight="semibold">{purchase.vipPlan.name}</Text>
                  <Badge colorScheme={statusColor(purchase.status)}>{purchase.status}</Badge>
                </Stack>
                <Text fontSize="sm" color="text.muted" mt={2}>
                  Criado em {new Date(purchase.createdAt).toLocaleString('pt-BR')} • {purchase.deliveryStatus}
                </Text>
                {purchase.notes && (
                  <Text fontSize="sm" color="text.muted">
                    Observações: {purchase.notes}
                  </Text>
                )}
              </SurfaceCard>
            )) ?? <Text color="text.muted">Nenhum pedido encontrado.</Text>}
          </Stack>
        </SurfaceCard>
      </Stack>
    </DashboardLayout>
  );
}

function statusColor(status: string) {
  switch (status) {
    case 'PAID':
    case 'DELIVERED':
    case 'COMPLETED':
      return 'green';
    case 'PENDING':
      return 'yellow';
    case 'CANCELLED':
    case 'FAILED':
      return 'red';
    default:
      return 'brand';
  }
}
