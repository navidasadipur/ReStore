import { useState } from 'react';
import { Close, LocalShippingOutlined, Search } from '@mui/icons-material';
import { Alert, Box, Button, Chip, Dialog, Divider, IconButton, InputAdornment, LinearProgress,
  MenuItem, Pagination, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography, useMediaQuery } from '@mui/material';
import { AdminOrder, ShippingStatus } from '../../app/models/order';
import { PaginatedResponse } from '../../app/models/pagination';
import StorefrontImage from '../catalog/StorefrontImage';
import type { OrderFilters } from './AdminOrders';

interface Props {
  filters: OrderFilters;
  page?: PaginatedResponse<AdminOrder[]>;
  selected?: AdminOrder;
  failed: boolean;
  busy: boolean;
  error: string;
  notice: string;
  onFilter: (filters: Partial<OrderFilters>) => void;
  onRetry: () => void;
  onSelect: (id?: number) => void;
  onUpdate: (id: number, target: ShippingStatus) => void;
}

const shipping = { AwaitingPreparation: 'در انتظار آماده‌سازی', Preparing: 'در حال آماده‌سازی', Shipped: 'ارسال شد' };
const number = new Intl.NumberFormat('fa-IR', { useGrouping: false });
const money = (value: number) => value.toLocaleString('fa-IR') + ' ریال';

function Payment({ status }: { status: string }) {
  if (status === 'PaymentReceived') return <Chip size="small" label="پرداخت شده" sx={{ bgcolor: '#dcf7df', color: '#18692c' }} />;
  return <Chip size="small" label={status === 'PaymentFailed' ? 'پرداخت ناموفق' : 'در انتظار پرداخت'} />;
}

function OrderDetails({ order, onSelect, onUpdate, busy }: Pick<Props, 'onSelect' | 'onUpdate' | 'busy'> & { order: AdminOrder }) {
  const address = order.shippingAddress;
  const preparing = order.shippingStatus === 'Preparing';
  return <Stack spacing={2} sx={{ p: 2.5, overflowWrap: 'anywhere' }}>
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography variant="h5" id="order-title">سفارش {number.format(order.id)}</Typography>
      <IconButton aria-label="بستن جزئیات" onClick={() => onSelect()}><Close /></IconButton>
    </Stack>
    <Typography variant="body2" color="text.secondary">{new Date(order.orderDate).toLocaleString('fa-IR')}</Typography>
    <Divider />
    <Typography fontWeight={750}>اطلاعات گیرنده</Typography>
    <Typography>{address.fullName}</Typography>
    <Typography variant="body2">{[address.country, address.state, address.city, address.address1, address.address2, address.zip].filter(Boolean).join('، ')}</Typography>
    <Divider />
    <Typography fontWeight={750}>اقلام سفارش</Typography>
    {order.orderItems.map(item => <Stack key={item.productId} direction="row" alignItems="center" gap={1.5}>
      <Box width={54} flexShrink={0}><StorefrontImage ratio="1" src={item.pictureUrl} alt="" /></Box>
      <Box flex={1}>
        <Typography fontWeight={650}>{item.name}</Typography>
        <Typography variant="body2" color="text.secondary">{number.format(item.quantity)} × {money(item.price)}</Typography>
      </Box>
      <Typography variant="body2">{money(item.price * item.quantity)}</Typography>
    </Stack>)}
    <Divider />
    <Stack direction="row" justifyContent="space-between"><span>هزینه ارسال</span><span>{money(order.deliveryFee)}</span></Stack>
    <Stack direction="row" justifyContent="space-between"><strong>مجموع سفارش</strong><strong>{money(order.total)}</strong></Stack>
    <Stack direction="row" justifyContent="space-between">وضعیت پرداخت<Payment status={order.orderStatus} /></Stack>
    <Stack direction="row" justifyContent="space-between">وضعیت ارسال<span>{shipping[order.shippingStatus]}</span></Stack>
    {order.orderStatus === 'PaymentReceived' && order.shippingStatus !== 'Shipped' &&
      <Button variant="contained" size="large" disabled={busy} startIcon={<LocalShippingOutlined />}
        sx={{ bgcolor: '#bd4806', color: 'white' }}
        onClick={() => onUpdate(order.id, preparing ? 'Shipped' : 'Preparing')}>
        {preparing ? 'ثبت ارسال' : 'شروع آماده‌سازی'}
      </Button>}
  </Stack>;
}

export default function AdminOrdersView(props: Props) {
  const { page, filters, selected, onSelect, onFilter, busy } = props;
  const [term, setTerm] = useState('');
  const compact = useMediaQuery('(max-width:1199px)');
  const details = selected && <OrderDetails order={selected} onSelect={onSelect} onUpdate={props.onUpdate} busy={busy} />;
  const feedback = props.error ? <Alert severity="error">{props.error}</Alert>
    : props.notice && <Alert severity="success">{props.notice}</Alert>;

  return <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: selected && !compact ? 'minmax(0, 1fr) 365px' : 'minmax(0, 1fr)' }}>
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      <Typography variant="h4" component="h1">سفارش‌ها</Typography>
      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} gap={1.5}
        onSubmit={event => {
          event.preventDefault();
          onFilter({ search: term.trim().replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776)) });
        }}>
        <TextField fullWidth size="small" label="شماره سفارش یا نام گیرنده" value={term} disabled={busy}
          onChange={event => {
            setTerm(event.target.value);
            if (!event.target.value) onFilter({ search: '' });
          }}
          InputProps={{ endAdornment: <InputAdornment position="end">
            <IconButton type="submit" disabled={busy} aria-label="جستجو"><Search /></IconButton>
          </InputAdornment> }} />
        <TextField select size="small" label="وضعیت ارسال" value={filters.status || 'all'} disabled={busy}
          sx={{ minWidth: 190 }} onChange={event => onFilter({
            status: event.target.value === 'all' ? '' : event.target.value as ShippingStatus,
          })}>
          <MenuItem value="all">همه وضعیت‌ها</MenuItem>
          {Object.entries(shipping).map(([key, value]) => <MenuItem key={key} value={key}>{value}</MenuItem>)}
        </TextField>
      </Stack>
      {(!compact || !selected) && feedback}
      {props.failed ? <Alert severity="error" action={<Button onClick={props.onRetry}>تلاش دوباره</Button>}>دریافت سفارش‌ها ناموفق بود.</Alert>
        : !page ? <LinearProgress /> : !page.items.length ? <Paper sx={{ p: 3 }}>سفارشی پیدا نشد.</Paper>
        : <TableContainer component={Paper} variant="outlined">
          <Table size="small" aria-label="سفارش‌ها" sx={{ '& td, & th': { py: 2, px: 1 }, '& th': { fontWeight: 750 } }}>
            <TableHead><TableRow>
              {['شماره سفارش', 'گیرنده', 'مبلغ سفارش', 'پرداخت', 'ارسال'].map(title => <TableCell key={title}>{title}</TableCell>)}
            </TableRow></TableHead>
            <TableBody>{page.items.map(order => <TableRow key={order.id} hover selected={selected?.id === order.id}
              onClick={() => { if (!busy) onSelect(order.id); }}
              sx={{ cursor: 'pointer', '&.Mui-selected': { bgcolor: 'rgba(234,101,16,.11)' } }}>
              <TableCell><Button disabled={busy} aria-label={'سفارش ' + number.format(order.id)}>{number.format(order.id)}</Button></TableCell>
              <TableCell>{order.shippingAddress.fullName}</TableCell>
              <TableCell>{money(order.total)}</TableCell>
              <TableCell><Payment status={order.orderStatus} /></TableCell>
              <TableCell><Chip size="small" label={shipping[order.shippingStatus]}
                sx={order.shippingStatus === 'Preparing' ? { bgcolor: '#fff0e2', color: '#a43b00' } : {}} /></TableCell>
            </TableRow>)}</TableBody>
          </Table>
        </TableContainer>}
      {page && page.metaData.totalPages > 1 && <Pagination disabled={busy} page={filters.page}
        count={page.metaData.totalPages} onChange={(_, page) => onFilter({ page })} />}
    </Stack>
    {compact ? <Dialog open={!!selected} fullWidth aria-labelledby="order-title" onClose={() => onSelect()}>
      {feedback}{details}
    </Dialog> : selected && <Paper component="aside" variant="outlined" sx={{ alignSelf: 'start' }}>{details}</Paper>}
  </Box>;
}
