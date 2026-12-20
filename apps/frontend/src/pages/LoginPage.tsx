import { useEffect, useState } from 'react';
import { Box, Container, Flex, Heading, Input, Text } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { Stack } from '../components/ui/layout';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import { SurfaceCard } from '../components/SurfaceCard';
import { api } from '../services/api';
import { useToast } from '../hooks/useToast';
import { FormControl, FormLabel } from '../components/FormControl';

export function LoginPage() {
  const { login, token } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (token) {
      navigate('/dashboard', { replace: true });
    }
  }, [token, navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setLoading(true);
      await login(identifier, password);
      const redirectTo = (location.state as { from?: { pathname?: string } })?.from?.pathname ?? '/dashboard';
      navigate(redirectTo, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  const handleDiscordLogin = async () => {
    try {
      const response = await api.get<{ url: string }>('/auth/discord/url');
      window.location.href = response.data.url;
    } catch (error) {
      console.error(error);
      toast({ title: 'Falha ao iniciar login com Discord', status: 'error' });
    }
  };

  return (
    <Flex
      minH="100vh"
      bgGradient="linear(to-br, rgba(5, 11, 29, 0.96), rgba(2, 6, 23, 0.98))"
      align="center"
      justify="center"
      px={4}
      py={{ base: 12, md: 16 }}
    >
      <Container maxW="5xl">
        <SurfaceCard p={{ base: 8, md: 12 }}>
          <Flex direction={{ base: 'column', lg: 'row' }} gap={{ base: 8, lg: 14 }}>
            <Stack gap={5} flex="1">
              <Text textTransform="uppercase" fontSize="sm" letterSpacing="0.3em" color="whiteAlpha.600">
                Painel Cidade RP
              </Text>
              <Heading size="2xl" lineHeight="1.1">
                Entre com sua conta ou conecte o Discord
              </Heading>
              <Text color="text.muted" fontSize="lg">
                Gerencie whitelist, VIPs, tickets e personagens com uma experiência inspirada nos maiores servidores da América
                Latina.
              </Text>
              <Stack gap={2} fontSize="sm" color="whiteAlpha.600">
                <Text>• Acesso seguro com autenticação integrada ao Discord.</Text>
                <Text>• Painel responsivo e otimizado para equipes e jogadores iniciantes.</Text>
                <Text>• Teste local: usuário <strong>admin</strong> e senha <strong>admin123</strong>.</Text>
              </Stack>
            </Stack>

            <SurfaceCard flex="1" p={{ base: 6, md: 8 }} bg="rgba(15, 23, 42, 0.92)" border="1px solid rgba(250, 204, 21, 0.2)">
              <Stack gap={6} as="form" onSubmit={handleSubmit}>
                <Box textAlign="center">
                  <Heading size="lg">Acesse sua conta</Heading>
                  <Text color="text.muted" mt={2}>
                    Utilize seus dados cadastrados para continuar.
                  </Text>
                </Box>
                <Stack gap={4}>
                  <FormControl isRequired>
                    <FormLabel>Usuário ou e-mail</FormLabel>
                    <Input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="seuusuario"
                      bg="rgba(15, 23, 42, 0.65)"
                      borderColor="rgba(148, 163, 184, 0.24)"
                    />
                  </FormControl>
                  <FormControl isRequired>
                    <FormLabel>Senha</FormLabel>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      bg="rgba(15, 23, 42, 0.65)"
                      borderColor="rgba(148, 163, 184, 0.24)"
                    />
                  </FormControl>
                  <Button type="submit" colorScheme="brand" isLoading={loading} size="lg">
                    Entrar
                  </Button>
                </Stack>
                <Stack gap={3}>
                  <Text textAlign="center" color="text.muted">
                    ou
                  </Text>
                  <Button variant="outline" colorScheme="brand" onClick={handleDiscordLogin} size="lg">
                    Continuar com Discord
                  </Button>
                </Stack>
                <Text fontSize="sm" color="whiteAlpha.600" textAlign="center">
                  Esqueceu a senha? Entre em contato com a administração.
                </Text>
                <Button as={RouterLink} to="/" variant="ghost" colorScheme="brand">
                  Voltar para a página inicial
                </Button>
              </Stack>
            </SurfaceCard>
          </Flex>
        </SurfaceCard>
      </Container>
    </Flex>
  );
}
