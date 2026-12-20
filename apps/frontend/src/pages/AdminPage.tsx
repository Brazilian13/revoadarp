import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import type { AxiosError } from 'axios';
import { Badge, Box, Heading, Icon, Input, Text, Textarea } from '@chakra-ui/react';
import { TabsContent, TabsContentGroup, TabsList, TabsRoot, TabsTrigger } from '@chakra-ui/react/tabs';
import { Button } from '../components/ui/Button';
import { NumberInput, NumberInputField } from '../components/ui/NumberInput';
import { Select } from '../components/ui/Select';
import { Checkbox } from '../components/ui/Checkbox';
import { IconButton } from '../components/ui/IconButton';
import { Tag } from '../components/ui/Tag';
import { SimpleGrid, Stack } from '../components/ui/layout';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FiArrowDown, FiArrowUp, FiCopy, FiPlusCircle, FiTrash2 } from 'react-icons/fi';

import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type {
  NewsPost,
  SiteResponse,
  VipPlan,
  WhitelistForm,
  UserProfile,
  ObjectiveQuestion,
  SubjectiveQuestion,
  PaymentSettings,
} from '../utils/types';
import { ADMIN_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';
import { FormControl, FormLabel } from '../components/FormControl';

async function fetchDashboard() {
  const response = await api.get('/admin/dashboard');
  return response.data as { citizens: number; pendingWhitelist: number; pendingTickets: number; vipRevenue: number };
}

async function fetchSite(): Promise<SiteResponse> {
  const response = await api.get<{ site: SiteResponse['site'] }>('/admin/site');
  const payments = await api.get('/admin/payments');
  const discord = await api.get('/admin/discord');
  return {
    site: response.data.site,
    payments: payments.data.payments,
    discord: {
      guildId: discord.data.config.guildId,
      inviteUrl: discord.data.config.inviteUrl,
    },
  };
}

async function fetchPayments() {
  const response = await api.get('/admin/payments');
  return response.data.payments as PaymentSettings;
}

async function fetchDiscordConfig() {
  const response = await api.get('/admin/discord');
  return response.data.config as {
    guildId: string | null;
    adminRoleIds: string[];
    vipRoleIds: string[];
    whitelistRoleId: string | null;
    botToken: string | null;
    inviteUrl: string | null;
    publicKey?: string | null;
  };
}

async function fetchVipPlans(): Promise<VipPlan[]> {
  const response = await api.get<{ plans: VipPlan[] }>('/admin/vip/plans');
  return response.data.plans;
}

async function fetchWhitelistForm(): Promise<WhitelistForm> {
  const response = await api.get<{ form: WhitelistForm }>('/admin/whitelist/form');
  return response.data.form;
}

async function fetchNews(): Promise<NewsPost[]> {
  const response = await api.get<{ posts: NewsPost[] }>('/admin/news');
  return response.data.posts;
}

async function fetchUsers(): Promise<UserProfile[]> {
  const response = await api.get<{ users: UserProfile[] }>('/admin/users');
  return response.data.users;
}

const TAB_ITEMS = [
  { value: 'overview', label: 'Visão geral' },
  { value: 'site', label: 'Personalização' },
  { value: 'payments', label: 'Pagamentos' },
  { value: 'discord', label: 'Discord' },
  { value: 'vip', label: 'Planos VIP' },
  { value: 'whitelist', label: 'Whitelist' },
  { value: 'news', label: 'Notícias' },
  { value: 'users', label: 'Usuários' },
] as const;

export function AdminPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: dashboard } = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchDashboard });
  const { data: site } = useQuery({ queryKey: ['admin-site'], queryFn: fetchSite });
  const { data: payments } = useQuery({ queryKey: ['admin-payments'], queryFn: fetchPayments });
  const { data: discord } = useQuery({ queryKey: ['admin-discord'], queryFn: fetchDiscordConfig });
  const { data: vipPlans } = useQuery({ queryKey: ['admin-vip-plans'], queryFn: fetchVipPlans });
  const { data: whitelistForm } = useQuery({ queryKey: ['admin-whitelist-form'], queryFn: fetchWhitelistForm });
  const { data: news } = useQuery({ queryKey: ['admin-news'], queryFn: fetchNews });
  const { data: users } = useQuery({ queryKey: ['admin-users'], queryFn: fetchUsers });

  const [siteForm, setSiteForm] = useState(site?.site);
  const [paymentForm, setPaymentForm] = useState<PaymentSettings | undefined>(payments);
  const [discordForm, setDiscordForm] = useState(discord);
  const [whitelistDraft, setWhitelistDraft] = useState<WhitelistForm | null>(null);

  useEffect(() => {
    if (site) {
      setSiteForm(site.site);
    }
  }, [site]);

  useEffect(() => {
    if (payments) {
      setPaymentForm(payments);
    }
  }, [payments]);

  useEffect(() => {
    if (discord) {
      setDiscordForm(discord);
    }
  }, [discord]);

  useEffect(() => {
    if (whitelistForm) {
      setWhitelistDraft(cloneWhitelistForm(whitelistForm));
    }
  }, [whitelistForm]);

  const updateSite = useMutation({
    mutationFn: async () => {
      if (!siteForm) return;
      await api.put('/admin/site', siteForm);
    },
    onSuccess: () => {
      toast({ title: 'Personalização atualizada', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-site'] });
    },
  });

  const updatePayments = useMutation({
    mutationFn: async () => {
      if (!paymentForm) return;
      await api.put('/admin/payments', paymentForm);
    },
    onSuccess: () => {
      toast({ title: 'Pagamentos atualizados', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
    },
    onError: (error: AxiosError<{ message?: string }>) => {
      toast({
        title: 'Erro ao atualizar pagamentos',
        description: error.response?.data?.message,
        status: 'error',
      });
    },
  });

  const updateDiscord = useMutation({
    mutationFn: async () => {
      if (!discordForm) return;
      await api.put('/admin/discord', {
        ...discordForm,
        adminRoleIds: discordForm.adminRoleIds ?? [],
        vipRoleIds: discordForm.vipRoleIds ?? [],
      });
    },
    onSuccess: () => {
      toast({ title: 'Configuração do Discord salva', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-discord'] });
    },
  });

  const createVipPlan = useMutation({
    mutationFn: async (payload: { name: string; description: string; priceCents: number; durationDays: number }) => {
      await api.post('/admin/vip/plans', {
        ...payload,
        benefits: ['Personalize os benefícios no painel'],
        currency: 'BRL',
        isActive: true,
      });
    },
    onSuccess: () => {
      toast({ title: 'Plano criado', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-vip-plans'] });
    },
  });

  const deleteVipPlan = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/vip/plans/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-vip-plans'] }),
  });

  const updateWhitelist = useMutation({
    mutationFn: async () => {
      if (!whitelistDraft) return;
      await api.put('/admin/whitelist/form', whitelistDraft);
    },
    onSuccess: () => {
      toast({ title: 'Formulário salvo', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-whitelist-form'] });
    },
    onError: () => toast({ title: 'Erro ao salvar formulário', status: 'error' }),
  });

  const createNews = useMutation({
    mutationFn: async (payload: { title: string; content: string; visibility: string }) => {
      await api.post('/admin/news', { ...payload, isPublished: true });
    },
    onSuccess: () => {
      toast({ title: 'Notícia publicada', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['admin-news'] });
    },
  });

  const updateUserRoles = useMutation({
    mutationFn: async ({ id, isAdmin, isStaff }: { id: string; isAdmin: boolean; isStaff: boolean }) => {
      await api.put(`/admin/users/${id}/roles`, { isAdmin, isStaff });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  return (
    <DashboardLayout title="Administração" links={ADMIN_LINKS}>
      <TabsRoot defaultValue="overview" variant="enclosed" colorScheme="green">
        <TabsList overflowX="auto">
          {TAB_ITEMS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContentGroup>
          <TabsContent value="overview">
            <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
              <Metric label="Cidadãos" value={dashboard?.citizens ?? 0} />
              <Metric label="Whitelist pendentes" value={dashboard?.pendingWhitelist ?? 0} />
              <Metric label="Tickets pendentes" value={dashboard?.pendingTickets ?? 0} />
              <Metric label="Receita VIP (R$)" value={dashboard?.vipRevenue ?? 0} />
            </SimpleGrid>
          </TabsContent>

          <TabsContent value="site">
            {siteForm ? (
              <Stack spacing={4}>
                <FormControl>
                  <FormLabel>Nome do site</FormLabel>
                  <Input
                    value={siteForm.siteName}
                    onChange={(event) => setSiteForm({ ...siteForm, siteName: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Título do banner</FormLabel>
                  <Input
                    value={siteForm.heroTitle}
                    onChange={(event) => setSiteForm({ ...siteForm, heroTitle: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Subtítulo</FormLabel>
                  <Textarea
                    value={siteForm.heroSubtitle}
                    onChange={(event) => setSiteForm({ ...siteForm, heroSubtitle: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Texto de anúncio</FormLabel>
                  <Textarea
                    value={siteForm.announcementText ?? ''}
                    onChange={(event) => setSiteForm({ ...siteForm, announcementText: event.target.value })}
                  />
                </FormControl>
                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                  <FormControl>
                    <FormLabel>Cor primária</FormLabel>
                    <Input
                      value={siteForm.primaryColor}
                      onChange={(event) => setSiteForm({ ...siteForm, primaryColor: event.target.value })}
                    />
                  </FormControl>
                  <FormControl>
                    <FormLabel>Cor secundária</FormLabel>
                    <Input
                      value={siteForm.secondaryColor}
                      onChange={(event) => setSiteForm({ ...siteForm, secondaryColor: event.target.value })}
                    />
                  </FormControl>
                  <FormControl>
                    <FormLabel>Cor de destaque</FormLabel>
                    <Input
                      value={siteForm.accentColor}
                      onChange={(event) => setSiteForm({ ...siteForm, accentColor: event.target.value })}
                    />
                  </FormControl>
                </SimpleGrid>
                <Button colorScheme="green" onClick={() => updateSite.mutate()} isLoading={updateSite.isPending}>
                  Salvar personalização
                </Button>
              </Stack>
            ) : (
              <Text>Carregando...</Text>
            )}
          </TabsContent>

          <TabsContent value="payments">
            {paymentForm ? (
              <Stack spacing={4}>
                <FormControl display="flex" alignItems="center">
                  <FormLabel flex="1">PayPal habilitado</FormLabel>
                  <Input
                    placeholder="Client ID"
                    value={paymentForm.paypalClientId ?? ''}
                    onChange={(event) => setPaymentForm({ ...paymentForm, paypalClientId: event.target.value })}
                  />
                  <Input
                    placeholder="Client Secret"
                    value={paymentForm.paypalClientSecret ?? ''}
                    onChange={(event) => setPaymentForm({ ...paymentForm, paypalClientSecret: event.target.value })}
                    ml={3}
                  />
                </FormControl>
                <FormControl display="flex" alignItems="center">
                  <FormLabel flex="1">Mercado Pago habilitado</FormLabel>
                  <Input
                    placeholder="Public Key"
                    value={paymentForm.mercadoPagoPublicKey ?? ''}
                    onChange={(event) => setPaymentForm({ ...paymentForm, mercadoPagoPublicKey: event.target.value })}
                  />
                  <Input
                    placeholder="Access Token"
                    value={paymentForm.mercadoPagoAccessToken ?? ''}
                    onChange={(event) => setPaymentForm({ ...paymentForm, mercadoPagoAccessToken: event.target.value })}
                    ml={3}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Pagamentos manuais habilitados</FormLabel>
                  <Input
                    value={paymentForm.manualPaymentEnabled ? 'Sim' : 'Não'}
                    onChange={(event) =>
                      setPaymentForm({ ...paymentForm, manualPaymentEnabled: event.target.value === 'Sim' })
                    }
                  />
                </FormControl>
                <Button colorScheme="green" onClick={() => updatePayments.mutate()} isLoading={updatePayments.isPending}>
                  Salvar pagamentos
                </Button>
              </Stack>
            ) : (
              <Text>Carregando...</Text>
            )}
          </TabsContent>

          <TabsContent value="discord">
            {discordForm ? (
              <Stack spacing={4}>
                <FormControl>
                  <FormLabel>ID do servidor</FormLabel>
                  <Input
                    value={discordForm.guildId ?? ''}
                    onChange={(event) => setDiscordForm({ ...discordForm, guildId: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Token do bot</FormLabel>
                  <Input
                    value={discordForm.botToken ?? ''}
                    onChange={(event) => setDiscordForm({ ...discordForm, botToken: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Cargos de administrador (IDs separados por vírgula)</FormLabel>
                  <Textarea
                    value={discordForm.adminRoleIds?.join(',') ?? ''}
                    onChange={(event) =>
                      setDiscordForm({ ...discordForm, adminRoleIds: event.target.value.split(',').map((s) => s.trim()) })
                    }
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Cargos VIP (IDs)</FormLabel>
                  <Textarea
                    value={discordForm.vipRoleIds?.join(',') ?? ''}
                    onChange={(event) =>
                      setDiscordForm({ ...discordForm, vipRoleIds: event.target.value.split(',').map((s) => s.trim()) })
                    }
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Cargo de whitelist aprovada</FormLabel>
                  <Input
                    value={discordForm.whitelistRoleId ?? ''}
                    onChange={(event) => setDiscordForm({ ...discordForm, whitelistRoleId: event.target.value })}
                  />
                </FormControl>
                <FormControl>
                  <FormLabel>Link do convite</FormLabel>
                  <Input
                    value={discordForm.inviteUrl ?? ''}
                    onChange={(event) => setDiscordForm({ ...discordForm, inviteUrl: event.target.value })}
                  />
                </FormControl>
                <Button colorScheme="green" onClick={() => updateDiscord.mutate()} isLoading={updateDiscord.isPending}>
                  Salvar configurações
                </Button>
              </Stack>
            ) : (
              <Text>Carregando...</Text>
            )}
          </TabsContent>

          <TabsContent value="vip">
            <Stack spacing={6}>
              <CreateVipPlanForm
                onCreate={(payload) => createVipPlan.mutate(payload)}
                isLoading={createVipPlan.isPending}
              />
              <Stack spacing={4}>
                {vipPlans?.map((plan) => (
                  <Box key={plan.id} bg="white" p={4} rounded="md" shadow="sm">
                    <Stack direction={{ base: 'column', md: 'row' }} justify="space-between">
                      <Box>
                        <Heading size="sm">{plan.name}</Heading>
                        <Text color="gray.600">{plan.description}</Text>
                      </Box>
                      <Button variant="outline" colorScheme="red" onClick={() => deleteVipPlan.mutate(plan.id)}>
                        Remover
                      </Button>
                    </Stack>
                  </Box>
                )) ?? <Text>Nenhum plano cadastrado.</Text>}
              </Stack>
            </Stack>
          </TabsContent>

          <TabsContent value="whitelist">
            <WhitelistEditor
              form={whitelistDraft}
              onChange={setWhitelistDraft}
              onSave={() => updateWhitelist.mutate()}
              isSaving={updateWhitelist.isPending}
            />
          </TabsContent>

          <TabsContent value="news">
            <CreateNewsForm onCreate={(payload) => createNews.mutate(payload)} isLoading={createNews.isPending} />
            <Stack spacing={4} mt={6}>
              {news?.map((post) => (
                <Box key={post.id} bg="white" p={4} rounded="md" shadow="sm">
                  <Heading size="sm">{post.title}</Heading>
                  <Text color="gray.600">{post.content.substring(0, 160)}...</Text>
                  <Badge mt={2}>{post.visibility}</Badge>
                </Box>
              )) ?? <Text>Nenhuma notícia cadastrada.</Text>}
            </Stack>
          </TabsContent>

          <TabsContent value="users">
            <Stack spacing={4}>
              {users?.map((user) => (
                <Box key={user.id} bg="white" p={4} rounded="md" shadow="sm">
                  <Heading size="sm">{user.displayName}</Heading>
                  <Text color="gray.600">Usuário: {user.username}</Text>
                  <Stack direction="row" spacing={3} mt={3}>
                    <Button
                      size="sm"
                      colorScheme={user.isAdmin ? 'green' : 'gray'}
                      onClick={() => updateUserRoles.mutate({ id: user.id, isAdmin: !user.isAdmin, isStaff: user.isStaff })}
                    >
                      {user.isAdmin ? 'Remover admin' : 'Tornar admin'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      colorScheme={user.isStaff ? 'green' : 'gray'}
                      onClick={() => updateUserRoles.mutate({ id: user.id, isAdmin: user.isAdmin, isStaff: !user.isStaff })}
                    >
                      {user.isStaff ? 'Remover equipe' : 'Adicionar à equipe'}
                    </Button>
                  </Stack>
                </Box>
              )) ?? <Text>Nenhum usuário encontrado.</Text>}
            </Stack>
          </TabsContent>
        </TabsContentGroup>
      </TabsRoot>
    </DashboardLayout>
  );
}

function Metric({ label, value, prefix }: { label: string; value: number; prefix?: string }) {
  return (
    <SurfaceCard p={5} bg="rgba(15, 23, 42, 0.8)">
      <Text color="text.muted" fontSize="sm" textTransform="uppercase" letterSpacing="0.2em">
        {label}
      </Text>
      <Heading size="lg" mt={2}>
        {prefix ? `${prefix} ${value}` : value}
      </Heading>
    </SurfaceCard>
  );
}

type VipFormProps = {
  onCreate: (payload: { name: string; description: string; priceCents: number; durationDays: number }) => void;
  isLoading: boolean;
};

function CreateVipPlanForm({ onCreate, isLoading }: VipFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(29.9);
  const [duration, setDuration] = useState(30);

  return (
    <SurfaceCard p={6}>
      <Heading size="sm" mb={4}>
        Criar novo plano VIP
      </Heading>
      <Stack gap={3}>
        <FormControl>
          <FormLabel>Nome</FormLabel>
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </FormControl>
        <FormControl>
          <FormLabel>Descrição</FormLabel>
          <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </FormControl>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <FormControl>
            <FormLabel>Preço (R$)</FormLabel>
            <NumberInput value={price} onChange={(_, value) => setPrice(Number.isNaN(value) ? 0 : value)} min={0} step={1}>
              <NumberInputField />
            </NumberInput>
          </FormControl>
          <FormControl>
            <FormLabel>Duração (dias)</FormLabel>
            <NumberInput value={duration} onChange={(_, value) => setDuration(Number.isNaN(value) ? 0 : value)} min={0}>
              <NumberInputField />
            </NumberInput>
          </FormControl>
        </SimpleGrid>
        <Button
          colorScheme="brand"
          onClick={() =>
            onCreate({
              name,
              description,
              priceCents: Math.round(price * 100),
              durationDays: duration,
            })
          }
          isLoading={isLoading}
        >
          Criar plano
        </Button>
      </Stack>
    </SurfaceCard>
  );
}

function CreateNewsForm({
  onCreate,
  isLoading,
}: {
  onCreate: (payload: { title: string; content: string; visibility: string }) => void;
  isLoading: boolean;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'MEMBERS' | 'ADMINS'>('PUBLIC');

  return (
    <SurfaceCard p={6}>
      <Heading size="sm" mb={4}>
        Publicar notícia
      </Heading>
      <Stack gap={3}>
        <FormControl>
          <FormLabel>Título</FormLabel>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} />
        </FormControl>
        <FormControl>
          <FormLabel>Conteúdo</FormLabel>
          <Textarea value={content} onChange={(event) => setContent(event.target.value)} rows={4} />
        </FormControl>
        <FormControl>
          <FormLabel>Visibilidade</FormLabel>
          <Select value={visibility} onChange={(event) => setVisibility(event.target.value as typeof visibility)}>
            <option value="PUBLIC">Público</option>
            <option value="MEMBERS">Cidadãos</option>
            <option value="ADMINS">Equipe</option>
          </Select>
        </FormControl>
        <Button colorScheme="brand" onClick={() => onCreate({ title, content, visibility })} isLoading={isLoading}>
          Publicar
        </Button>
      </Stack>
    </SurfaceCard>
  );
}

type WhitelistEditorProps = {
  form: WhitelistForm | null;
  onChange: Dispatch<SetStateAction<WhitelistForm | null>>;
  onSave: () => void;
  isSaving: boolean;
};

function WhitelistEditor({ form, onChange, onSave, isSaving }: WhitelistEditorProps) {
  const accentBorder = '1px solid rgba(250, 204, 21, 0.25)';
  const toast = useToast();

  const totalWeight = useMemo(
    () => form?.objectiveQuestions.reduce((sum, question) => sum + (question.weight ?? 10), 0) ?? 0,
    [form],
  );

  const requiredWeight = useMemo(() => {
    if (!form) return 0;
    return Math.ceil((totalWeight * form.autoApprovalScore) / 100);
  }, [form, totalWeight]);

  const handleSave = () => {
    if (!form) return;
    const invalidQuestions = form.objectiveQuestions.filter(
      (question) => question.correctOptionIds.length === 0 || question.options.length < 2 || !question.question.trim(),
    );
    if (invalidQuestions.length > 0) {
      toast({
        title: 'Revise as perguntas antes de salvar',
        description: 'Cada pergunta objetiva precisa ter ao menos duas opções e uma resposta correta selecionada.',
        status: 'warning',
      });
      return;
    }
    onSave();
  };

  const updateObjectiveQuestion = (id: string, updates: Partial<ObjectiveQuestion>) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.map((question) =>
          question.id === id
            ? {
                ...question,
                ...updates,
              }
            : question,
        ),
      };
    });
  };

  const updateSubjectiveQuestion = (id: string, updates: Partial<SubjectiveQuestion>) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subjectiveQuestions: prev.subjectiveQuestions.map((question) =>
          question.id === id
            ? {
                ...question,
                ...updates,
              }
            : question,
        ),
      };
    });
  };

  const moveObjectiveQuestion = (id: string, direction: 'up' | 'down') => {
    onChange((prev) => {
      if (!prev) return prev;
      const index = prev.objectiveQuestions.findIndex((question) => question.id === id);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.objectiveQuestions.length) return prev;
      const reordered = [...prev.objectiveQuestions];
      const [item] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, item);
      return { ...prev, objectiveQuestions: reordered };
    });
  };

  const moveSubjectiveQuestion = (id: string, direction: 'up' | 'down') => {
    onChange((prev) => {
      if (!prev) return prev;
      const index = prev.subjectiveQuestions.findIndex((question) => question.id === id);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= prev.subjectiveQuestions.length) return prev;
      const reordered = [...prev.subjectiveQuestions];
      const [item] = reordered.splice(index, 1);
      reordered.splice(targetIndex, 0, item);
      return { ...prev, subjectiveQuestions: reordered };
    });
  };

  const duplicateObjectiveQuestion = (id: string) => {
    const question = form?.objectiveQuestions.find((item) => item.id === id);
    if (!question) return;
    const clonedOptions = question.options.map((option) => ({ id: generateId('option'), label: option.label }));
    const optionIdMap = new Map(question.options.map((option, index) => [option.id, clonedOptions[index]?.id]));
    const clonedCorrect = question.correctOptionIds
      .map((optionId) => optionIdMap.get(optionId))
      .filter((value): value is string => Boolean(value));
    const fallbackCorrect =
      clonedCorrect.length > 0
        ? clonedCorrect
        : clonedOptions.length > 0
        ? [clonedOptions[0].id]
        : [];
    onChange((prev) => {
      if (!prev) return prev;
      const index = prev.objectiveQuestions.findIndex((item) => item.id === id);
      if (index === -1) return prev;
      const duplicated = {
        ...question,
        id: generateId('objective'),
        question: `${question.question} (cópia)`,
        options: clonedOptions,
        correctOptionIds: fallbackCorrect,
      };
      const nextQuestions = [...prev.objectiveQuestions];
      nextQuestions.splice(index + 1, 0, duplicated);
      return { ...prev, objectiveQuestions: nextQuestions };
    });
    toast({ title: 'Pergunta duplicada', status: 'success' });
  };

  const duplicateSubjectiveQuestion = (id: string) => {
    const question = form?.subjectiveQuestions.find((item) => item.id === id);
    if (!question) return;
    onChange((prev) => {
      if (!prev) return prev;
      const index = prev.subjectiveQuestions.findIndex((item) => item.id === id);
      if (index === -1) return prev;
      const duplicated = {
        ...question,
        id: generateId('subjective'),
        question: `${question.question} (cópia)`,
      };
      const nextQuestions = [...prev.subjectiveQuestions];
      nextQuestions.splice(index + 1, 0, duplicated);
      return { ...prev, subjectiveQuestions: nextQuestions };
    });
    toast({ title: 'Pergunta duplicada', status: 'success' });
  };

  const addObjectiveQuestion = () => {
    const optionAId = generateId('option');
    const optionBId = generateId('option');
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: [
          ...prev.objectiveQuestions,
          {
            id: generateId('objective'),
            question: 'Nova pergunta objetiva',
            options: [
              { id: optionAId, label: 'Opção A' },
              { id: optionBId, label: 'Opção B' },
            ],
            correctOptionIds: [optionAId],
            weight: 10,
          },
        ],
      };
    });
    toast({ title: 'Pergunta adicionada', status: 'success' });
  };

  const removeObjectiveQuestion = (id: string) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.filter((question) => question.id !== id),
      };
    });
  };

  const addOption = (questionId: string) => {
    const newOptionId = generateId('option');
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.map((question) =>
          question.id === questionId
            ? {
                ...question,
                options: [
                  ...question.options,
                  { id: newOptionId, label: `Nova opção ${question.options.length + 1}` },
                ],
                correctOptionIds:
                  question.correctOptionIds.length === 0 ? [newOptionId] : question.correctOptionIds,
              }
            : question,
        ),
      };
    });
  };

  const updateOptionLabel = (questionId: string, optionId: string, label: string) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.map((question) =>
          question.id === questionId
            ? {
                ...question,
                options: question.options.map((option) =>
                  option.id === optionId
                    ? {
                        ...option,
                        label,
                      }
                    : option,
                ),
              }
            : question,
        ),
      };
    });
  };

  const removeOption = (questionId: string, optionId: string) => {
    const question = form?.objectiveQuestions.find((item) => item.id === questionId);
    if (!question) return;
    if (question.options.length <= 2) {
      toast({ title: 'Mantenha pelo menos duas opções', status: 'info' });
      return;
    }
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.map((item) => {
          if (item.id !== questionId) return item;
          const options = item.options.filter((option) => option.id !== optionId);
          const correctOptionIds = item.correctOptionIds.filter((id) => id !== optionId);
          const ensuredCorrect =
            correctOptionIds.length === 0 && options.length > 0 ? [options[0].id] : correctOptionIds;
          return {
            ...item,
            options,
            correctOptionIds: ensuredCorrect,
          };
        }),
      };
    });
  };

  const toggleCorrectOption = (questionId: string, optionId: string) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        objectiveQuestions: prev.objectiveQuestions.map((question) => {
          if (question.id !== questionId) return question;
          const exists = question.correctOptionIds.includes(optionId);
          const updated = exists
            ? question.correctOptionIds.filter((id) => id !== optionId)
            : [...question.correctOptionIds, optionId];
          return {
            ...question,
            correctOptionIds: updated,
          };
        }),
      };
    });
  };

  const addSubjectiveQuestion = () => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subjectiveQuestions: [
          ...prev.subjectiveQuestions,
          {
            id: generateId('subjective'),
            question: 'Nova pergunta subjetiva',
            placeholder: 'Descreva sua resposta...',
          },
        ],
      };
    });
    toast({ title: 'Pergunta adicionada', status: 'success' });
  };

  const removeSubjectiveQuestion = (id: string) => {
    onChange((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        subjectiveQuestions: prev.subjectiveQuestions.filter((question) => question.id !== id),
      };
    });
  };

  if (!form) {
    return <Text color="text.muted">Carregando formulário...</Text>;
  }

  return (
    <Stack gap={6}>
      <SurfaceCard p={6} border={accentBorder}>
        <Stack gap={4}>
          <Heading size="sm">Configurações gerais</Heading>
          <Box bg="rgba(14, 165, 233, 0.08)" border="1px solid rgba(56, 189, 248, 0.22)" borderRadius="lg" p={4}>
            <Text color="whiteAlpha.800" fontSize="sm">
              Ajuste a pontuação mínima e use os botões de ação para reordenar, duplicar ou remover perguntas da whitelist.
            </Text>
          </Box>
          <FormControl>
            <FormLabel>Pontuação para auto-aprovação (%)</FormLabel>
            <NumberInput
              value={form.autoApprovalScore}
              min={0}
              max={100}
              onChange={(_, value) =>
                onChange((prev) => (prev ? { ...prev, autoApprovalScore: Number.isNaN(value) ? 0 : value } : prev))
              }
            >
              <NumberInputField />
            </NumberInput>
          </FormControl>
          <Stack direction={{ base: 'column', md: 'row' }} gap={3} flexWrap="wrap">
            <Tag colorScheme="brand" variant="subtle">
              Peso total: {totalWeight}
            </Tag>
            <Tag colorScheme="brand" variant="subtle">
              Mínimo para aprovação: {form.autoApprovalScore}% ({requiredWeight} pontos)
            </Tag>
            <Tag colorScheme="brand" variant="subtle">
              {form.objectiveQuestions.length} perguntas objetivas
            </Tag>
          </Stack>
          <Text color="text.muted">
            Organize as perguntas abaixo. Recomende ao menos duas opções por questão e marque todas as respostas consideradas corretas.
          </Text>
        </Stack>
      </SurfaceCard>

      <SurfaceCard p={6} border={accentBorder}>
        <Stack gap={4}>
          <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" align="center">
            <Heading size="sm">Perguntas objetivas</Heading>
            <Button size="sm" colorScheme="brand" onClick={addObjectiveQuestion}>
              <Icon as={FiPlusCircle} boxSize={4} mr={2} /> Adicionar pergunta objetiva
            </Button>
          </Stack>
          <Box h="1px" bg="rgba(148, 163, 184, 0.18)" />
          <Stack gap={5}>
            {form.objectiveQuestions.map((question, index) => {
              const hasError =
                question.correctOptionIds.length === 0 || question.options.length < 2 || !question.question.trim();
              return (
                <SurfaceCard key={question.id} p={5} bg="rgba(9, 14, 26, 0.8)" border={accentBorder}>
                  <Stack gap={4}>
                    <Stack
                      direction={{ base: 'column', md: 'row' }}
                      justify="space-between"
                      align={{ base: 'flex-start', md: 'center' }}
                      gap={3}
                    >
                      <Stack spacing={1}>
                        <Tag width="fit-content" colorScheme="brand" variant="solid">
                          Objetiva {index + 1}
                        </Tag>
                        {hasError && (
                          <Text fontSize="xs" color="red.300">
                            Garanta ao menos duas opções e selecione uma resposta correta.
                          </Text>
                        )}
                      </Stack>
                      <Stack direction="row" gap={2} flexWrap="wrap">
                        <IconButton
                          aria-label="Mover pergunta para cima"
                          size="sm"
                          variant="ghost"
                          colorScheme="brand"
                          icon={<FiArrowUp />}
                          disabled={index === 0}
                          onClick={() => moveObjectiveQuestion(question.id, 'up')}
                        />
                        <IconButton
                          aria-label="Mover pergunta para baixo"
                          size="sm"
                          variant="ghost"
                          colorScheme="brand"
                          icon={<FiArrowDown />}
                          disabled={index === form.objectiveQuestions.length - 1}
                          onClick={() => moveObjectiveQuestion(question.id, 'down')}
                        />
                        <IconButton
                          aria-label="Duplicar pergunta"
                          size="sm"
                          variant="ghost"
                          colorScheme="brand"
                          icon={<FiCopy />}
                          onClick={() => duplicateObjectiveQuestion(question.id)}
                        />
                      </Stack>
                    </Stack>

                    <FormControl>
                      <FormLabel>Pergunta</FormLabel>
                      <Input
                        value={question.question}
                        onChange={(event) => updateObjectiveQuestion(question.id, { question: event.target.value })}
                      />
                    </FormControl>

                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                      <FormControl>
                        <FormLabel>Peso da pergunta</FormLabel>
                        <NumberInput
                          value={question.weight ?? 10}
                          min={1}
                          max={100}
                          onChange={(_, value) =>
                            updateObjectiveQuestion(question.id, { weight: Number.isNaN(value) ? 1 : value })
                          }
                        >
                          <NumberInputField />
                        </NumberInput>
                      </FormControl>
                      <FormControl>
                        <FormLabel>Respostas corretas</FormLabel>
                        <Text color="text.muted" fontSize="sm">
                          Marque todas as opções corretas. O candidato precisa acertar 100% das selecionadas.
                        </Text>
                      </FormControl>
                    </SimpleGrid>

                    <Stack gap={3}>
                      {question.options.map((option) => (
                        <SurfaceCard key={option.id} p={4} bg="rgba(5, 10, 20, 0.85)" border={accentBorder}>
                          <Stack direction={{ base: 'column', md: 'row' }} gap={3} align={{ base: 'stretch', md: 'center' }}>
                            <Checkbox
                              checked={question.correctOptionIds.includes(option.id)}
                              onCheckedChange={() => toggleCorrectOption(question.id, option.id)}
                            >
                              Correta
                            </Checkbox>
                            <Input
                              value={option.label}
                              onChange={(event) => updateOptionLabel(question.id, option.id, event.target.value)}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              colorScheme="red"
                              onClick={() => removeOption(question.id, option.id)}
                            >
                              <Icon as={FiTrash2} boxSize={4} mr={2} /> Remover
                            </Button>
                          </Stack>
                        </SurfaceCard>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        colorScheme="brand"
                        onClick={() => addOption(question.id)}
                      >
                        <Icon as={FiPlusCircle} boxSize={4} mr={2} /> Adicionar opção
                      </Button>
                    </Stack>

                    <Button
                      size="sm"
                      variant="ghost"
                      colorScheme="red"
                      alignSelf="flex-start"
                      onClick={() => removeObjectiveQuestion(question.id)}
                    >
                      <Icon as={FiTrash2} boxSize={4} mr={2} /> Remover pergunta
                    </Button>
                  </Stack>
                </SurfaceCard>
              );
            })}
          </Stack>
        </Stack>
      </SurfaceCard>

      <SurfaceCard p={6} border={accentBorder}>
        <Stack gap={4}>
          <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" align="center">
            <Heading size="sm">Perguntas subjetivas</Heading>
            <Button size="sm" colorScheme="brand" onClick={addSubjectiveQuestion}>
              <Icon as={FiPlusCircle} boxSize={4} mr={2} /> Adicionar pergunta subjetiva
            </Button>
          </Stack>
          <Box h="1px" bg="rgba(148, 163, 184, 0.18)" />
          <Stack gap={5}>
            {form.subjectiveQuestions.map((question, index) => (
              <SurfaceCard key={question.id} p={5} bg="rgba(9, 14, 26, 0.8)" border={accentBorder}>
                <Stack gap={4}>
                  <Stack
                    direction={{ base: 'column', md: 'row' }}
                    justify="space-between"
                    align={{ base: 'flex-start', md: 'center' }}
                    gap={3}
                  >
                    <Tag width="fit-content" colorScheme="brand" variant="solid">
                      Subjetiva {index + 1}
                    </Tag>
                    <Stack direction="row" gap={2} flexWrap="wrap">
                      <IconButton
                        aria-label="Mover pergunta para cima"
                        size="sm"
                        variant="ghost"
                        colorScheme="brand"
                        icon={<FiArrowUp />}
                        disabled={index === 0}
                        onClick={() => moveSubjectiveQuestion(question.id, 'up')}
                      />
                      <IconButton
                        aria-label="Mover pergunta para baixo"
                        size="sm"
                        variant="ghost"
                        colorScheme="brand"
                        icon={<FiArrowDown />}
                        disabled={index === form.subjectiveQuestions.length - 1}
                        onClick={() => moveSubjectiveQuestion(question.id, 'down')}
                      />
                      <IconButton
                        aria-label="Duplicar pergunta subjetiva"
                        size="sm"
                        variant="ghost"
                        colorScheme="brand"
                        icon={<FiCopy />}
                        onClick={() => duplicateSubjectiveQuestion(question.id)}
                      />
                    </Stack>
                  </Stack>
                  <FormControl>
                    <FormLabel>Pergunta</FormLabel>
                    <Input
                      value={question.question}
                      onChange={(event) => updateSubjectiveQuestion(question.id, { question: event.target.value })}
                    />
                  </FormControl>
                  <FormControl>
                    <FormLabel>Orientação / Placeholder</FormLabel>
                    <Textarea
                      value={question.placeholder ?? ''}
                      onChange={(event) => updateSubjectiveQuestion(question.id, { placeholder: event.target.value })}
                    />
                  </FormControl>
                  <Button
                    size="sm"
                    variant="ghost"
                    colorScheme="red"
                    alignSelf="flex-start"
                    onClick={() => removeSubjectiveQuestion(question.id)}
                  >
                    <Icon as={FiTrash2} boxSize={4} mr={2} /> Remover pergunta
                  </Button>
                </Stack>
              </SurfaceCard>
            ))}
          </Stack>
        </Stack>
      </SurfaceCard>

      <Button colorScheme="brand" onClick={handleSave} isLoading={isSaving} alignSelf="flex-start">
        Salvar formulário
      </Button>
    </Stack>
  );
}


function generateId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneWhitelistForm(form: WhitelistForm): WhitelistForm {
  return {
    autoApprovalScore: form.autoApprovalScore,
    objectiveQuestions: form.objectiveQuestions.map((question) => ({
      ...question,
      options: question.options.map((option) => ({ ...option })),
      correctOptionIds: [...question.correctOptionIds],
    })),
    subjectiveQuestions: form.subjectiveQuestions.map((question) => ({ ...question })),
  };
}
