import { z } from 'zod';

export const gameModeSchema = z.enum([
  'speed_buzz',
  'reopen_after_wrong',
  'one_buzz_per_team',
  'captain_only',
  'risk_buzz',
  'steal',
]);

export const gameRulesSchema = z.object({
  mode: gameModeSchema,
  buzzWindowSeconds: z.number().int().min(5).max(120).default(30),
  allowRebuzzAfterWrong: z.boolean().default(true),
  wrongAnswerPenaltySeconds: z.number().int().min(0).max(60).default(5),
  maxBuzzesPerTeamPerRound: z.number().int().min(1).max(10).default(1),
  negativePointsOnWrong: z.boolean().default(false),
  pointsCorrect: z.number().int().min(0).default(1),
  pointsWrong: z.number().int().max(0).default(0),
  stealPointsOnCorrect: z.boolean().default(false),
});

export type GameRulesInput = z.input<typeof gameRulesSchema>;

export function defaultRules(mode: z.infer<typeof gameModeSchema> = 'speed_buzz') {
  return gameRulesSchema.parse({ mode });
}
