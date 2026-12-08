import { z } from 'zod';

export const registerSchema = z.strictObject({
  email: z.email('Некорректный email').max(255).transform((v) => v.toLowerCase()),
  name: z.string().trim().min(2, 'Имя должно содержать не менее 2 символов').max(100),
  password: z
    .string()
    .min(8, 'Пароль должен содержать не менее 8 символов')
    .max(72)
    .regex(/[A-Za-zА-Яа-я]/, 'Пароль должен содержать букву')
    .regex(/\d/, 'Пароль должен содержать цифру'),
});

export const loginSchema = z.strictObject({
  email: z.email('Некорректный email').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Пароль обязателен'),
});
