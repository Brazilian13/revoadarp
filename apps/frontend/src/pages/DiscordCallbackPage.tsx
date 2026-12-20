import { useEffect } from 'react';
import { Center, Spinner, Text } from '@chakra-ui/react';
import { VStack } from '../components/ui/layout';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';

export function DiscordCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setToken } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    const error = params.get('error');

    if (token) {
      setToken(token);
      navigate('/dashboard', { replace: true });
    } else if (error) {
      navigate('/login', { replace: true, state: { error } });
    }
  }, [params, setToken, navigate]);

  return (
    <Center minH="80vh">
      <VStack gap={3}>
        <Spinner size="lg" />
        <Text>Finalizando autenticação com o Discord...</Text>
      </VStack>
    </Center>
  );
}
