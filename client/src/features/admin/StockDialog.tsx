import { useState } from 'react';
import { Add, ArrowDownward, ArrowUpward, Close, Remove } from '@mui/icons-material';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Product } from '../../app/models/product';
import StorefrontImage from '../catalog/StorefrontImage';

interface Props {
  product: Product;
  busy: boolean;
  onClose: () => void;
  onSubmit: (delta: number) => Promise<void>;
}

const digits = new Intl.NumberFormat('fa-IR');

export default function StockDialog({ product, busy, onClose, onSubmit }: Props) {
  const current = product.quantityInStock ?? 0;
  const [direction, setDirection] = useState(current === 200 ? -1 : 1);
  const [amount, setAmount] = useState('1');
  const quantity = Number(amount);
  const next = current + direction * quantity;
  const valid = Number.isInteger(quantity) && quantity > 0 && next >= 0 && next <= 200;

  return <Dialog open fullWidth maxWidth="xs" onClose={busy ? undefined : onClose} aria-labelledby="stock-title">
    <Box component="form" onSubmit={event => {
      event.preventDefault();
      if (valid && !busy) onSubmit(direction * quantity);
    }}>
      <DialogTitle id="stock-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        تغییر موجودی
        <IconButton aria-label="بستن" disabled={busy} onClick={onClose}><Close /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          <Stack direction="row" alignItems="center" gap={2} sx={{ pb: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Box width={88}><StorefrontImage ratio="1" src={product.pictureUrl} alt="" /></Box>
            <Box>
              <Typography variant="h6">{product.name}</Typography>
              <Typography color="text.secondary">موجودی فعلی: {digits.format(current)} عدد</Typography>
            </Box>
          </Stack>
          <ToggleButtonGroup fullWidth exclusive disabled={busy} value={direction} aria-label="نوع تغییر"
            onChange={(_, value) => { if (value !== null) setDirection(value); }}
            sx={{ '& .Mui-selected': { color: '#a53c00', bgcolor: '#fff1e5', borderColor: '#cf5000' } }}>
            <ToggleButton value={1} disabled={current >= 200}><ArrowUpward />افزایش</ToggleButton>
            <ToggleButton value={-1} disabled={!current}><ArrowDownward />کاهش</ToggleButton>
          </ToggleButtonGroup>
          <Stack direction="row" alignItems="center" justifyContent="center" gap={1}>
            <IconButton disabled={busy || quantity >= 200} aria-label="یک عدد بیشتر"
              onClick={() => setAmount(String(quantity + 1))}><Add /></IconButton>
            <TextField label="مقدار تغییر" size="small" disabled={busy} value={amount}
              inputProps={{ inputMode: 'numeric', style: { textAlign: 'center' } }}
              onChange={event => {
                const value = event.target.value.replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776));
                if (/^\d{0,3}$/.test(value)) setAmount(value);
              }} sx={{ width: 126 }} />
            <IconButton disabled={busy || quantity <= 1} aria-label="یک عدد کمتر"
              onClick={() => setAmount(String(quantity - 1))}><Remove /></IconButton>
          </Stack>
          <Typography role="status" sx={{ bgcolor: '#fff1e5', color: '#943600', p: 2, borderRadius: 1, fontWeight: 700 }}>
            {valid ? `موجودی جدید: ${digits.format(next)} عدد` : 'تعداد باید مثبت و موجودی نهایی بین ۰ و ۲۰۰ باشد.'}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button type="submit" variant="contained" disabled={!valid || busy} sx={{ bgcolor: '#bd4806', color: 'white' }}>
          ثبت تغییرات
        </Button>
        <Button disabled={busy} onClick={onClose}>انصراف</Button>
      </DialogActions>
    </Box>
  </Dialog>;
}
