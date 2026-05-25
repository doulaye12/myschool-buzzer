import type {
  BuzzAttempt,
  BuzzRejectReason,
  GameRules,
  ParticipantState,
  RoundPhase,
  RoundState,
} from '@myschool/shared';

export interface BuzzPressInput {
  attemptId: string;
  participantId: string;
  teamId: string | null;
  serverReceivedAt: number;
}

export interface BuzzDecision {
  attempt: BuzzAttempt;
  accepted: boolean;
}

function teamBuzzCount(round: RoundState, teamId: string): number {
  return round.buzzAttempts.filter(
    (a) => a.teamId === teamId && a.status === 'accepted',
  ).length;
}

function hasAcceptedBuzz(round: RoundState): boolean {
  return round.buzzAttempts.some((a) => a.status === 'accepted' && a.rank === 1);
}

export function evaluateBuzzPress(
  round: RoundState,
  participant: ParticipantState,
  rules: GameRules,
  input: BuzzPressInput,
): BuzzDecision {
  const base: BuzzAttempt = {
    id: input.attemptId,
    participantId: input.participantId,
    teamId: input.teamId,
    serverReceivedAt: input.serverReceivedAt,
    rank: null,
    status: 'rejected',
    rejectReason: null,
  };

  const reject = (reason: BuzzRejectReason): BuzzDecision => ({
    accepted: false,
    attempt: { ...base, rejectReason: reason },
  });

  if (participant.buzzerState === 'locked' || participant.buzzerState === 'penalized') {
    return reject(participant.buzzerState === 'penalized' ? 'penalty' : 'locked');
  }

  if (
    participant.penalizedUntil !== null &&
    input.serverReceivedAt < participant.penalizedUntil
  ) {
    return reject('penalty');
  }

  if (rules.mode === 'captain_only' && participant.role !== 'captain') {
    return reject('not_captain');
  }

  if (
    rules.maxBuzzesPerTeamPerRound > 0 &&
    input.teamId &&
    teamBuzzCount(round, input.teamId) >= rules.maxBuzzesPerTeamPerRound
  ) {
    return reject('team_already_buzzed');
  }

  if (round.phase !== 'open') {
    return reject('round_not_open');
  }

  if (hasAcceptedBuzz(round) && rules.mode === 'speed_buzz') {
    return reject('locked');
  }

  const acceptedCount = round.buzzAttempts.filter((a) => a.status === 'accepted').length;

  return {
    accepted: true,
    attempt: {
      ...base,
      status: 'accepted',
      rank: acceptedCount + 1,
      rejectReason: null,
    },
  };
}

export function sortBuzzAttemptsByServerTime(attempts: BuzzAttempt[]): BuzzAttempt[] {
  const accepted = attempts
    .filter((a) => a.status === 'accepted')
    .sort((a, b) => a.serverReceivedAt - b.serverReceivedAt);

  return accepted.map((attempt, index) => ({
    ...attempt,
    rank: index + 1,
  }));
}

export function winningAttempt(round: RoundState): BuzzAttempt | null {
  const sorted = sortBuzzAttemptsByServerTime(round.buzzAttempts);
  return sorted.find((a) => a.rank === 1) ?? null;
}

export function nextOpenPhaseAfterWrong(rules: GameRules): RoundPhase {
  return rules.allowRebuzzAfterWrong || rules.mode === 'reopen_after_wrong' || rules.mode === 'steal'
    ? 'open'
    : 'closed';
}
