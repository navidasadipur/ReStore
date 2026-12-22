import { ReactNode, useState } from 'react';
import { Add, ArchiveOutlined, EditOutlined, Inventory2Outlined, PersonOutline,
  Search, StorefrontOutlined, Terrain, UnarchiveOutlined } from '@mui/icons-material';
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, LinearProgress, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableHead,
  TableRow, TextField, Tooltip, Typography } from '@mui/material';
import { PaginatedResponse } from '../../app/models/pagination';
import { Product } from '../../app/models/product';
import { categoryDisplay } from '../catalog/categoryLabels';
import ProductPagination from '../catalog/ProductPagination';
import StorefrontImage from '../catalog/StorefrontImage';
import StockDialog from './StockDialog';

interface Filters {
  search: string;
  type: string;
  status: string;
  page: number;
  size: number;
}

interface Props {
  filters: Filters;
  types: string[];
  page?: PaginatedResponse<Product[]>;
  busy: boolean;
  failed: boolean;
  error: string;
  notice: string;
  children?: ReactNode;
  onRetry: () => void;
  onFilter: (changes: Partial<Filters>) => void;
  onCreate: () => void;
  onEdit: (id: number) => void;
  onStock: (id: number, delta: number, version: number) => Promise<void>;
  onArchive: (id: number) => void;
}

const digits = new Intl.NumberFormat('fa-IR');
const accent = '#bd4806';

export default function InventoryView(props: Props) {
  const { filters, page, onFilter, busy } = props;
  const [target, setTarget] = useState<Product>();
  const [stockTarget, setStockTarget] = useState<Product>();
  const [search, setSearch] = useState(filters.search);
  const archived = filters.status === 'archived';
  const action = archived ? 'فعال‌سازی' : 'بایگانی';
  const types = Array.from(new Set([...props.types, filters.type].filter(Boolean)));

  return <Box dir="rtl" sx={{ display: 'grid', gridTemplateColumns: { md: '230px minmax(0, 1fr)' }, minHeight: '100vh', alignContent: { xs: 'start', md: 'stretch' } }}>
    <Stack component="aside" direction={{ xs: 'row', md: 'column' }} sx={{ bgcolor: 'background.paper',
      p: 2, gap: 1, alignItems: { xs: 'center', md: 'stretch' }, borderInlineEnd: 1, borderColor: 'divider' }}>
      <Stack direction="row" alignItems="center" justifyContent="center" dir="ltr" sx={{ py: { md: 3 } }}>
        <Terrain sx={{ fontSize: 36, color: accent }} />
        <Typography variant="h5" fontWeight={900}>ReStore</Typography>
      </Stack>
      <Stack direction="row" alignItems="center" sx={{ display: { xs: 'none', md: 'flex' }, gap: 1.5,
        p: 1.5, borderRadius: 1, bgcolor: '#ffeadb', color: '#963700', fontWeight: 700 }}>
        <Inventory2Outlined /> محصولات
      </Stack>
      <Button href="/" color="inherit" startIcon={<StorefrontOutlined />}
        sx={{ justifyContent: 'start', marginInlineStart: { xs: 'auto', md: 0 } }}>بازگشت به فروشگاه</Button>
      <Stack direction="row" sx={{ display: { xs: 'none', md: 'flex' }, gap: 1, mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider' }}>
        <PersonOutline /> مدیر فروشگاه
      </Stack>
    </Stack>
    <Box sx={{ minWidth: 0, p: { xs: 1.5, sm: 3, lg: 5 } }}>
      {props.children || <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h4" component="h1">محصولات</Typography>
          <Button variant="contained" size="large" startIcon={<Add />} disabled={busy} onClick={props.onCreate}
            sx={{ bgcolor: accent, color: 'white', '&:hover': { bgcolor: '#973600' } }}>افزودن محصول</Button>
        </Stack>
        <Box component="form" onSubmit={event => { event.preventDefault(); onFilter({ search }); }}
          sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: '2fr 1fr 1fr' } }}>
          <TextField size="small" placeholder="جستجوی محصول" value={search} inputProps={{ 'aria-label': 'جستجوی محصول' }}
            sx={{ gridColumn: { xs: 'span 2', sm: 'auto' }, bgcolor: 'background.paper' }}
            onChange={event => {
              setSearch(event.target.value);
              if (!event.target.value) onFilter({ search: '' });
            }}
            InputProps={{ endAdornment: <InputAdornment position="end">
              <IconButton type="submit" aria-label="جستجو"><Search /></IconButton>
            </InputAdornment> }} />
          <TextField select size="small" label="دسته‌بندی" value={filters.type} sx={{ bgcolor: 'background.paper' }}
            onChange={event => onFilter({ type: event.target.value })}>
            <MenuItem value="">همه دسته‌ها</MenuItem>
            {types.map(type => <MenuItem key={type} value={type}>{categoryDisplay(type).label}</MenuItem>)}
          </TextField>
          <TextField select size="small" label="وضعیت" value={filters.status} sx={{ bgcolor: 'background.paper' }}
            onChange={event => onFilter({ status: event.target.value })}>
            <MenuItem value="active">فعال</MenuItem>
            <MenuItem value="empty">ناموجود</MenuItem>
            <MenuItem value="archived">بایگانی</MenuItem>
          </TextField>
        </Box>
        {props.error && <Alert severity="error">{props.error}</Alert>}
        {props.notice && <Alert severity="success">{props.notice}</Alert>}
        {props.failed ? <Alert severity="error" action={<Button onClick={props.onRetry}>تلاش دوباره</Button>}>دریافت محصولات ناموفق بود.</Alert>
          : !page ? <LinearProgress /> : !page.items.length ? <Paper variant="outlined" sx={{ p: 4 }}>محصولی پیدا نشد.</Paper>
          : <Box>
            <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
              <Table aria-label="محصولات" sx={{
                '& td, & th': { px: { xs: 1, sm: 2 }, py: 2 },
                '& thead th': { fontWeight: 750 },
                '& tbody tr:last-child > *': { borderBottom: 0 },
                '@media (max-width: 899px)': {
                  '& thead': { display: 'none' },
                  '& tbody, &': { display: 'block' },
                  '& tr': { display: 'flex', flexWrap: 'wrap', alignItems: 'center', p: 1, borderBottom: 1, borderColor: 'divider' },
                  '& td, & th': { border: 0, py: 0.75 },
                  '& th': { width: '100%' },
                  '& td:last-child': { marginInlineStart: 'auto' },
                },
              }}>
                <TableHead><TableRow>
                  {['محصول', 'دسته‌بندی', 'قیمت (ریال)', 'موجودی', 'وضعیت', 'عملیات'].map(title =>
                    <TableCell key={title}>{title}</TableCell>)}
                </TableRow></TableHead>
                <TableBody>{page.items.map(product => {
                  const empty = product.quantityInStock === 0;
                  return <TableRow hover key={product.id}>
                    <TableCell component="th" scope="row">
                      <Stack direction="row" alignItems="center" gap={1.5}>
                        <Box sx={{ width: 62, flexShrink: 0 }}><StorefrontImage ratio="1" src={product.pictureUrl} alt="" /></Box>
                        <Box sx={{ overflowWrap: 'anywhere' }}>
                          <Typography fontWeight={650}>{product.name}</Typography>
                          <Typography variant="body2" color="text.secondary">{product.brand}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{categoryDisplay(product.type ?? '').label}</TableCell>
                    <TableCell>{digits.format(product.price)}<Box component="span" sx={{ display: { md: 'none' } }}> ریال</Box></TableCell>
                    <TableCell>{digits.format(product.quantityInStock ?? 0)}<Box component="span" sx={{ display: { md: 'none' } }}> عدد</Box></TableCell>
                    <TableCell><Chip size="small" label={archived ? 'بایگانی' : empty ? 'ناموجود' : 'فعال'}
                      sx={archived ? {} : { bgcolor: empty ? '#ffeadb' : '#ddf4df', color: empty ? '#963700' : '#176133' }} /></TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {!archived && <Button size="small" variant="outlined" disabled={busy || product.stockVersion == null}
                        onClick={() => setStockTarget(product)}>تغییر موجودی</Button>}
                      {!archived && <Tooltip title="ویرایش"><IconButton disabled={busy} aria-label={'ویرایش ' + product.name}
                        onClick={() => props.onEdit(product.id)}><EditOutlined /></IconButton></Tooltip>}
                      <Tooltip title={action}><IconButton disabled={busy} aria-label={action + ' ' + product.name}
                        onClick={() => setTarget(product)}>{archived ? <UnarchiveOutlined /> : <ArchiveOutlined />}</IconButton></Tooltip>
                    </TableCell>
                  </TableRow>;
                })}</TableBody>
              </Table>
            </Paper>
            <ProductPagination metaData={page.metaData} onPage={page => onFilter({ page })} onPageSize={size => onFilter({ size })} />
          </Box>}
      </Stack>}
    </Box>
    {stockTarget && <StockDialog product={stockTarget} busy={busy} onClose={() => setStockTarget(undefined)}
      onSubmit={async delta => {
        if (stockTarget.stockVersion == null) return;
        await props.onStock(stockTarget.id, delta, stockTarget.stockVersion);
        setStockTarget(undefined);
      }} />}
    <Dialog open={!!target} onClose={() => setTarget(undefined)} aria-labelledby="archive-title">
      <DialogTitle id="archive-title">{action} محصول</DialogTitle>
      <DialogContent>«{target?.name}» {archived ? 'دوباره در فروشگاه نمایش داده شود؟' : 'از فروشگاه پنهان شود؟ سفارش‌های قبلی حفظ می‌شوند.'}</DialogContent>
      <DialogActions>
        <Button onClick={() => setTarget(undefined)}>انصراف</Button>
        <Button variant="contained" onClick={() => {
          if (target) props.onArchive(target.id);
          setTarget(undefined);
        }}>{action}</Button>
      </DialogActions>
    </Dialog>
  </Box>;
}
