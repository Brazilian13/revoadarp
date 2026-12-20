import { useMemo, useState } from 'react';
import { Badge, Box, Heading, Text, Textarea } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Checkbox, CheckboxGroup } from '../components/ui/Checkbox';
import { Radio, RadioGroup } from '../components/ui/Radio';
import { Stack } from '../components/ui/layout';
import { FormControl, FormLabel } from '../components/FormControl';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { SubjectiveQuestion, WhitelistApplication, WhitelistForm } from '../utils/types';
import { USER_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';

async function fetchWhitelistForm(): Promise<WhitelistForm> {
  const response = await api.get<{ form: WhitelistForm }>('/public/whitelist/form');
  return response.data.form;
}

async function fetchMyApplications(): Promise<WhitelistApplication[]> {
  const response = await api.get<{ applications: WhitelistApplication[] }>('/whitelist/applications');
  return response.data.applications;
}

export function WhitelistPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: form } = useQuery({ queryKey: ['whitelist-form'], queryFn: fetchWhitelistForm });
  const { data: applications } = useQuery({ queryKey: ['whitelist-applications'], queryFn: fetchMyApplications });

  const [mode, setMode] = useState<'OBJECTIVE' | 'SUBJECTIVE'>('OBJECTIVE');
  const [objectiveAnswers, setObjectiveAnswers] = useState<Record<string, string[]>>({});
  const [subjectiveAnswers, setSubjectiveAnswers] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: async () => {
      const answers = mode === 'OBJECTIVE' ? objectiveAnswers : subjectiveAnswers;
      await api.post('/whitelist/apply', { mode, answers });
    },
    onSuccess: () => {
      toast({ title: 'Inscrição enviada com sucesso!', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['whitelist-applications'] });
      setObjectiveAnswers({});
      setSubjectiveAnswers({});
    },
    onError: () => {
      toast({ title: 'Falha ao enviar whitelist', status: 'error' });
    },
  });

  const handleObjectiveChange = (questionId: string, values: string[]) => {
    setObjectiveAnswers((prev) => ({ ...prev, [questionId]: values }));
  };

  const handleSubjectiveChange = (questionId: string, value: string) => {
    setSubjectiveAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const pendingApplication = useMemo(() => applications?.find((app) => app.status === 'PENDING'), [applications]);

  return (
    <DashboardLayout title="Whitelist" links={USER_LINKS}>
      <Stack gap={10}>
        <SurfaceCard p={6}>
          <Heading size="md" mb={2}>
            Complete sua whitelist
          </Heading>
          <Text color="text.muted">
            Escolha o modo de avaliação: objetiva (pontuação automática) ou subjetiva (analisada pela equipe). Revise as perguntas com atenção para garantir aprovação.
          </Text>
        </SurfaceCard>

        {pendingApplication && (
          <SurfaceCard
            p={5}
            borderColor="rgba(250, 204, 21, 0.35)"
            bg="rgba(250, 204, 21, 0.08)"
            color="white"
            display="flex"
            flexDirection="column"
            gap={2}
          >
            <Text fontWeight="bold">Você possui uma whitelist em análise.</Text>
            <Text>Status atual: {pendingApplication.status}</Text>
          </SurfaceCard>
        )}

        <Stack spacing={4}>
          <FormControl>
            <FormLabel>Modo da whitelist</FormLabel>
            <RadioGroup value={mode} onChange={(value) => setMode(value as typeof mode)}>
              <Stack direction={{ base: 'column', sm: 'row' }} spacing={6}>
                <Radio value="OBJECTIVE">Objetiva (automática)</Radio>
                <Radio value="SUBJECTIVE">Subjetiva (analisada manualmente)</Radio>
              </Stack>
            </RadioGroup>
          </FormControl>
        </Stack>
        {mode === 'OBJECTIVE' ? (
          <Stack spacing={6}>
            {form?.objectiveQuestions.map((question) => (
              <Box key={question.id} bg="white" p={6} rounded="md" shadow="sm">
                <Text fontWeight="semibold" mb={3}>
                  {question.question}
                </Text>
                <CheckboxGroup
                  value={objectiveAnswers[question.id] ?? []}
                  onChange={(values: string[] | unknown) => {
                    if (Array.isArray(values)) {
                      handleObjectiveChange(question.id, values);
                    }
                  }}
                >
                  <Stack spacing={2}>
                    {question.options.map((option) => (
                      <Checkbox key={option.id} value={option.id}>
                        {option.label}
                      </Checkbox>
                    ))}
                  </Stack>
                </CheckboxGroup>
              </Box>
            ))}
          </Stack>
        ) : (
          <Stack spacing={6}>
            {form?.subjectiveQuestions.map((question: SubjectiveQuestion) => (
              <Box key={question.id} bg="white" p={6} rounded="md" shadow="sm">
                <FormControl>
                  <FormLabel>{question.question}</FormLabel>
                  <Textarea
                    value={subjectiveAnswers[question.id] ?? ''}
                    placeholder={question.placeholder ?? 'Escreva sua resposta...'}
                    onChange={(event) => handleSubjectiveChange(question.id, event.target.value)}
                    rows={4}
                  />
                </FormControl>
              </Box>
            ))}
          </Stack>
        )}

        <Button colorScheme="brand" alignSelf="flex-start" onClick={() => mutation.mutate()} isLoading={mutation.isPending} size="lg">
          Enviar whitelist
        </Button>

        <SurfaceCard p={6}>
          <Heading size="sm" mb={4}>
            Histórico de inscrições
          </Heading>
          <Stack gap={4}>
            {applications?.map((app) => (
              <SurfaceCard key={app.id} p={5} bg="rgba(15, 23, 42, 0.85)">
                <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" mb={2}>
                  <Text>
                    {new Date(app.createdAt).toLocaleString('pt-BR')} • {app.mode === 'OBJECTIVE' ? 'Objetiva' : 'Subjetiva'}
                  </Text>
                  <Badge colorScheme={statusColor(app.status)}>{app.status}</Badge>
                </Stack>
                {app.score !== null && app.score !== undefined && (
                  <Text fontSize="sm" color="text.muted">
                    Pontuação: {app.score}%
                  </Text>
                )}
                {app.reviewerNotes && (
                  <Text fontSize="sm" color="text.muted">
                    Observações: {app.reviewerNotes}
                  </Text>
                )}
              </SurfaceCard>
            )) ?? <Text color="text.muted">Nenhuma inscrição cadastrada.</Text>}
          </Stack>
        </SurfaceCard>
      </Stack>
    </DashboardLayout>
  );
}

function statusColor(status: string) {
  switch (status) {
    case 'APPROVED':
    case 'AUTO_APPROVED':
      return 'green';
    case 'REJECTED':
      return 'red';
    default:
      return 'yellow';
  }
}
