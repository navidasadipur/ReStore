import { Inventory2Outlined, PersonOutline, ShoppingCartOutlined, StorefrontOutlined, Terrain } from '@mui/icons-material';
import { Box, Button, Stack, Typography } from '@mui/material';
import { MouseEventHandler, ReactNode } from 'react';

interface Props {
  orders: boolean;
  onLinkClick: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
}

export default function AdminLayout({ orders, onLinkClick, children }: Props) {
  const links = [
    { href: '/inventory', label: 'محصولات', icon: <Inventory2Outlined />, active: !orders },
    { href: '/inventory/orders', label: 'سفارش‌ها', icon: <ShoppingCartOutlined />, active: orders },
    { href: '/', label: 'بازگشت به فروشگاه', icon: <StorefrontOutlined />, active: false },
  ];
  return <Box dir="rtl" sx={{ display: 'grid', gridTemplateColumns: { md: '220px minmax(0, 1fr)' },
    minHeight: '100vh', alignContent: { xs: 'start', md: 'stretch' } }}>
    <Stack component="nav" aria-label="مدیریت فروشگاه" direction={{ xs: 'row', md: 'column' }}
      sx={{ bgcolor: 'background.paper', flexWrap: 'wrap', p: 2, gap: 1, borderInlineEnd: 1, borderColor: 'divider' }}>
      <Stack direction="row" alignItems="center" justifyContent="center" dir="ltr" sx={{ py: { md: 3 } }}>
        <Terrain sx={{ fontSize: 36, color: '#bd4806' }} />
        <Typography variant="h5" fontWeight={900}>ReStore</Typography>
      </Stack>
      {links.map(link => <Button key={link.href} href={link.href} onClick={onLinkClick} startIcon={link.icon}
        aria-current={link.active ? 'page' : undefined} color="inherit"
        sx={{ justifyContent: 'start', p: 1.5, ...(link.active && { bgcolor: '#ffeadb', color: '#963700' }) }}>
        {link.label}
      </Button>)}
      <Stack direction="row" sx={{ display: { xs: 'none', md: 'flex' }, gap: 1, mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider' }}>
        <PersonOutline /> مدیر فروشگاه
      </Stack>
    </Stack>
    <Box sx={{ minWidth: 0, p: { xs: 1.5, sm: 3, lg: 4 } }}>{children}</Box>
  </Box>;
}
