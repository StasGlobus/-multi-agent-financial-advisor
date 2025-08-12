import { z } from 'zod';

export const UserPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).default('light'),
  currency: z.enum(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).default('USD'),
  notifications: z.object({
    email: z.boolean().default(true),
    push: z.boolean().default(true),
    priceAlerts: z.boolean().default(true),
    portfolioUpdates: z.boolean().default(true),
  }),
  riskTolerance: z.enum(['conservative', 'moderate', 'aggressive']).default('moderate'),
  investmentGoals: z.array(z.enum([
    'retirement',
    'wealth_building',
    'income_generation',
    'capital_preservation',
    'speculation'
  ])).default(['wealth_building']),
});

export const UserSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.date().optional(),
  phone: z.string().optional(),
  address: z.object({
    street: z.string(),
    city: z.string(),
    state: z.string(),
    zipCode: z.string(),
    country: z.string().default('US'),
  }).optional(),
  preferences: UserPreferencesSchema,
  accountType: z.enum(['basic', 'premium', 'professional']).default('basic'),
  createdAt: z.date(),
  updatedAt: z.date(),
  lastLoginAt: z.date().optional(),
  isActive: z.boolean().default(true),
  verificationStatus: z.enum(['pending', 'verified', 'suspended']).default('pending'),
});

export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
export type User = z.infer<typeof UserSchema>;