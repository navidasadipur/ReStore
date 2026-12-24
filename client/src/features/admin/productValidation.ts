import * as yup from 'yup';

const required = 'این فیلد الزامی است.';
const integer = 'عدد صحیح وارد کنید.';
const text = yup.string().trim().required(required);

export const validationSchema = yup.object({
  name: text,
  brand: text,
  type: text,
  price: yup.number().typeError(integer).integer(integer).required(required).min(100, 'حداقل قیمت ۱۰۰ ریال است.'),
  quantityInStock: yup.number().when('$editing', {
    is: true,
    then: schema => schema.strip(),
    otherwise: schema => schema.typeError(integer).required(required).integer(integer)
      .min(0, 'موجودی نمی‌تواند منفی باشد.').max(200, 'حداکثر موجودی ۲۰۰ عدد است.'),
  }),
  description: text,
  file: yup.mixed().when('$hasImage', {
    is: false,
    then: schema => schema.required('تصویر محصول را انتخاب کنید.'),
  }),
});
