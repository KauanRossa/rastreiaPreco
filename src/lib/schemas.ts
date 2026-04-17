import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Nome muito curto"),
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export const addProductSchema = z.object({
  url: z.string().url("URL inválida").refine(
    (url) =>
      url.includes("amazon.com.br") ||
      url.includes("mercadolivre.com") ||
      url.includes("mercadolibre.com"),
    "URL deve ser da Amazon ou Mercado Livre"
  ),
});

export const createAlertSchema = z.object({
  productId: z.string().cuid("ID inválido"),
  targetPrice: z.coerce.number().positive("Preço deve ser positivo"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AddProductInput = z.infer<typeof addProductSchema>;
export type CreateAlertInput = z.infer<typeof createAlertSchema>;
