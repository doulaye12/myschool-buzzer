import { defaultRules } from '@myschool/shared';
import { describe, expect, it } from 'vitest';
import { applyEngineEvent } from '../engine.js';
import { evaluateBuzzPress, sortBuzzAttemptsByServerTime, winningAttempt } from '../buzz-arbiter.js';
import { lobbySession, player, teamA, teamB } from './fixtures.js';

function setupWithPlayers() {
  return applyEngineEvent(
    applyEngineEvent(lobbySession(), {
      type: 'SETUP_PARTICIPANTS',
      teams: [teamA, teamB],
      participants: [player('p1', teamA.id), player('p2', teamB.id)],
    }),
    { type: 'ROUND_START', now: 1000 },
  );
}

describe('arbitrage buzz', () => {
  it('accepte le premier buzz et verrouille la manche', () => {
    const afterFirst = applyEngineEvent(setupWithPlayers(), {
      type: 'BUZZ_PRESS',
      participantId: 'p1',
      attemptId: 'a1',
      serverReceivedAt: 1100,
    });

    expect(afterFirst.currentRound?.phase).toBe('buzzed');
    expect(afterFirst.currentRound?.winnerParticipantId).toBe('p1');
    expect(afterFirst.participants.p1.buzzerState).toBe('buzzed');
    expect(afterFirst.participants.p2.buzzerState).toBe('locked');

    const winner = winningAttempt(afterFirst.currentRound!);
    expect(winner?.participantId).toBe('p1');
    expect(winner?.rank).toBe(1);
  });

  it('rejette un second buzz en mode speed_buzz', () => {
    const open = setupWithPlayers();
    const round = open.currentRound!;

    const first = evaluateBuzzPress(round, open.participants.p1, open.rules, {
      attemptId: 'a1',
      participantId: 'p1',
      teamId: teamA.id,
      serverReceivedAt: 1100,
    });
    const roundAfterFirst = {
      ...round,
      buzzAttempts: [first.attempt],
      phase: 'buzzed' as const,
    };

    const second = evaluateBuzzPress(roundAfterFirst, open.participants.p2, open.rules, {
      attemptId: 'a2',
      participantId: 'p2',
      teamId: teamB.id,
      serverReceivedAt: 1105,
    });

    expect(first.accepted).toBe(true);
    expect(second.accepted).toBe(false);
    expect(second.attempt.rejectReason).toBe('round_not_open');
  });

  it('ordonne les tentatives acceptées par horodatage serveur', () => {
    const sorted = sortBuzzAttemptsByServerTime([
      {
        id: 'late',
        participantId: 'p1',
        teamId: teamA.id,
        serverReceivedAt: 2000,
        rank: 1,
        status: 'accepted',
        rejectReason: null,
      },
      {
        id: 'early',
        participantId: 'p2',
        teamId: teamB.id,
        serverReceivedAt: 1500,
        rank: 2,
        status: 'accepted',
        rejectReason: null,
      },
    ]);

    expect(sorted[0]?.participantId).toBe('p2');
    expect(sorted[0]?.rank).toBe(1);
    expect(sorted[1]?.rank).toBe(2);
  });

  it('applique one_buzz_per_team', () => {
    const rules = defaultRules('one_buzz_per_team');
    const session = applyEngineEvent(
      applyEngineEvent(lobbySession(), {
        type: 'SETUP_PARTICIPANTS',
        teams: [teamA],
        participants: [player('p1', teamA.id), player('p2', teamA.id)],
      }),
      { type: 'ROUND_START', now: 1000 },
    );

    const round = session.currentRound!;
    const p1Decision = evaluateBuzzPress(round, session.participants.p1, rules, {
      attemptId: 'a1',
      participantId: 'p1',
      teamId: teamA.id,
      serverReceivedAt: 1100,
    });

    const p2Decision = evaluateBuzzPress(
      { ...round, buzzAttempts: [p1Decision.attempt] },
      session.participants.p2,
      rules,
      {
        attemptId: 'a2',
        participantId: 'p2',
        teamId: teamA.id,
        serverReceivedAt: 1200,
      },
    );

    expect(p1Decision.accepted).toBe(true);
    expect(p2Decision.accepted).toBe(false);
    expect(p2Decision.attempt.rejectReason).toBe('team_already_buzzed');
  });
});
