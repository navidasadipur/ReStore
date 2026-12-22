import { Alert, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { UploadFile } from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { getFormErrors } from '../../app/api/contracts';
import { Product } from '../../app/models/product';
import { validationSchema } from './productValidation';
import StorefrontImage from '../catalog/StorefrontImage';

export interface ProductInput {
  name: string;
  type: string;
  brand: string;
  description: string;
  price: number;
  quantityInStock?: number;
  file?: File;
}

interface Props {
  product?: Product;
  types: string[];
  brands: string[];
  onSave: (data: ProductInput) => Promise<void>;
  cancelEdit: () => void;
}

export default function ProductForm({ product, types, brands, onSave, cancelEdit }: Props) {
  const { register, control, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm<ProductInput>({
    resolver: yupResolver(validationSchema),
    context: { editing: !!product, hasImage: !!product?.pictureUrl },
    defaultValues: product ? {
      name: product.name, description: product.description, brand: product.brand, type: product.type, price: product.price,
    } : { quantityInStock: 0 },
  });
  const file = watch('file');
  const [preview, setPreview] = useState('');
  const [failure, setFailure] = useState('');

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function submit(data: ProductInput) {
    setFailure('');
    try {
      await onSave(data);
    } catch (error) {
      const result = getFormErrors(error, ['name', 'brand', 'type', 'price', 'quantityInStock', 'description', 'file']);
      Object.entries(result.fieldErrors).forEach(([key, message]) => setError(key as keyof ProductInput, { message }));
      setFailure(result.message || 'ذخیره محصول انجام نشد.');
    }
  }

  function field(key: Exclude<keyof ProductInput, 'file'>) {
    const { ref, ...input } = register(key);
    return { ...input, inputRef: ref, error: !!errors[key], helperText: errors[key]?.message };
  }

  return <Stack component="form" noValidate onSubmit={handleSubmit(submit)} spacing={3}>
    <Typography variant="h4" component="h1">{product ? 'ویرایش محصول' : 'افزودن محصول'}</Typography>
    {failure && <Alert severity="error">{failure}</Alert>}
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 4 }, display: 'grid', gap: 3, gridTemplateColumns: { sm: '1fr 1fr' } }}>
      <TextField label="نام محصول" {...field('name')} sx={{ gridColumn: '1 / -1' }} />
      <TextField label="برند" {...field('brand')} inputProps={{ list: 'brands' }} />
      <datalist id="brands">{brands.map(value => <option key={value} value={value} />)}</datalist>
      <TextField label="دسته‌بندی" {...field('type')} inputProps={{ list: 'types' }} />
      <datalist id="types">{types.map(value => <option key={value} value={value} />)}</datalist>
      <TextField type="number" label="قیمت (ریال)" {...field('price')} />
      {product ? <TextField disabled label="موجودی فعلی" value={product.quantityInStock ?? 0} />
        : <TextField type="number" label="موجودی اولیه" {...field('quantityInStock')} />}
      <TextField label="توضیحات" {...field('description')} multiline rows={4} sx={{ gridColumn: '1 / -1' }} />
      <Stack direction="row" gap={2} alignItems="center" sx={{ gridColumn: '1 / -1' }}>
        <Box width={110}><StorefrontImage src={preview || product?.pictureUrl} ratio="1" alt="پیش‌نمایش محصول" /></Box>
        <Controller name="file" control={control} render={({ field }) => <Box>
          <Button component="label" variant="outlined" startIcon={<UploadFile />}>
            انتخاب تصویر
            <input hidden type="file" accept="image/*" onChange={event => {
              const selected = event.target.files?.[0];
              if (selected) field.onChange(selected);
            }} />
          </Button>
          {errors.file && <Typography color="error">{errors.file.message}</Typography>}
        </Box>} />
      </Stack>
    </Paper>
    <Stack direction="row" gap={2}>
      <LoadingButton type="submit" variant="contained" loading={isSubmitting} sx={{ bgcolor: '#bd4806', color: 'white' }}>
        ذخیره محصول
      </LoadingButton>
      <Button disabled={isSubmitting} onClick={cancelEdit}>انصراف</Button>
    </Stack>
  </Stack>;
}
