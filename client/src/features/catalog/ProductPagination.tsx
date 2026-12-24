import { MenuItem, Pagination, PaginationItem, Stack, TextField, useMediaQuery } from '@mui/material';
import { MetaData } from '../../app/models/pagination';
import { pageSizes } from './catalogLocation';

export interface ProductPaginationProps {
  metaData?: MetaData;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}

const labels = { first: 'صفحه اول', previous: 'صفحه قبلی', next: 'صفحه بعدی', last: 'صفحه آخر' };
const number = new Intl.NumberFormat('fa-IR');

export default function ProductPagination({ metaData, onPage, onPageSize }: ProductPaginationProps) {
  const compact = useMediaQuery('(max-width:599px)');
  if (!metaData?.totalCount) return null;

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="space-between"
      sx={{ gap: 2, pt: 2, flexWrap: 'wrap' }}>
      <TextField select size="small" label="تعداد در صفحه" value={metaData.pageSize}
        onChange={event => onPageSize(Number(event.target.value))} sx={{ minWidth: 140 }}>
        {pageSizes.map(size => <MenuItem key={size} value={size}>{number.format(size)}</MenuItem>)}
      </TextField>
      {metaData.totalPages > 1 && <Pagination
        aria-label="صفحه‌بندی محصولات" color="primary" showFirstButton showLastButton
        page={metaData.currentPage} count={metaData.totalPages} onChange={(_, page) => onPage(page)}
        size={compact ? 'small' : 'medium'} siblingCount={compact ? 1 : 0} boundaryCount={compact ? 0 : 1}
        renderItem={item => compact && item.type.endsWith('ellipsis') ? null : <PaginationItem {...item} />}
        getItemAriaLabel={(type, page) => type === 'page' ? 'صفحه ' + number.format(page) : labels[type]} />}
    </Stack>
  );
}
