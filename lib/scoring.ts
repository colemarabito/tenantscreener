import { Applicant, ScoreFactor, ScreeningResult } from './types';

// ── Ohio-Compliant Tenant Scoring Engine ────────────────────────────────────
//
// Industry-standard criteria for Ohio residential landlords.
// Scoring weights based on National Apartment Association guidelines
// and Ohio Revised Code Chapter 5321 (Landlord-Tenant Law).
//
// Total: 100 points
//   Income:         30 pts
//   Employment:     15 pts
//   Rental History: 25 pts
//   Background:     20 pts
//   Credit:         10 pts
//
// Thresholds:
//   80-100: Approve
//   60-79:  Approve with Conditions
//   Below 60: Deny (with adverse action notice)

export function screenApplicant(app: Applicant): ScreeningResult {
  const factors: ScoreFactor[] = [];
  const redFlags: string[] = [];
  const greenFlags: string[] = [];
  const conditions: string[] = [];
  const ohioNotes: string[] = [];

  // ── 1. Income (30 pts) ──────────────────────────────────────────────────

  const totalMonthlyIncome = app.monthlyGrossIncome + app.additionalIncome;
  const incomeRatio = app.monthlyRent > 0 ? totalMonthlyIncome / app.monthlyRent : 0;

  let incomeScore = 0;
  let incomeDetail = '';
  if (incomeRatio >= 3) {
    incomeScore = 30;
    incomeDetail = `Income-to-rent ratio: ${incomeRatio.toFixed(1)}x (excellent — meets 3x standard)`;
    greenFlags.push(`Strong income: ${incomeRatio.toFixed(1)}x rent`);
  } else if (incomeRatio >= 2.5) {
    incomeScore = 22;
    incomeDetail = `Income-to-rent ratio: ${incomeRatio.toFixed(1)}x (good — slightly below 3x standard)`;
  } else if (incomeRatio >= 2) {
    incomeScore = 15;
    incomeDetail = `Income-to-rent ratio: ${incomeRatio.toFixed(1)}x (marginal — below 3x standard)`;
    conditions.push('Consider requiring a co-signer or additional security deposit');
    redFlags.push(`Below standard income ratio: ${incomeRatio.toFixed(1)}x (industry standard is 3x)`);
  } else if (totalMonthlyIncome > 0) {
    incomeScore = 5;
    incomeDetail = `Income-to-rent ratio: ${incomeRatio.toFixed(1)}x (insufficient — well below 3x standard)`;
    redFlags.push(`Insufficient income: only ${incomeRatio.toFixed(1)}x rent`);
  } else {
    incomeDetail = 'No income information provided';
    redFlags.push('No verifiable income');
  }

  if (app.incomeVerified) {
    incomeScore = Math.min(incomeScore + 3, 30);
    greenFlags.push('Income verified via pay stub');
  } else if (totalMonthlyIncome > 0) {
    conditions.push('Request pay stubs or bank statements to verify stated income');
  }

  factors.push({
    name: 'Income',
    score: incomeScore,
    maxScore: 30,
    status: incomeScore >= 22 ? 'pass' : incomeScore >= 15 ? 'warn' : 'fail',
    detail: incomeDetail,
  });

  // ── 2. Employment Stability (15 pts) ────────────────────────────────────

  let empMonths = 0;
  if (app.employmentStartDate) {
    const start = new Date(app.employmentStartDate);
    const now = new Date();
    empMonths = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth());
  }

  let empScore = 0;
  let empDetail = '';
  if (empMonths >= 24) {
    empScore = 15;
    empDetail = `${Math.floor(empMonths / 12)} years at current employer (stable)`;
    greenFlags.push(`Stable employment: ${Math.floor(empMonths / 12)}+ years`);
  } else if (empMonths >= 12) {
    empScore = 11;
    empDetail = `${empMonths} months at current employer (adequate)`;
  } else if (empMonths >= 6) {
    empScore = 7;
    empDetail = `${empMonths} months at current employer (short tenure)`;
    conditions.push('Short employment history — verify with employer');
  } else if (app.employer) {
    empScore = 3;
    empDetail = `Less than 6 months at current employer`;
    redFlags.push('Very short employment tenure');
    conditions.push('Require employer verification letter');
  } else {
    empDetail = 'No employment information provided';
    if (app.selfEmployed) {
      empScore = 8;
      empDetail = 'Self-employed — verify with tax returns or bank statements';
      conditions.push('Request 2 years of tax returns for self-employment verification');
    }
  }

  factors.push({
    name: 'Employment',
    score: empScore,
    maxScore: 15,
    status: empScore >= 11 ? 'pass' : empScore >= 7 ? 'warn' : 'fail',
    detail: empDetail,
  });

  // ── 3. Rental History (25 pts) ──────────────────────────────────────────

  let rentalScore = 0;
  let rentalDetail = '';

  // Current landlord reference
  const clr = app.currentLandlordRating;
  if (clr >= 4) {
    rentalScore += 12;
    if (app.currentPayOnTime) greenFlags.push('Pays rent on time (current landlord)');
    if (app.currentWouldRentAgain) greenFlags.push('Current landlord would rent again');
  } else if (clr === 3) {
    rentalScore += 8;
  } else if (clr >= 1) {
    rentalScore += 3;
    redFlags.push('Poor reference from current landlord');
    if (app.currentPropertyDamage) redFlags.push('Property damage reported by current landlord');
    if (app.currentLeaseViolations) redFlags.push('Lease violations reported');
  }

  // Previous landlord reference
  const plr = app.previousLandlordRating;
  if (plr >= 4) {
    rentalScore += 8;
    if (app.previousWouldRentAgain) greenFlags.push('Previous landlord would rent again');
  } else if (plr === 3) {
    rentalScore += 5;
  } else if (plr >= 1) {
    rentalScore += 2;
    redFlags.push('Poor reference from previous landlord');
  }

  // Tenure bonus
  const totalRentalMonths = app.currentDuration + app.previousDuration;
  if (totalRentalMonths >= 36) {
    rentalScore += 5;
    rentalDetail = 'Strong rental history with positive references';
  } else if (totalRentalMonths >= 12) {
    rentalScore += 3;
    rentalDetail = 'Adequate rental history';
  } else if (totalRentalMonths > 0) {
    rentalScore += 1;
    rentalDetail = 'Limited rental history';
  } else {
    rentalDetail = 'No rental history — first-time renter';
    rentalScore += 5; // Don't penalize first-time renters too harshly
    conditions.push('First-time renter — consider additional deposit or co-signer');
  }

  if (clr === 0 && plr === 0 && totalRentalMonths > 0) {
    rentalDetail += ' (landlord references not yet contacted)';
    conditions.push('Contact current and previous landlords before finalizing');
  }

  rentalScore = Math.min(rentalScore, 25);

  factors.push({
    name: 'Rental History',
    score: rentalScore,
    maxScore: 25,
    status: rentalScore >= 18 ? 'pass' : rentalScore >= 10 ? 'warn' : 'fail',
    detail: rentalDetail,
  });

  // ── 4. Background (20 pts) ──────────────────────────────────────────────

  let bgScore = 20;
  let bgDetail = 'Clean background';

  if (app.sexOffender) {
    bgScore = 0;
    bgDetail = 'Sex offender registry match';
    redFlags.push('CRITICAL: Sex offender registry — Ohio landlords may deny based on this');
  }

  if (app.evictionHistory) {
    bgScore = Math.min(bgScore, 5);
    bgDetail = 'Prior eviction(s) on record';
    redFlags.push(`Eviction history: ${app.evictionDetails || 'details not provided'}`);
    ohioNotes.push(
      'Ohio Rev. Code § 1923: Eviction records are public. You may consider the circumstances, ' +
      'time elapsed, and whether the tenant has demonstrated changed behavior.'
    );
    conditions.push('Require last-month rent + double deposit if approving');
  }

  if (app.felonyHistory) {
    // HUD guidance: individualized assessment required
    if (app.felonyYearsAgo >= 7) {
      bgScore = Math.min(bgScore, 14);
      bgDetail = 'Felony conviction (7+ years ago)';
      ohioNotes.push(
        'HUD Guidance (2016): Blanket criminal history bans may violate Fair Housing Act. ' +
        'Perform individualized assessment considering nature of offense, time elapsed, and rehabilitation.'
      );
    } else if (app.felonyYearsAgo >= 3) {
      bgScore = Math.min(bgScore, 8);
      bgDetail = 'Felony conviction (3-7 years ago)';
      redFlags.push(`Recent felony: ${app.felonyDetails || 'details not provided'} (${app.felonyYearsAgo} years ago)`);
    } else {
      bgScore = Math.min(bgScore, 3);
      bgDetail = 'Recent felony conviction';
      redFlags.push(`Very recent felony: ${app.felonyDetails || 'details not provided'}`);
    }
    ohioNotes.push(
      'Ohio Fair Housing: You cannot use a blanket criminal history policy. ' +
      'Must conduct individualized assessment per HUD guidance.'
    );
  }

  if (!app.evictionHistory && !app.felonyHistory && !app.sexOffender) {
    greenFlags.push('No eviction or criminal history reported');
  }

  factors.push({
    name: 'Background',
    score: bgScore,
    maxScore: 20,
    status: bgScore >= 16 ? 'pass' : bgScore >= 8 ? 'warn' : 'fail',
    detail: bgDetail,
  });

  // ── 5. Credit (10 pts) ────────────────────────────────────────────────

  let creditScore = 5; // Default middle if not provided
  let creditDetail = 'Credit score not provided — using neutral score';

  if (app.creditScore > 0) {
    if (app.creditScore >= 700) {
      creditScore = 10;
      creditDetail = `Credit score: ${app.creditScore} (excellent)`;
      greenFlags.push(`Excellent credit: ${app.creditScore}`);
    } else if (app.creditScore >= 650) {
      creditScore = 7;
      creditDetail = `Credit score: ${app.creditScore} (good)`;
    } else if (app.creditScore >= 600) {
      creditScore = 4;
      creditDetail = `Credit score: ${app.creditScore} (fair)`;
      conditions.push('Below-average credit — consider additional security deposit');
    } else if (app.creditScore >= 500) {
      creditScore = 2;
      creditDetail = `Credit score: ${app.creditScore} (poor)`;
      redFlags.push(`Poor credit score: ${app.creditScore}`);
      conditions.push('Poor credit — require co-signer and/or double deposit');
    } else {
      creditScore = 0;
      creditDetail = `Credit score: ${app.creditScore} (very poor)`;
      redFlags.push(`Very poor credit: ${app.creditScore}`);
    }
  }

  if (app.bankruptcyHistory) {
    creditScore = Math.max(0, creditScore - 3);
    redFlags.push('Bankruptcy history');
  }
  if (app.collectionsCount > 3) {
    creditScore = Math.max(0, creditScore - 2);
    redFlags.push(`${app.collectionsCount} accounts in collections`);
  }

  factors.push({
    name: 'Credit',
    score: creditScore,
    maxScore: 10,
    status: creditScore >= 7 ? 'pass' : creditScore >= 4 ? 'warn' : 'fail',
    detail: creditDetail,
  });

  // ── Compute totals ────────────────────────────────────────────────────

  const totalScore = factors.reduce((s, f) => s + f.score, 0);
  const maxScore = 100;
  const percentage = Math.round((totalScore / maxScore) * 100);

  let recommendation: ScreeningResult['recommendation'];
  if (percentage >= 80) {
    recommendation = 'approve';
  } else if (percentage >= 60) {
    recommendation = 'approve-conditional';
  } else {
    recommendation = 'deny';
  }

  // Override: auto-deny for sex offenders
  if (app.sexOffender) recommendation = 'deny';

  // Ohio-specific compliance notes
  ohioNotes.push(
    'Ohio Fair Housing Act (ORC § 4112.02): Cannot discriminate based on race, color, religion, sex, ' +
    'familial status, national origin, disability, military status, or ancestry.'
  );

  if (recommendation === 'deny') {
    ohioNotes.push(
      'FCRA § 615(a): If denying based on a consumer report, you must provide an Adverse Action Notice ' +
      'including the name of the screening service and the applicant\'s right to dispute.'
    );
    ohioNotes.push(
      'Ohio best practice: Keep written records of your screening criteria and apply them consistently to all applicants.'
    );
  }

  return { totalScore, maxScore, percentage, recommendation, factors, redFlags, greenFlags, conditions, ohioNotes };
}
