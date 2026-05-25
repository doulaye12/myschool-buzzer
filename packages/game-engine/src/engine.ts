import type {
  CreateSessionInput,
  GameEngineEvent,
  GameSessionState,
  ParticipantState,
  RoundState,
  ScoreLedgerEntry,
} from '@myschool/shared';
import {
  evaluateBuzzPress,
  nextOpenPhaseAfterWrong,
  winningAttempt,
} from './buzz-arbiter.js';

function ledgerId(): string {
  return `ledger_${crypto.randomUUID()}`;
}

function roundId(): string {
  return `round_${crypto.randomUUID()}`;
}

export function createSession(input: CreateSessionInput): GameSessionState {
  return {
    sessionId: input.sessionId,
    status: 'lobby',
    rules: input.rules,
    teams: {},
    participants: {},
    currentRound: null,
    scoreLedger: [],
    roundsCompleted: 0,
  };
}

function setParticipantEligibility(participants: Record<string, ParticipantState>): Record<string, ParticipantState> {
  const next: Record<string, ParticipantState> = {};
  for (const [id, p] of Object.entries(participants)) {
    const penalized =
      p.penalizedUntil !== null && p.penalizedUntil > Date.now() ? 'penalized' : 'eligible';
    next[id] = {
      ...p,
      buzzerState: penalized === 'penalized' ? 'penalized' : 'eligible',
    };
  }
  return next;
}

function applyScore(
  state: GameSessionState,
  entry: Omit<ScoreLedgerEntry, 'id' | 'createdAt'>,
): GameSessionState {
  const full: ScoreLedgerEntry = {
    ...entry,
    id: ledgerId(),
    createdAt: Date.now(),
  };

  const teams = { ...state.teams };
  const participants = { ...state.participants };

  if (entry.targetType === 'team' && teams[entry.targetId]) {
    teams[entry.targetId] = {
      ...teams[entry.targetId],
      score: teams[entry.targetId].score + entry.delta,
    };
  }

  if (entry.targetType === 'participant' && participants[entry.targetId]) {
    participants[entry.targetId] = {
      ...participants[entry.targetId],
    };
  }

  return {
    ...state,
    teams,
    participants,
    scoreLedger: [...state.scoreLedger, full],
  };
}

function startRound(state: GameSessionState, now: number): GameSessionState {
  const index = state.roundsCompleted + 1;
  const round: RoundState = {
    id: roundId(),
    index,
    phase: 'open',
    buzzAttempts: [],
    winnerParticipantId: null,
    openedAt: now,
    buzzDeadlineAt: now + state.rules.buzzWindowSeconds * 1000,
  };

  return {
    ...state,
    status: 'running',
    currentRound: round,
    participants: setParticipantEligibility(
      Object.fromEntries(
        Object.entries(state.participants).map(([id, p]) => [
          id,
          { ...p, buzzerState: 'eligible', penalizedUntil: null },
        ]),
      ),
    ),
  };
}

export function applyEngineEvent(
  state: GameSessionState,
  event: GameEngineEvent,
): GameSessionState {
  switch (event.type) {
    case 'SETUP_PARTICIPANTS': {
      const teams = Object.fromEntries(event.teams.map((t) => [t.id, t]));
      const participants = Object.fromEntries(event.participants.map((p) => [p.id, p]));
      return { ...state, teams, participants };
    }

    case 'PARTICIPANT_JOIN': {
      const p = event.participant;
      return {
        ...state,
        participants: { ...state.participants, [p.id]: p },
      };
    }

    case 'SESSION_START':
      return { ...state, status: 'running' };

    case 'ROUND_START':
      return startRound(state, event.now);

    case 'BUZZ_PRESS': {
      const round = state.currentRound;
      const participant = state.participants[event.participantId];
      if (!round || !participant) return state;

      const teamId = participant.teamId;
      const decision = evaluateBuzzPress(round, participant, state.rules, {
        attemptId: event.attemptId,
        participantId: event.participantId,
        teamId,
        serverReceivedAt: event.serverReceivedAt,
      });

      const buzzAttempts = [...round.buzzAttempts, decision.attempt];
      let nextRound: RoundState = { ...round, buzzAttempts };
      let participants = { ...state.participants };

      if (decision.accepted && decision.attempt.rank === 1) {
        nextRound = {
          ...nextRound,
          phase: 'buzzed',
          winnerParticipantId: event.participantId,
        };
        participants[event.participantId] = {
          ...participant,
          buzzerState: 'buzzed',
        };
        for (const [id, p] of Object.entries(participants)) {
          if (id !== event.participantId && p.buzzerState === 'eligible') {
            participants[id] = { ...p, buzzerState: 'locked' };
          }
        }
      }

      return { ...state, currentRound: nextRound, participants };
    }

    case 'HOST_VALIDATE_ANSWER': {
      const round = state.currentRound;
      const winner = round ? winningAttempt(round) : null;
      if (!round || !winner) return state;

      const participant = state.participants[winner.participantId];
      const teamId = participant?.teamId;
      if (!participant) return state;

      if (event.correct) {
        let next = applyScore(state, {
          roundId: round.id,
          targetType: 'team',
          targetId: teamId ?? participant.id,
          delta: state.rules.pointsCorrect,
          reason: 'correct',
        });
        const scoredRound: RoundState = { ...round, phase: 'scored', winnerParticipantId: winner.participantId };
        return {
          ...next,
          currentRound: scoredRound,
          roundsCompleted: next.roundsCompleted + 1,
        };
      }

      const penaltyUntil = event.now + state.rules.wrongAnswerPenaltySeconds * 1000;
      let participants: Record<string, ParticipantState> = {
        ...state.participants,
        [winner.participantId]: {
          ...participant,
          buzzerState: 'penalized',
          penalizedUntil: penaltyUntil,
        },
      };

      for (const [id, p] of Object.entries(participants)) {
        if (id !== winner.participantId && p.buzzerState === 'locked') {
          participants[id] = { ...p, buzzerState: 'eligible' };
        }
      }

      let scoreState = state;
      if (state.rules.negativePointsOnWrong && teamId && state.teams[teamId]) {
        scoreState = applyScore(state, {
          roundId: round.id,
          targetType: 'team',
          targetId: teamId,
          delta: state.rules.pointsWrong,
          reason: 'wrong',
        });
      }

      const phase = nextOpenPhaseAfterWrong(state.rules);
      const reopenedRound: RoundState = {
        ...round,
        phase,
        winnerParticipantId: phase === 'open' ? null : winner.participantId,
        buzzAttempts: phase === 'open' ? [] : round.buzzAttempts,
      };

      return {
        ...scoreState,
        currentRound: reopenedRound,
        participants,
      };
    }

    case 'ROUND_LOCK': {
      const round = state.currentRound;
      if (!round) return state;
      return {
        ...state,
        currentRound: { ...round, phase: 'closed' },
      };
    }

    case 'ROUND_NEXT':
      return {
        ...startRound(state, event.now),
        roundsCompleted: state.roundsCompleted,
      };

    case 'SESSION_FINISH':
      return { ...state, status: 'finished', currentRound: null };

    default:
      return state;
  }
}
