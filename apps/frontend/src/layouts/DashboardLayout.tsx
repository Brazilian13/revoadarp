import type { ReactNode } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, Flex, Text, chakra } from '@chakra-ui/react';
import { Avatar } from '../components/ui/Avatar';
import { HStack, Stack } from '../components/ui/layout';
import { IconButton } from '../components/ui/IconButton';
import { FiLogOut } from 'react-icons/fi';

import { useAuth } from '../contexts/AuthContext';
import { useSite } from '../contexts/SiteContext';

export type DashboardLink = {
  label: string;
  to: string;
};

type DashboardLayoutProps = {
  title: string;
  links: DashboardLink[];
  rightContent?: ReactNode;
  children: ReactNode;
};

const SidebarLink = chakra(RouterLink);

export function DashboardLayout({ title, links, rightContent, children }: DashboardLayoutProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { data: site } = useSite();

  return (
    <Flex minH="100vh" position="relative" bgGradient="linear(to-br, rgba(5, 11, 29, 0.96), rgba(2, 6, 23, 0.98))" color="whiteAlpha.900">
      <Box position="absolute" inset={0} pointerEvents="none" opacity={0.35}>
        <Box
          position="absolute"
          top="-10%"
          left="-10%"
          w="60%"
          h="60%"
          bgGradient="radial(circle, rgba(250, 204, 21, 0.22), transparent 60%)"
          filter="blur(60px)"
        />
        <Box
          position="absolute"
          bottom="-20%"
          right="-10%"
          w="50%"
          h="50%"
          bgGradient="radial(circle, rgba(14, 165, 233, 0.16), transparent 70%)"
          filter="blur(60px)"
        />
      </Box>

      <Box
        w={{ base: '0', lg: '280px' }}
        display={{ base: 'none', lg: 'flex' }}
        flexDirection="column"
        bg="rgba(10, 18, 38, 0.82)"
        backdropFilter="blur(24px)"
        borderRight="1px solid rgba(148, 163, 184, 0.12)"
        zIndex={1}
      >
        <Box px="8" py="10" borderBottom="1px solid rgba(148, 163, 184, 0.12)">
          <Text fontSize="lg" fontWeight="bold">
            {site?.site.siteName ?? 'Painel'}
          </Text>
          <Text fontSize="sm" color="whiteAlpha.600">
            {title}
          </Text>
        </Box>
        <Stack as="nav" gap={2} px="6" py="6">
          {links.map((link) => {
            const active = location.pathname === link.to;
            return (
              <SidebarLink
                key={link.to}
                to={link.to}
                px={4}
                py={3}
                rounded="xl"
                transition="all 0.2s ease"
                display="flex"
                fontWeight={active ? 'semibold' : 'medium'}
                bg={active ? 'rgba(250, 204, 21, 0.16)' : 'transparent'}
                color={active ? 'white' : 'whiteAlpha.700'}
                borderLeft={active ? '3px solid rgba(250, 204, 21, 0.8)' : '3px solid transparent'}
                _hover={{ bg: 'rgba(148, 163, 184, 0.12)', color: 'white' }}
              >
                {link.label}
              </SidebarLink>
            );
          })}
        </Stack>
      </Box>

      <Flex direction="column" flex="1" zIndex={1}>
        <Flex
          px={{ base: 4, md: 10 }}
          py={6}
          align="center"
          justify="space-between"
          borderBottom="1px solid rgba(148, 163, 184, 0.12)"
          bg="rgba(5, 10, 26, 0.82)"
          backdropFilter="blur(18px)"
        >
          <Stack gap={1}>
            <Text fontSize="lg" fontWeight="semibold">
              {title}
            </Text>
            <Text fontSize="sm" color="whiteAlpha.600">
              {site?.site.announcementText ?? 'Gerencie whitelist, VIPs, notícias e muito mais em um só lugar.'}
            </Text>
          </Stack>
          <HStack gap={5} align="center">
            {rightContent}
          </HStack>
          <HStack spacing={4}>
            <HStack>
              <Avatar size="sm" src={user?.avatarUrl ?? undefined} name={user?.displayName} />
              <Stack gap={0} textAlign="left">
                <Text fontWeight="semibold" fontSize="sm">
                  {user?.displayName}
                </Text>
                <Text fontSize="xs" color="whiteAlpha.600">
                  {user?.isAdmin ? 'Administrador' : user?.isStaff ? 'Equipe' : 'Cidadão'}
                </Text>
              </Stack>
            </HStack>
            <IconButton aria-label="Sair" variant="ghost" icon={<FiLogOut />} onClick={logout} />
          </HStack>
        </Flex>

        <Box flex="1" px={{ base: 4, md: 10 }} py={{ base: 6, md: 10 }}>
          <Box maxW="1200px" mx="auto">
            {children}
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}
