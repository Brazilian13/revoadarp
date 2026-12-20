import type { DashboardLink } from '../layouts/DashboardLayout';

export const USER_LINKS: DashboardLink[] = [
  { label: 'Resumo', to: '/dashboard' },
  { label: 'Whitelist', to: '/dashboard/whitelist' },
  { label: 'Planos VIP', to: '/dashboard/vip' },
  { label: 'Tickets', to: '/dashboard/tickets' },
  { label: 'Personagens', to: '/dashboard/characters' },
];

export const STAFF_LINKS: DashboardLink[] = [
  { label: 'Painel da equipe', to: '/staff' },
  { label: 'Tickets', to: '/dashboard/tickets' },
  { label: 'Whitelist', to: '/dashboard/whitelist' },
];

export const ADMIN_LINKS: DashboardLink[] = [
  { label: 'Administração', to: '/admin' },
  { label: 'Painel da equipe', to: '/staff' },
  { label: 'Resumo', to: '/dashboard' },
  { label: 'Planos VIP', to: '/dashboard/vip' },
];
