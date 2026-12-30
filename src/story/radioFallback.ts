import type { StoryProgressState } from '../types/game';

/**
 * Pre-written Channel 04 and PA lines used whenever live dispatch is unavailable, so the
 * player always hears from Kellerman in character and never sees a technical error.
 */
const EVIDENCE_WORDS = /407|hale|1408|payroll|escrow|chiller|vault|dossier|tape|register|mercer/i;
const ANOMALY_WORDS = /anomaly|flicker|figure|shadow|temperature|freez|breath|cold/i;

function kellermanLines(message: string, story: StoryProgressState): readonly string[] {
  if (story.evidenceUploaded) {
    return [
      'What did you send? Who has it? You have no idea what you have just done to this company, or to yourself.',
      'That line was sealed for a reason. Legal will be waiting for you at the bottom of that elevator.',
    ];
  }
  if (story.chillerShutdown) {
    return [
      'Turn that valve back on. The whole floor is tripping sensors down here. Stay away from Reception, do you hear me?',
      'You do not know what is in that room. Leave the modem alone and get back to your desk. Now.',
    ];
  }
  if (story.logsPurged) {
    return [
      'Good. That is what a dependable officer does. Close up Suite 1408 and confirm your sign-off at the desk.',
      'I knew I could count on you. Latch the office door, finish the sign-off, and we will say no more about it.',
    ];
  }
  if (story.act === 3) {
    return [
      'Hale went where he was told not to. I dropped the latch, and I would do it again. Purge the desk logs and you walk out at six.',
      'Directive 02-19 protects everyone who still works here. Close Suite 1408, clear the logs, and keep your record clean.',
      'The elevators stay locked until those logs are gone. Do not touch the valve in 14-M. That is your last warning.',
    ];
  }
  if (story.act === 2) {
    if (EVIDENCE_WORDS.test(message)) {
      return [
        'That file is restricted. Put it back where you found it and forget the number on it.',
        'Payroll errors are not a security matter, Officer. Leave that paperwork to the people who are paid to read it.',
        'I do not discuss former personnel on an open channel. Stay out of 14-M and finish your shift.',
      ];
    }
    return [
      'You are a long way from your desk. Maintenance 14-M is not on your route tonight.',
      'Copy that. Keep to the corridors, and keep this channel clear unless something is actually wrong.',
    ];
  }
  if (EVIDENCE_WORDS.test(message)) {
    return [
      'Old business. Nothing you need for tonight. Finish your three checkpoints and leave the filing to day shift.',
      'I would not read too much into that. People leave all sorts of things lying around up there.',
    ];
  }
  if (ANOMALY_WORDS.test(message)) {
    return [
      'That is only the dampers. The building breathes at night. You will get used to it.',
      'Those ballasts have been on the repair list since autumn. Log it and carry on with your round.',
    ];
  }
  return [
    'Copy, 408. Three checkpoints and the breaker in 14-U, then you can put your feet up.',
    'Received. Quiet night, by the sound of it. Let us keep it that way.',
    'Noted. Stay on Floor 14 and I will see your log in the morning.',
  ];
}

function pick(lines: readonly string[], recentTexts: readonly string[]): string {
  // Prefer a line the player has not just heard; otherwise take the least recently used one
  const byLastUse = lines
    .map((line) => ({ line, lastUse: recentTexts.lastIndexOf(line) }))
    .sort((a, b) => a.lastUse - b.lastUse);
  return byLastUse[0].line;
}

export function getKellermanFallbackLine(
  message: string,
  story: StoryProgressState,
  recentTexts: readonly string[],
): string {
  return pick(kellermanLines(message, story), recentTexts);
}

export function getPaFallbackLine(
  story: StoryProgressState,
  recentTexts: readonly string[],
): string {
  if (story.chillerShutdown) {
    return 'Attention Floor 14. Suite 1408 temperature alarm. Personnel are to remain at their stations.';
  }
  if (story.act === 3) {
    return 'Attention Floor 14. Containment lockout remains in effect. Elevators are out of service until further notice.';
  }
  return pick(
    [
      'Attention Floor 14 personnel. Overnight lighting and stairwell locks remain active until zero six hundred hours.',
      'Attention Floor 14 personnel. All visitors should have signed out at Reception. Thank you for your cooperation.',
    ],
    recentTexts,
  );
}
