import { defaultRules } from '@myschool/shared';
import { describe, expect, it } from 'vitest';
import { applyEngineEvent, createSession } from '../engine.js';
import { evaluateBuzzPress } from '../buzz-arbiter.js';
import { lobbySession, player, teamA, teamB } from './fixtures.js';

function runningRound() {
  return applyEngineEvent(
    applyEngineEvent(lobbySession(), {
      type: 'SETUP_PARTICIPANTS',
      teams: [teamA, teamB],
      participants: [player('p1', teamA.id), player('p2', teamB.id)],
    }),
    { type: 'ROUND_START', now: 1000 },
  );
}

describe('réouverture après mauvaise réponse', () => {
  it('réouvre la manche et pénalise le joueur fautif', () => {
    const rules = defaultRules('reopen_after_wrong');
    let state = createWithRules(rules);
    state = applyEngineEvent(state, { type: 'ROUND_START', now: 1000 });
    state = applyEngineEvent(state, {
      type: 'BUZZ_PRESS',
      participantId: 'p1',
      attemptId: 'a1',
      serverReceivedAt: 1100,
    });

    state = applyEngineEvent(state, {
      type: 'HOST_VALIDATE_ANSWER',
      correct: false,
      now: 2000,
    });

    expect(state.currentRound?.phase).toBe('open');
    expect(state.currentRound?.buzzAttempts).toHaveLength(0);
    expect(state.participants.p1.buzzerState).toBe('penalized');
    expect(state.participants.p1.penalizedUntil).toBe(2000 + rules.wrongAnswerPenaltySeconds * 1000);
    expect(state.participants.p2.buzzerState).toBe('eligible');
  });

  it('refuse le rebuzz du joueur pénalisé', () => {
    const rules = defaultRules('reopen_after_wrong');
    let state = createWithRules(rules);
    state = applyEngineEvent(state, { type: 'ROUND_START', now: 1000 });
    state = applyEngineEvent(state, {
      type: 'BUZZ_PRESS',
      participantId: 'p1',
      attemptId: 'a1',
      serverReceivedAt: 1100,
    });
    state = applyEngineEvent(state, {
      type: 'HOST_VALIDATE_ANSWER',
      correct: false,
      now: 2000,
    });

    const decision = evaluateBuzzPress(
      state.currentRound!,
      state.participants.p1,
      rules,
      {
        attemptId: 'a2',
        participantId: 'p1',
        teamId: teamA.id,
        serverReceivedAt: 2500,
      },
    );

    expect(decision.accepted).toBe(false);
    expect(decision.attempt.rejectReason).toBe('penalty');
  });

  it('permet à un autre joueur de gagner après réouverture', () => {
    const rules = defaultRules('reopen_after_wrong');
    let state = createWithRules(rules);
    state = applyEngineEvent(state, { type: 'ROUND_START', now: 1000 });
    state = applyEngineEvent(state, {
      type: 'BUZZ_PRESS',
      participantId: 'p1',
      attemptId: 'a1',
      serverReceivedAt: 1100,
    });
    state = applyEngineEvent(state, {
      type: 'HOST_VALIDATE_ANSWER',
      correct: false,
      now: 2000,
    });
    state = applyEngineEvent(state, {
      type: 'BUZZ_PRESS',
      participantId: 'p2',
      attemptId: 'a2',
      serverReceivedAt: 3000,
    });

    expect(state.currentRound?.phase).toBe('buzzed');
    expect(state.currentRound?.winnerParticipantId).toBe('p2');
  });

  it('attribue les points à la bonne équipe', () => {
    let state = runningRound();
    state = applyEngineEvent(
      applyEngineEvent(state, {
        type: 'BUZZ_PRESS',
        participantId: 'p1',
        attemptId: 'a1',
        serverReceivedAt: 1100,
      }),
      { type: 'HOST_VALIDATE_ANSWER', correct: true, now: 2000 },
    );

    expect(state.teams[teamA.id].score).toBe(1);
    expect(state.scoreLedger).toHaveLength(1);
    expect(state.currentRound?.phase).toBe('scored');
  });
});

function createWithRules(rules: ReturnType<typeof defaultRules>) {
  return applyEngineEvent(
    applyEngineEvent(createSessionWithRules(rules), {
      type: 'SETUP_PARTICIPANTS',
      teams: [teamA, teamB],
      participants: [player('p1', teamA.id), player('p2', teamB.id)],
    }),
    { type: 'SESSION_START' },
  );
}

function createSessionWithRules(rules: ReturnType<typeof defaultRules>) {
  return createSession({ sessionId: 'sess-1', rules });
}
