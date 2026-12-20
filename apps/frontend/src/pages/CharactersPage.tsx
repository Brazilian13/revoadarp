import { useState } from 'react';
import { Badge, Heading, Input, Text } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Stack } from '../components/ui/layout';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { SurfaceCard } from '../components/SurfaceCard';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { api } from '../services/api';
import type { Character } from '../utils/types';
import { USER_LINKS } from '../utils/navigation';
import { useToast } from '../hooks/useToast';
import { FormControl, FormLabel } from '../components/FormControl';
async function fetchCharacters(): Promise<Character[]> {
  const response = await api.get<{ characters: Character[] }>('/characters');
  return response.data.characters;
}

export function CharactersPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: characters } = useQuery({ queryKey: ['characters'], queryFn: fetchCharacters });

  const [name, setName] = useState('');

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/characters', { name });
    },
    onSuccess: () => {
      toast({ title: 'Personagem criado!', status: 'success' });
      setName('');
      queryClient.invalidateQueries({ queryKey: ['characters'] });
    },
    onError: () => toast({ title: 'Erro ao criar personagem', status: 'error' }),
  });

  const switchMutation = useMutation({
    mutationFn: async (characterId: string) => {
      await api.post('/characters/switch', { characterId });
    },
    onSuccess: () => {
      toast({ title: 'Personagem ativo atualizado.', status: 'success' });
      queryClient.invalidateQueries({ queryKey: ['characters'] });
    },
  });

  return (
    <DashboardLayout title="Personagens" links={USER_LINKS}>
      <Stack gap={10}>
        <SurfaceCard p={6}>
          <Heading size="lg" mb={2}>
            Gerencie seus personagens
          </Heading>
          <Text color="text.muted">
            Ao definir um personagem como ativo o sistema atualiza automaticamente seu nickname no Discord.
          </Text>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Stack gap={4}>
            <FormControl isRequired>
              <FormLabel>Nome do personagem</FormLabel>
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex: João Cardoso" />
            </FormControl>
            <Button colorScheme="brand" onClick={() => createMutation.mutate()} isLoading={createMutation.isPending} size="lg">
              Criar personagem
            </Button>
          </Stack>
        </SurfaceCard>

        <SurfaceCard p={6}>
          <Heading size="sm" mb={4}>
            Personagens cadastrados
          </Heading>
          <Stack gap={4}>
            {characters?.map((character) => (
              <SurfaceCard key={character.id} p={5} bg="rgba(15, 23, 42, 0.85)">
                <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" align="center">
                  <Stack gap={1}>
                    <Text fontWeight="semibold">{character.name}</Text>
                    <Text fontSize="sm" color="text.muted">
                      Criado em {new Date(character.createdAt).toLocaleDateString('pt-BR')}
                    </Text>
                  </Stack>
                  <Stack direction="row" gap={3} align="center">
                    {character.isActive && <Badge colorScheme="brand">Ativo</Badge>}
                    {!character.isActive && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => switchMutation.mutate(character.id)}
                        isLoading={switchMutation.isPending}
                      >
                        Ativar personagem
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </SurfaceCard>
            )) ?? <Text color="text.muted">Nenhum personagem cadastrado.</Text>}
          </Stack>
        </SurfaceCard>
      </Stack>
    </DashboardLayout>
  );
}
