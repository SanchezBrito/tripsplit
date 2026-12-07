import { z } from 'zod';

import { SUPPORTED_CURRENCIES } from '@/lib/currencies';
import { parseAmountInput } from '@/lib/money';

import {
  BUDGET_CATEGORIES,
  TRIP_COVERS,
  type BudgetBlock,
  type MemberRole,
  type TripSummary,
} from './types';

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const destinationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  countryCode: z.string().regex(/^[A-Z]{2}$/),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const tripFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: 'trips.errors.nameRequired' })
      .max(80, { error: 'trips.errors.nameTooLong' }),
    destination: destinationSchema.nullable(),
    startDate: isoDay.nullable(),
    endDate: isoDay.nullable(),
    currency: z.enum(SUPPORTED_CURRENCIES),
    cover: z.enum(TRIP_COVERS),
  })
  .superRefine((value, ctx) => {
    if (!value.destination) {
      ctx.addIssue({
        code: 'custom',
        path: ['destination'],
        message: 'trips.errors.destinationRequired',
      });
    }
    if (!value.startDate || !value.endDate) {
      ctx.addIssue({ code: 'custom', path: ['dates'], message: 'trips.errors.datesRequired' });
    } else if (value.endDate < value.startDate) {
      ctx.addIssue({ code: 'custom', path: ['dates'], message: 'trips.errors.datesOrder' });
    }
  })
  .transform((value) => ({
    ...value,
    destination: value.destination!,
    startDate: value.startDate!,
    endDate: value.endDate!,
  }));

export type TripFormInput = z.input<typeof tripFormSchema>;
export type TripFormValues = z.output<typeof tripFormSchema>;

export function blockFormSchema(currency: string) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, { error: 'blocks.errors.nameRequired' })
      .max(40, { error: 'blocks.errors.nameTooLong' }),
    category: z.enum(BUDGET_CATEGORIES),
    amount: z.string().transform((text, ctx) => {
      const minor = parseAmountInput(text, currency);
      if (minor === null || minor > 100_000_000_000) {
        ctx.addIssue({ code: 'custom', message: 'blocks.errors.amountInvalid' });
        return z.NEVER;
      }
      return minor;
    }),
  });
}

export type BlockFormValues = z.output<ReturnType<typeof blockFormSchema>>;

export function extractInviteCode(text: string): string {
  const inMessage = text.match(/\b[0-9A-Fa-f]{10}\b/g);
  const code = inMessage?.at(-1) ?? text.replace(/\s/g, '');
  return code.toUpperCase();
}

export const inviteCodeSchema = z
  .string()
  .transform(extractInviteCode)
  .pipe(z.string().regex(/^[0-9A-F]{10}$/, { error: 'join.errors.invalidFormat' }));

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    result[field] ??= issue.message;
  }
  return result;
}

export const tripRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  destination_name: z.string(),
  country_code: z.string(),
  lat: z.number(),
  lng: z.number(),
  start_date: z.string(),
  end_date: z.string(),
  currency: z.string(),
  cover: z.enum(TRIP_COVERS).catch('route'),
  invite_code: z.string(),
  completed_at: z.string().nullable().catch(null),
  created_at: z.string().catch(''),
  cover_photo_path: z.string().nullable().catch(null),
  trip_members: z.array(
    z.object({
      user_id: z.string(),
      role: z.enum(['owner', 'member']),
      profiles: z
        .object({
          display_name: z.string(),
          guest_trip_id: z.string().nullable().optional().catch(null),
          paypal_username: z
            .string()
            .regex(/^[A-Za-z0-9]{1,20}$/)
            .nullable()
            .optional()
            .catch(null),
        })
        .nullable(),
    }),
  ),
  budget_blocks: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      category: z.enum(BUDGET_CATEGORIES).catch('other'),
      amount_minor: z.number(),
      position: z.number(),
    }),
  ),
  expenses: z.array(
    z.object({
      trip_amount_minor: z.number(),
      block_id: z.string().nullable(),
      kind: z.enum(['expense', 'settlement']).catch('expense'),
    }),
  ),
});

export type TripRow = z.infer<typeof tripRowSchema>;

export const TRIP_SELECT = `
  id, name, destination_name, country_code, lat, lng, start_date, end_date,
  currency, cover, invite_code, completed_at, cover_photo_path, created_at,
  trip_members ( user_id, role, profiles ( display_name, guest_trip_id, paypal_username ) ),
  budget_blocks ( id, name, category, amount_minor, position ),
  expenses ( trip_amount_minor, block_id, kind )
`;

export function toTripSummary(row: TripRow, myUserId: string): TripSummary {
  const spentByBlock = new Map<string, number>();
  for (const expense of row.expenses) {
    if (expense.block_id) {
      spentByBlock.set(
        expense.block_id,
        (spentByBlock.get(expense.block_id) ?? 0) + expense.trip_amount_minor,
      );
    }
  }

  const blocks: BudgetBlock[] = row.budget_blocks
    .map((block) => ({
      id: block.id,
      name: block.name,
      category: block.category,
      amountMinor: block.amount_minor,
      spentMinor: spentByBlock.get(block.id) ?? 0,
      position: block.position,
    }))
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name));

  const rank = (member: { role: MemberRole; isGuest: boolean }) =>
    member.role === 'owner' ? 0 : member.isGuest ? 2 : 1;
  const members = row.trip_members
    .map((member) => ({
      id: member.user_id,
      name: member.profiles?.display_name ?? '',
      role: member.role as MemberRole,
      isGuest: Boolean(member.profiles?.guest_trip_id),
      paypal: member.profiles?.paypal_username ?? null,
    }))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));

  return {
    id: row.id,
    name: row.name,
    destinationName: row.destination_name,
    countryCode: row.country_code,
    lat: row.lat,
    lng: row.lng,
    startDate: row.start_date,
    endDate: row.end_date,
    currency: row.currency,
    cover: row.cover,
    budgetMinor: blocks.reduce((sum, block) => sum + block.amountMinor, 0),
    spentMinor: row.expenses
      .filter((expense) => expense.kind === 'expense')
      .reduce((sum, expense) => sum + expense.trip_amount_minor, 0),
    members,
    blocks,
    myRole: members.find((member) => member.id === myUserId)?.role ?? 'member',
    inviteCode: row.invite_code,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    coverPhotoPath: row.cover_photo_path,
  };
}
