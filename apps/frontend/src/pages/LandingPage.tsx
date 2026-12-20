import {
  AspectRatio,
  Badge,
  Box,
  Container,
  Flex,
  GridItem,
  Heading,
  HStack,
  Icon,
  Image,
  Link,
  Text,
  chakra,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import type { ComponentProps } from 'react';
import {
  FiArrowRight,
  FiAward,
  FiCheckCircle,
  FiCpu,
  FiInstagram,
  FiPlayCircle,
  FiShield,
  FiStar,
  FiTwitch,
  FiUsers,
  FiYoutube,
  FiZap,
} from 'react-icons/fi';
import { Link as RouterLink } from 'react-router-dom';

import { FaDiscord } from 'react-icons/fa';
import { Button as UiButton } from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';
import { useSite } from '../contexts/SiteContext';
import { api } from '../services/api';
import type { NewsPost, VipPlan } from '../utils/types';
import { SimpleGrid, Stack, VStack } from '../components/ui/layout';

async function fetchVipPlans(): Promise<VipPlan[]> {
  const response = await api.get<{ plans: VipPlan[] }>('/public/vip-plans');
  return response.data.plans;
}

async function fetchNews(): Promise<NewsPost[]> {
  const response = await api.get<{ posts: NewsPost[] }>('/news');
  return response.data.posts.slice(0, 5);
}

export function LandingPage() {
  const { data: site } = useSite();
  const { token } = useAuth();
  const { data: plans } = useQuery({ queryKey: ['landing-vip-plans'], queryFn: fetchVipPlans });
  const { data: news } = useQuery({ queryKey: ['landing-news'], queryFn: fetchNews });

  const accent = site?.site.accentColor ?? 'brand.500';
  const heroImage =
    site?.site.logoUrl ??
    'https://images.unsplash.com/photo-1549924231-f129b911e442?auto=format&fit=crop&w=1200&q=80';

  return (
    <Box
      bgGradient="linear(to-b, rgba(2, 6, 23, 0.96), rgba(3, 7, 18, 0.98))"
      color="white"
      minH="100vh"
      position="relative"
      overflow="hidden"
    >
      <Box
        position="absolute"
        inset={0}
        opacity={0.35}
        pointerEvents="none"
        bgImage="radial-gradient(circle at top left, rgba(250, 204, 21, 0.18), transparent 55%), radial-gradient(circle at bottom right, rgba(14, 116, 144, 0.2), transparent 45%)"
      />

      <LandingNavigation
        accent={accent}
        siteName={site?.site.siteName ?? 'Cidade RP'}
        token={token}
        discordUrl={site?.discord.inviteUrl ?? undefined}
      />

      <HeroSection
        accent={accent}
        heroImage={heroImage}
        token={token}
        siteName={site?.site.siteName ?? 'Cidade RP'}
        heroTitle={site?.site.heroTitle}
        heroSubtitle={site?.site.heroSubtitle}
        discordUrl={site?.discord.inviteUrl ?? undefined}
      />

      <StarterPackSection
        accent={accent}
        announcement={site?.site.announcementText}
        token={token}
      />

      <VipSection accent={accent} plans={plans} />

      <NewsSection accent={accent} news={news} />

      <FunctionalitiesSection accent={accent} />

      <OnboardingSection accent={accent} token={token} />

      <Footer siteName={site?.site.siteName ?? 'Cidade RP'} discordUrl={site?.discord.inviteUrl ?? undefined} />
    </Box>
  );
}

type LandingNavigationProps = {
  accent: string;
  siteName: string;
  token?: string | null;
  discordUrl?: string;
};

function LandingNavigation({ accent, siteName, token, discordUrl }: LandingNavigationProps) {
  const NAV_ITEMS = [
    { label: 'Home', href: '#home' },
    { label: 'Pacote inicial', href: '#packages' },
    { label: 'VIP', href: '#vip' },
    { label: 'Notícias', href: '#news' },
    { label: 'Como jogar', href: '#how-to-play' },
  ];

  return (
    <Box
      position="sticky"
      top={0}
      zIndex={30}
      bg="rgba(5, 11, 29, 0.9)"
      borderBottom="1px solid rgba(148, 163, 184, 0.16)"
      backdropFilter="blur(18px)"
    >
      <Container maxW="6xl">
        <Flex align="center" justify="space-between" py={4} gap={8}>
          <HStack gap={3} align="center">
            <Box
              boxSize={12}
              borderRadius="full"
              border="2px solid"
              borderColor="rgba(250, 204, 21, 0.65)"
              display="grid"
              placeItems="center"
              bg="rgba(250, 204, 21, 0.08)"
              color={accent}
              fontWeight="bold"
            >
              {siteName.slice(0, 1)}
            </Box>
            <Stack gap={0}>
              <Text fontWeight="semibold">{siteName}</Text>
              <Text fontSize="xs" color="whiteAlpha.600">
                Roleplay Premium Experience
              </Text>
            </Stack>
          </HStack>

          <HStack gap={6} display={{ base: 'none', xl: 'flex' }} fontSize="sm" color="whiteAlpha.700">
            {NAV_ITEMS.map((item) => (
              <chakra.a
                key={item.label}
                href={item.href}
                fontWeight="medium"
                position="relative"
                _hover={{ color: 'white', '&::after': { transform: 'scaleX(1)' } }}
                _after={{
                  content: '""',
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: '-6px',
                  height: '2px',
                  bg: accent,
                  transform: 'scaleX(0)',
                  transformOrigin: 'left',
                  transition: 'transform 0.2s ease',
                }}
              >
                {item.label}
              </chakra.a>
            ))}
          </HStack>

          <HStack gap={3}>
            {discordUrl && (
              <UiButton
                as={Link}
                href={discordUrl}
                target="_blank"
                rel="noreferrer"
                variant="outline"
                size="sm"
              >
                <Icon as={FaDiscord} boxSize={4} mr={2} /> Discord
              </UiButton>
            )}
            <UiButton as={RouterLink} to={token ? '/dashboard' : '/login'} colorScheme="brand" size="sm">
              {token ? 'Entrar no painel' : 'Login'}
            </UiButton>
          </HStack>
        </Flex>
      </Container>
    </Box>
  );
}

type HeroSectionProps = {
  accent: string;
  heroImage: string;
  token?: string | null;
  siteName: string;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  discordUrl?: string;
};

function HeroSection({ accent, heroImage, token, siteName, heroTitle, heroSubtitle, discordUrl }: HeroSectionProps) {
  const HIGHLIGHT_TITLE =
    heroTitle ?? 'O maior servidor de RP da América Latina';
  const HIGHLIGHT_SUBTITLE =
    heroSubtitle ??
    'Automação completa com whitelist inteligente, entregas de VIP e painel administrativo inspirado em grandes franquias.';

  return (
    <Box as="section" id="home" position="relative" pt={{ base: 24, md: 28 }} pb={{ base: 28, md: 32 }}>
      <Container maxW="6xl">
        <Flex direction={{ base: 'column', lg: 'row' }} align="center" gap={{ base: 14, lg: 20 }}>
          <Stack flex="1" gap={6} maxW="2xl">
            <Badge
              alignSelf="flex-start"
              colorScheme="brand"
              bg="rgba(250, 204, 21, 0.14)"
              color={accent}
              px={4}
              py={2}
              rounded="full"
              fontSize="sm"
              letterSpacing="0.18em"
              textTransform="uppercase"
            >
              {siteName}
            </Badge>
            <Heading fontSize={{ base: '4xl', md: '5xl', xl: '6xl' }} lineHeight="1.05">
              <chakra.span color={accent} display="block" textShadow="0 20px 60px rgba(250, 204, 21, 0.25)">
                {HIGHLIGHT_TITLE.split(' ')[0]}
              </chakra.span>
              <chakra.span>
                {HIGHLIGHT_TITLE.replace(HIGHLIGHT_TITLE.split(' ')[0], '').trim() || HIGHLIGHT_TITLE}
              </chakra.span>
            </Heading>
            <Text fontSize="lg" color="whiteAlpha.800" maxW="lg">
              {HIGHLIGHT_SUBTITLE}
            </Text>
            <HStack flexWrap="wrap" gap={4}>
              <UiButton
                as={RouterLink}
                to={token ? '/dashboard' : '/login'}
                size="lg"
                colorScheme="brand"
                px={12}
                py={6}
                fontWeight="bold"
                shadow="glow"
              >
                {token ? 'Abrir painel' : 'Quero jogar agora'}
                <Icon as={FiArrowRight} boxSize={5} ml={3} />
              </UiButton>
              {discordUrl && (
                <UiButton
                  as={Link}
                  href={discordUrl}
                  target="_blank"
                  rel="noreferrer"
                  size="lg"
                  variant="outline"
                >
                  <Icon as={FaDiscord} boxSize={5} mr={2} /> Entrar no Discord
                </UiButton>
              )}
            </HStack>
            <SocialBar accent={accent} discordUrl={discordUrl} />
            <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4} pt={4}>
              <HeroStat value="24/7" label="Suporte e automações" />
              <HeroStat value="+3500" label="Cidadãos aprovados" />
              <HeroStat value="99%" label="Entrega de VIP" />
            </SimpleGrid>
          </Stack>

          <Box flex="1" position="relative" maxW={{ base: '100%', lg: '520px' }}>
            <Box
              position="absolute"
              inset="-12%"
              bgGradient="radial(circle at top, rgba(250, 204, 21, 0.25), transparent 65%)"
              filter="blur(60px)"
              zIndex={0}
            />
            <GlassCard px={0} py={0} overflow="hidden" position="relative" zIndex={1}>
              <Image src={heroImage} alt="Banner da cidade" objectFit="cover" w="100%" h="100%" minH="460px" />
              <Box
                position="absolute"
                inset={0}
                bgGradient="linear(to-b, transparent 40%, rgba(2, 6, 23, 0.8))"
              />
              <Stack position="absolute" bottom={0} left={0} right={0} p={6} gap={3}>
                <Badge width="fit-content" bg="rgba(250, 204, 21, 0.2)" color={accent}>
                  Painel em tempo real
                </Badge>
                <Text fontWeight="semibold" fontSize="lg">
                  Gerencie whitelist, VIP e eventos em um único lugar.
                </Text>
                <Text color="whiteAlpha.700" fontSize="sm">
                  Interface inspirada em jogos AAA com foco em performance e acessibilidade.
                </Text>
              </Stack>
            </GlassCard>
            <FloatingStatCard accent={accent} />
          </Box>
        </Flex>
      </Container>
    </Box>
  );
}

type StarterPackSectionProps = {
  accent: string;
  announcement?: string | null;
  token?: string | null;
};

function StarterPackSection({ accent, announcement, token }: StarterPackSectionProps) {
  return (
    <Box as="section" id="packages" py={{ base: 20, md: 24 }} position="relative">
      <Container maxW="6xl">
        <SectionHeader
          eyebrow="Pacote inicial"
          title="Seu servidor pronto para receber novos cidadãos"
          subtitle="Recursos essenciais inspirados nos grandes servidores brasileiros com personalização completa."
        />

        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={{ base: 10, lg: 16 }} mt={12}>
          <AspectRatio ratio={16 / 9}>
            <GlassCard overflow="hidden" position="relative">
              <Image
                src="https://images.unsplash.com/photo-1520903304654-7f6c842fa44d?auto=format&fit=crop&w=1600&q=80"
                alt="Cidade iluminada"
                objectFit="cover"
              />
              <Box position="absolute" inset={0} bgGradient="linear(to-tr, rgba(2, 6, 23, 0.4), rgba(2, 6, 23, 0.1))" />
              <Stack position="absolute" bottom={6} left={6} right={6} gap={3}>
                <Badge width="fit-content" bg="rgba(250, 204, 21, 0.2)" color={accent}>
                  Glass UI
                </Badge>
                <Heading size="md">Experiência visual cinematográfica</Heading>
                <Text color="whiteAlpha.700" fontSize="sm">
                  Layout responsivo com componentes em glassmorphism e efeitos neon.
                </Text>
              </Stack>
            </GlassCard>
          </AspectRatio>

          <Stack gap={6}>
            <Text color="whiteAlpha.800">
              Controle completo do ecossistema da sua cidade: monitore estatísticas, publique notícias, configure pagamentos e
              automatize o fluxo da whitelist sem precisar tocar em códigos.
            </Text>
            <VStack align="flex-start" gap={5}>
              <FeatureListItem
                icon={FiShield}
                title="Whitelist com pontuação"
                description="Perguntas objetivas e subjetivas com pesos e aprovação automática configurável."
              />
              <FeatureListItem
                icon={FiCpu}
                title="Infra de automações"
                description="Integrações com Discord, entregas de VIP e bots prontos para o seu time."
              />
              <FeatureListItem
                icon={FiUsers}
                title="Painel para a comunidade"
                description="Jogadores acompanham tickets, notícias e status dos personagens em tempo real."
              />
            </VStack>
            <Stack gap={4} direction={{ base: 'column', sm: 'row' }}>
              <GlassCard flex="1">
                <Text fontSize="xs" color="whiteAlpha.600" textTransform="uppercase" letterSpacing="0.28em">
                  Status
                </Text>
                <Text fontSize="2xl" fontWeight="bold">Online</Text>
                <Text color="whiteAlpha.700">Acesse o painel 24/7 em qualquer dispositivo.</Text>
              </GlassCard>
              <GlassCard flex="1">
                <Text fontSize="xs" color="whiteAlpha.600" textTransform="uppercase" letterSpacing="0.28em">
                  Anúncio
                </Text>
                <Text color="whiteAlpha.700">{announcement ?? 'Personalize recados da staff direto do painel.'}</Text>
              </GlassCard>
            </Stack>
            <UiButton
              alignSelf="flex-start"
              as={RouterLink}
              to={token ? '/dashboard' : '/login'}
              size="lg"
              variant="outline"
              colorScheme="brand"
            >
              {token ? 'Ir para o painel administrativo' : 'Criar minha conta agora'}
              <Icon as={FiArrowRight} boxSize={4} ml={3} />
            </UiButton>
          </Stack>
        </SimpleGrid>
      </Container>
    </Box>
  );
}

type VipSectionProps = {
  accent: string;
  plans?: VipPlan[];
};

function VipSection({ accent, plans }: VipSectionProps) {
  const displayPlans = plans?.slice(0, 3) ?? [];

  return (
    <Box as="section" id="vip" py={{ base: 20, md: 24 }} bg="rgba(4, 10, 25, 0.76)" backdropFilter="blur(32px)">
      <Container maxW="6xl">
        <SectionHeader
          eyebrow="Planos VIP"
          title="Monetização automatizada"
          subtitle="Configure preços, benefícios e integrações de pagamento em minutos."
        />

        <SimpleGrid columns={{ base: 1, md: displayPlans.length >= 3 ? 3 : 1 }} gap={8} mt={14}>
          {displayPlans.length > 0 ? (
            displayPlans.map((plan) => <VipCard key={plan.id} plan={plan} accent={accent} />)
          ) : (
            <GlassCard textAlign="center" py={12} px={8}>
              <Heading size="md" mb={3}>
                Configure seus planos
              </Heading>
              <Text color="whiteAlpha.700">
                Os planos cadastrados no painel aparecem automaticamente aqui com preços, duração e benefícios.
              </Text>
            </GlassCard>
          )}
        </SimpleGrid>
      </Container>
    </Box>
  );
}

type VipCardProps = {
  plan: VipPlan;
  accent: string;
};

function VipCard({ plan, accent }: VipCardProps) {
  return (
    <GlassCard
      position="relative"
      border="1px solid rgba(250, 204, 21, 0.25)"
      shadow="glow"
      p={8}
      bgGradient="linear(to-b, rgba(8, 16, 32, 0.82), rgba(5, 10, 26, 0.9))"
    >
      <Badge position="absolute" top={6} right={6} bg="rgba(250, 204, 21, 0.18)" color={accent}>
        {plan.durationDays > 0 ? `${plan.durationDays} dias` : 'Permanente'}
      </Badge>
      <Stack gap={4}>
        <Heading size="lg">{plan.name}</Heading>
        <Text color="whiteAlpha.700">{plan.description}</Text>
        <VStack align="flex-start" gap={3}>
          {plan.benefits.slice(0, 6).map((benefit) => (
          <HStack key={benefit} align="flex-start" gap={3}>
              <Icon as={FiCheckCircle} color={accent} mt={1} />
              <Text color="whiteAlpha.800">{benefit}</Text>
            </HStack>
          ))}
        </VStack>
        <Box h="1px" bg="rgba(148, 163, 184, 0.18)" />
        <Text fontSize="3xl" fontWeight="700" color={accent}>
          R$ {(plan.priceCents / 100).toFixed(2)}
        </Text>
      </Stack>
    </GlassCard>
  );
}

type NewsSectionProps = {
  accent: string;
  news?: NewsPost[];
};

function NewsSection({ accent, news }: NewsSectionProps) {
  if (!news || news.length === 0) {
    return (
      <Box as="section" id="news" py={{ base: 20, md: 24 }}>
        <Container maxW="6xl">
          <SectionHeader
            eyebrow="Notícias"
            title="Patch notes e anúncios da equipe"
            subtitle="Quando a staff publicar novidades elas aparecem automaticamente aqui."
          />
          <GlassCard mt={12} py={12} textAlign="center">
            <Heading size="md" mb={3}>
              Nenhuma notícia disponível
            </Heading>
            <Text color="whiteAlpha.700">Publique updates no painel administrativo e elas serão exibidas nesta seção.</Text>
          </GlassCard>
        </Container>
      </Box>
    );
  }

  const [featured, ...others] = news;

  return (
    <Box as="section" id="news" py={{ base: 20, md: 24 }}>
      <Container maxW="6xl">
        <SectionHeader
          eyebrow="Notícias"
          title="Patch notes e recados da staff"
          subtitle="Compartilhe mudanças importantes, atualizações da cidade e novidades do servidor."
        />

        <SimpleGrid columns={{ base: 1, xl: 5 }} gap={10} mt={14}>
          <GridItem colSpan={{ base: 1, xl: 3 }}>
            <GlassCard p={0} overflow="hidden" position="relative">
              <Box
                position="absolute"
                inset={0}
                bgGradient="linear(to-b, rgba(250, 204, 21, 0.22), rgba(5, 10, 26, 0.92))"
              />
              <Stack position="relative" zIndex={1} gap={4} p={{ base: 8, md: 12 }} h="100%">
                <Badge width="fit-content" bg="rgba(250, 204, 21, 0.2)" color={accent}>
                  Destaque
                </Badge>
                <Heading size="xl">{featured.title}</Heading>
                <Text color="whiteAlpha.800" maxW="lg">
                  {featured.content.substring(0, 220)}...
                </Text>
                <UiButton as={RouterLink} to="/login" variant="outline" colorScheme="brand" size="sm">
                  Ler completo
                </UiButton>
              </Stack>
            </GlassCard>
          </GridItem>
          <GridItem colSpan={{ base: 1, xl: 2 }}>
            <Stack gap={6}>
              {others.map((post) => (
                <GlassCard key={post.id} p={6} bg="rgba(9, 15, 32, 0.85)">
                  <Stack gap={3}>
                    <Badge width="fit-content" bg="rgba(148, 163, 184, 0.16)" color={accent}>
                      {translateVisibility(post.visibility)}
                    </Badge>
                    <Heading size="md">{post.title}</Heading>
                    <Text color="whiteAlpha.700">{post.content.substring(0, 160)}...</Text>
                    <Text fontSize="sm" color="whiteAlpha.500">
                      Publicado em {new Date(post.createdAt).toLocaleDateString('pt-BR')}
                    </Text>
                  </Stack>
                </GlassCard>
              ))}
            </Stack>
          </GridItem>
        </SimpleGrid>
      </Container>
    </Box>
  );
}

type FunctionalitiesSectionProps = {
  accent: string;
};

function FunctionalitiesSection({ accent }: FunctionalitiesSectionProps) {
  return (
    <Box as="section" py={{ base: 20, md: 24 }}>
      <Container maxW="6xl">
        <SectionHeader
          eyebrow="Funcionalidades"
          title="Ferramentas pensadas para administração profissional"
          subtitle="Centralize tudo que a sua equipe precisa: gerenciamento de economia, eventos, notícias e mais."
        />

        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={{ base: 10, lg: 16 }} mt={12}>
          <Stack gap={6}>
            <AspectRatio ratio={16 / 9}>
              <GlassCard overflow="hidden">
                <Image
                  src="https://images.unsplash.com/photo-1625872716436-4d3efc952e8c?auto=format&fit=crop&w=1600&q=80"
                  alt="Administração da cidade"
                  objectFit="cover"
                />
              </GlassCard>
            </AspectRatio>
            <AspectRatio ratio={16 / 9}>
              <GlassCard overflow="hidden">
                <Image
                  src="https://images.unsplash.com/photo-1618005198919-d3d4b5a92eee?auto=format&fit=crop&w=1600&q=80"
                  alt="Equipe em ação"
                  objectFit="cover"
                />
              </GlassCard>
            </AspectRatio>
          </Stack>
          <Stack gap={6}>
            <GlassCard p={6} bg="rgba(8, 13, 30, 0.88)">
              <Heading size="md" mb={3}>
                Painel administrativo intuitivo
              </Heading>
              <Text color="whiteAlpha.700">
                Ajuste perguntas da whitelist visualmente, reorganize pesos e acompanhe a pontuação mínima para aprovação automática
                com feedback em tempo real.
              </Text>
              <Box h="1px" bg="rgba(148, 163, 184, 0.18)" my={4} />
              <VStack align="flex-start" gap={4}>
                <FeatureListItem
                  icon={FiAward}
                  title="Pontuação dinâmica"
                  description="Configure pesos de 1 a 100 e visualize a contribuição de cada pergunta na aprovação."
                />
                <FeatureListItem
                  icon={FiStar}
                  title="Interface amigável"
                  description="Adicionar, remover ou duplicar perguntas ficou simples e sem mexer em JSON."
                />
                <FeatureListItem
                  icon={FiZap}
                  title="Fluxos automatizados"
                  description="Integração direta com Discord, cargos, VIP e tickets para evitar retrabalho." 
                />
              </VStack>
            </GlassCard>

            <GlassCard p={6} bg="rgba(8, 13, 30, 0.88)">
              <Heading size="md" mb={4}>
                Recursos extras para eventos
              </Heading>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <FunctionalBadge icon={FiUsers} label="Eventos comunitários" accent={accent} />
                <FunctionalBadge icon={FiPlayCircle} label="Transmissões ao vivo" accent={accent} />
                <FunctionalBadge icon={FiCpu} label="Bots de economia" accent={accent} />
                <FunctionalBadge icon={FiShield} label="Segurança anti-cheat" accent={accent} />
              </SimpleGrid>
            </GlassCard>
          </Stack>
        </SimpleGrid>
      </Container>
    </Box>
  );
}

type FunctionalBadgeProps = {
  icon: typeof FiShield;
  label: string;
  accent: string;
};

function FunctionalBadge({ icon, label, accent }: FunctionalBadgeProps) {
  return (
    <HStack
      gap={3}
      bg="rgba(148, 163, 184, 0.08)"
      borderRadius="xl"
      px={4}
      py={3}
      border="1px solid rgba(148, 163, 184, 0.18)"
    >
      <Box
        boxSize={9}
        borderRadius="full"
        bg="rgba(250, 204, 21, 0.14)"
        display="flex"
        alignItems="center"
        justifyContent="center"
        color={accent}
      >
        <Icon as={icon} />
      </Box>
      <Text fontWeight="medium">{label}</Text>
    </HStack>
  );
}

type OnboardingSectionProps = {
  accent: string;
  token?: string | null;
};

function OnboardingSection({ accent, token }: OnboardingSectionProps) {
  return (
    <Box as="section" id="how-to-play" py={{ base: 20, md: 24 }} bg="rgba(4, 10, 25, 0.76)" backdropFilter="blur(28px)">
      <Container maxW="6xl">
        <SectionHeader
          eyebrow="Como jogar"
          title="Três passos para entrar na cidade"
          subtitle="Nosso fluxo reduz a burocracia para que os jogadores comecem a história rapidamente."
        />

        <SimpleGrid columns={{ base: 1, lg: 3 }} gap={8} mt={14}>
          <StepCard
            index="01"
            title="Conecte seu Discord"
            description="Autenticação segura com entrega automática de cargos e sincronização de apelidos."
            accent={accent}
          />
          <StepCard
            index="02"
            title="Responda a whitelist"
            description="Perguntas objetivas e discursivas com vídeos, pesos e revisão integrada para a equipe."
            accent={accent}
          />
          <StepCard
            index="03"
            title="Entre e viva a história"
            description="Acompanhe VIPs, tickets e personagens diretamente do painel web e no celular."
            accent={accent}
          />
        </SimpleGrid>

        <GlassCard mt={14} p={{ base: 6, md: 10 }} textAlign="center">
          <Heading size="md" mb={4}>
            Pronto para escalar a sua cidade?
          </Heading>
          <Text color="whiteAlpha.700" maxW="2xl" mx="auto" mb={6}>
            Nossa equipe desenvolveu um ecossistema inspirado nas maiores cidades de roleplay para oferecer uma experiência premium
            para jogadores e staff.
          </Text>
          <UiButton as={RouterLink} to={token ? '/dashboard' : '/login'} size="lg" colorScheme="brand">
            {token ? 'Ir para o dashboard' : 'Criar conta gratuita'}
          </UiButton>
        </GlassCard>
      </Container>
    </Box>
  );
}

type StepCardProps = {
  index: string;
  title: string;
  description: string;
  accent: string;
};

function StepCard({ index, title, description, accent }: StepCardProps) {
  return (
    <GlassCard p={6} h="100%">
      <Text fontSize="sm" color={accent} fontWeight="semibold" letterSpacing="0.2em">
        {index}
      </Text>
      <Heading size="md" mt={2} mb={3}>
        {title}
      </Heading>
      <Text color="whiteAlpha.700">{description}</Text>
    </GlassCard>
  );
}

type FooterProps = {
  siteName: string;
  discordUrl?: string;
};

function Footer({ siteName, discordUrl }: FooterProps) {
  return (
    <Box as="footer" py={12} bg="rgba(3, 7, 18, 0.92)" borderTop="1px solid rgba(148, 163, 184, 0.16)">
      <Container maxW="6xl">
        <Flex direction={{ base: 'column', md: 'row' }} justify="space-between" gap={8} align="center">
          <Stack gap={2} textAlign={{ base: 'center', md: 'left' }}>
            <Text fontWeight="semibold">{siteName}</Text>
            <Text fontSize="sm" color="whiteAlpha.700">
              A plataforma completa para cidades roleplay com gestão moderna e visual neon.
            </Text>
          </Stack>
          <HStack gap={6} fontSize="sm" color="whiteAlpha.700">
            <chakra.a href="#home">Home</chakra.a>
            <chakra.a href="#packages">Pacote inicial</chakra.a>
            <chakra.a href="#vip">VIP</chakra.a>
            <chakra.a href="#news">Notícias</chakra.a>
            <chakra.a href="#how-to-play">Como jogar</chakra.a>
          </HStack>
          {discordUrl && (
            <UiButton as={Link} href={discordUrl} target="_blank" rel="noreferrer" variant="outline" colorScheme="brand">
              Comunidade Discord
            </UiButton>
          )}
        </Flex>
        <Text mt={6} fontSize="xs" textAlign="center" color="whiteAlpha.600">
          © {new Date().getFullYear()} {siteName}. Todos os direitos reservados.
        </Text>
      </Container>
    </Box>
  );
}

function SocialBar({ accent, discordUrl }: { accent: string; discordUrl?: string }) {
  const socials = [
    { icon: FaDiscord, label: 'Discord oficial', href: discordUrl ?? '#discord' },
    { icon: FiInstagram, label: 'Instagram', href: '#instagram' },
    { icon: FiYoutube, label: 'YouTube', href: '#youtube' },
    { icon: FiTwitch, label: 'Twitch', href: '#twitch' },
  ];

  return (
    <HStack gap={4} color="whiteAlpha.700" fontSize="sm">
      <Text textTransform="uppercase" letterSpacing="0.28em" fontSize="xs" color="whiteAlpha.500">
        Redes oficiais
      </Text>
      {socials.map((social) => (
        <chakra.a
          key={social.label}
          href={social.href}
          display="inline-flex"
          alignItems="center"
          gap={2}
          fontWeight="medium"
          _hover={{ color: accent }}
        >
          <Icon as={social.icon} />
          {social.label}
        </chakra.a>
      ))}
    </HStack>
  );
}

function FloatingStatCard({ accent }: { accent: string }) {
  return (
    <GlassCard
      position="absolute"
      bottom={-10}
      right={{ base: 4, lg: -10 }}
      w={{ base: '80%', sm: '320px' }}
      transform={{ base: 'translateY(50%)', lg: 'translateY(40%)' }}
      bg="rgba(8, 14, 30, 0.9)"
      border="1px solid rgba(250, 204, 21, 0.25)"
      shadow="glow"
    >
      <Stack gap={3}>
        <Text fontSize="sm" color="whiteAlpha.600">
          Destaques do painel
        </Text>
        <HStack justify="space-between">
          <Text fontWeight="bold">Whitelist</Text>
          <Badge bg="rgba(250, 204, 21, 0.18)" color={accent}>
            Automática
          </Badge>
        </HStack>
        <HStack justify="space-between">
          <Text fontWeight="bold">VIP</Text>
          <Badge bg="rgba(250, 204, 21, 0.18)" color={accent}>
            Instantâneo
          </Badge>
        </HStack>
        <HStack justify="space-between">
          <Text fontWeight="bold">Tickets</Text>
          <Badge bg="rgba(250, 204, 21, 0.18)" color={accent}>
            Dashboard
          </Badge>
        </HStack>
      </Stack>
    </GlassCard>
  );
}

type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  subtitle: string;
};

function SectionHeader({ eyebrow, title, subtitle }: SectionHeaderProps) {
  return (
    <Stack gap={3} textAlign="center" maxW="3xl" mx="auto">
      {eyebrow && (
        <Text fontSize="sm" letterSpacing="0.28em" textTransform="uppercase" color="whiteAlpha.500">
          {eyebrow}
        </Text>
      )}
      <Heading size="2xl">{title}</Heading>
      <Text color="whiteAlpha.700">{subtitle}</Text>
    </Stack>
  );
}

type FeatureListItemProps = {
  icon: typeof FiShield;
  title: string;
  description: string;
};

function FeatureListItem({ icon, title, description }: FeatureListItemProps) {
  return (
    <HStack align="flex-start" gap={4}>
      <Box
        boxSize={10}
        borderRadius="full"
        bg="rgba(250, 204, 21, 0.14)"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        <Icon as={icon} color="brand.400" />
      </Box>
      <Stack gap={1}>
        <Text fontWeight="semibold">{title}</Text>
        <Text color="whiteAlpha.700">{description}</Text>
      </Stack>
    </HStack>
  );
}

type HeroStatProps = {
  value: string;
  label: string;
};

function HeroStat({ value, label }: HeroStatProps) {
  return (
    <GlassCard p={4} textAlign="left">
      <Text fontSize="3xl" fontWeight="700" color="brand.400">
        {value}
      </Text>
      <Text fontSize="sm" color="whiteAlpha.600">
        {label}
      </Text>
    </GlassCard>
  );
}

function GlassCard({ children, ...rest }: ComponentProps<typeof Box>) {
  return (
    <Box
      bg="rgba(10, 18, 36, 0.8)"
      borderRadius="2xl"
      border="1px solid rgba(148, 163, 184, 0.16)"
      boxShadow="0 24px 80px rgba(5, 10, 26, 0.45)"
      backdropFilter="blur(16px)"
      p={6}
      {...rest}
    >
      {children}
    </Box>
  );
}

function translateVisibility(visibility: NewsPost['visibility']) {
  switch (visibility) {
    case 'MEMBERS':
      return 'Somente cidadãos';
    case 'ADMINS':
      return 'Equipe';
    default:
      return 'Público';
  }
}
