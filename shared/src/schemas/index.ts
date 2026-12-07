import { z } from 'zod';

export const upiIdSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/, 'Enter a valid UPI ID (e.g. name@okaxis)');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  upiId: upiIdSchema.optional().or(z.literal('')),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const guestSessionSchema = z.object({
  name: z.string().trim().min(2, 'Display name must be at least 2 characters').max(60),
  upiId: upiIdSchema.optional().or(z.literal('')),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60).optional(),
  upiId: upiIdSchema.nullable().optional().or(z.literal('')),
});

export const createRoomSchema = z.object({
  restaurantId: z.string().min(1, 'Please select a restaurant'),
  feeSplitMode: z.enum(['PROPORTIONAL', 'EQUAL']).default('PROPORTIONAL'),
});

export const joinRoomSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,10}$/, 'Enter a valid 8-character room code'),
});

export const updateRoomSettingsSchema = z.object({
  feeSplitMode: z.enum(['PROPORTIONAL', 'EQUAL']).optional(),
  couponCode: z.string().trim().max(32).nullable().optional(),
});

export const customizationSelectionSchema = z.object({
  groupName: z.string().min(1),
  optionName: z.string().min(1),
});

export const addCartItemSchema = z.object({
  externalItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  customizations: z.array(customizationSelectionSchema).default([]),
  notes: z.string().trim().max(200).nullable().optional(),
  isShared: z.boolean().default(false),
  shares: z
    .array(
      z.object({
        participantId: z.string().min(1),
        weight: z.number().int().min(1).max(100),
      }),
    )
    .optional(),
  clientRequestId: z.string().min(1).max(128).optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(50).optional(),
  notes: z.string().trim().max(200).nullable().optional(),
  isShared: z.boolean().optional(),
  shares: z
    .array(
      z.object({
        participantId: z.string().min(1),
        weight: z.number().int().min(1).max(100),
      }),
    )
    .optional(),
});

export const claimSettlementSchema = z.object({
  upiRef: z.string().trim().max(64).optional().or(z.literal('')),
});

export const disputeSettlementSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});
