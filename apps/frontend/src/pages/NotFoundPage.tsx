import { Box, Heading, Text } from '@chakra-ui/react';
import { Button } from '../components/ui/Button';
import { SurfaceCard } from '../components/SurfaceCard';
import { Link as RouterLink } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Box minH="100vh" display="flex" alignItems="center" justifyContent="center" bgGradient="linear(to-br, rgba(5, 11, 29, 0.96), rgba(2, 6, 23, 0.98))" px={4}>
      <SurfaceCard p={10} textAlign="center" maxW="lg">
        <Heading size="2xl" mb={3} color="brand.400">
          404
        </Heading>
        <Text color="text.muted" mb={6} fontSize="lg">
          Ops! A página que você tentou acessar não existe ou foi movida.
        </Text>
        <Button as={RouterLink} to="/" colorScheme="brand" size="lg">
          Voltar para a página inicial
        </Button>
      </SurfaceCard>
    </Box>
  );
}
