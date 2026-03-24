import { Applicant, ScreeningResult } from './types';

function fmt(n: number) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }); }

export function printScreeningReport(app: Applicant, result: ScreeningResult) {
  const recColor = result.recommendation === 'approve' ? '#059669' : result.recommendation === 'approve-conditional' ? '#d97706' : '#dc2626';
  const recLabel = result.recommendation === 'approve' ? 'APPROVED' : result.recommendation === 'approve-conditional' ? 'CONDITIONAL APPROVAL' : 'DENIED';
  const recBg = result.recommendation === 'approve' ? '#ecfdf5' : result.recommendation === 'approve-conditional' ? '#fffbeb' : '#fef2f2';

  const factorsHtml = result.factors.map(f => {
    const barWidth = Math.round((f.score / f.maxScore) * 100);
    const barColor = f.status === 'pass' ? '#059669' : f.status === 'warn' ? '#d97706' : '#dc2626';
    return `<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:2px">
        <span style="font-weight:600;font-size:13px">${f.name}</span>
        <span style="font-size:13px;color:${barColor};font-weight:600">${f.score}/${f.maxScore}</span>
      </div>
      <div style="background:#e5e7eb;border-radius:4px;height:8px;overflow:hidden">
        <div style="background:${barColor};height:100%;width:${barWidth}%;border-radius:4px"></div>
      </div>
      <p style="font-size:11px;color:#6b7280;margin-top:2px">${f.detail}</p>
    </div>`;
  }).join('');

  const flagsHtml = (items: string[], color: string, icon: string) =>
    items.length ? items.map(f => `<div style="display:flex;gap:6px;align-items:start;margin-bottom:4px"><span style="color:${color}">${icon}</span><span style="font-size:12px">${f}</span></div>`).join('') : '';

  const conditionsHtml = result.conditions.length
    ? `<div style="margin-top:16px"><h3 style="font-size:13px;font-weight:600;margin-bottom:8px">Conditions for Approval</h3>${result.conditions.map(c => `<div style="font-size:12px;margin-bottom:4px;padding-left:16px">• ${c}</div>`).join('')}</div>`
    : '';

  const ohioHtml = result.ohioNotes.length
    ? `<div style="margin-top:16px;padding:12px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px"><h3 style="font-size:13px;font-weight:600;color:#0369a1;margin-bottom:8px">Ohio Legal Notes</h3>${result.ohioNotes.map(n => `<p style="font-size:11px;color:#0c4a6e;margin-bottom:6px">${n}</p>`).join('')}</div>`
    : '';

  const totalIncome = app.monthlyGrossIncome + app.additionalIncome;
  const ratio = app.monthlyRent > 0 ? (totalIncome / app.monthlyRent).toFixed(1) : 'N/A';

  const html = `<!DOCTYPE html><html><head><title>Screening Report - ${app.firstName} ${app.lastName}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 750px; margin: 30px auto; color: #111; font-size: 14px; }
  @media print { body { margin: 15px; font-size: 12px; } .no-print { display: none; } }
  h1 { font-size: 20px; margin-bottom: 0; }
  h2 { font-size: 15px; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-top: 24px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 24px; }
  .label { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; }
  .value { font-size: 13px; font-weight: 500; margin-bottom: 8px; }
</style></head><body>

<div style="display:flex;justify-content:space-between;align-items:start">
  <div>
    <h1>Tenant Screening Report</h1>
    <p style="color:#6b7280;font-size:13px;margin-top:2px">${app.propertyAddress || 'Property not specified'} &middot; Rent: ${fmt(app.monthlyRent)}/mo</p>
  </div>
  <div style="text-align:right">
    <div style="background:${recBg};border:2px solid ${recColor};border-radius:8px;padding:8px 16px;display:inline-block">
      <div style="font-size:18px;font-weight:800;color:${recColor}">${recLabel}</div>
      <div style="font-size:13px;color:${recColor}">${result.totalScore}/${result.maxScore} points (${result.percentage}%)</div>
    </div>
  </div>
</div>

<h2>Applicant Information</h2>
<div class="grid">
  <div><div class="label">Name</div><div class="value">${app.firstName} ${app.lastName}</div></div>
  <div><div class="label">Phone / Email</div><div class="value">${app.phone} / ${app.email}</div></div>
  <div><div class="label">Date of Birth</div><div class="value">${app.dateOfBirth || 'Not provided'}</div></div>
  <div><div class="label">Desired Move-in</div><div class="value">${app.desiredMoveIn || 'Not specified'}</div></div>
  <div><div class="label">Occupants</div><div class="value">${app.occupants}</div></div>
  <div><div class="label">Pets</div><div class="value">${app.pets ? app.petDetails || 'Yes' : 'None'}</div></div>
</div>

<h2>Income & Employment</h2>
<div class="grid">
  <div><div class="label">Employer</div><div class="value">${app.employer || 'Not provided'}${app.selfEmployed ? ' (self-employed)' : ''}</div></div>
  <div><div class="label">Position</div><div class="value">${app.jobTitle || 'Not provided'}</div></div>
  <div><div class="label">Monthly Gross Income</div><div class="value">${fmt(app.monthlyGrossIncome)}${app.additionalIncome ? ` + ${fmt(app.additionalIncome)} (${app.additionalIncomeSource})` : ''}</div></div>
  <div><div class="label">Income-to-Rent Ratio</div><div class="value">${ratio}x ${Number(ratio) >= 3 ? '✓' : '⚠'}</div></div>
  <div><div class="label">Income Verified</div><div class="value">${app.incomeVerified ? 'Yes (pay stub)' : 'Not yet'}</div></div>
  <div><div class="label">Employment Start</div><div class="value">${app.employmentStartDate || 'Not provided'}</div></div>
</div>

<h2>Rental History</h2>
<div class="grid">
  <div><div class="label">Current Address</div><div class="value">${app.currentAddress || 'Not provided'}</div></div>
  <div><div class="label">Duration / Rent</div><div class="value">${app.currentDuration} months / ${fmt(app.currentRent)}</div></div>
  <div><div class="label">Current Landlord</div><div class="value">${app.currentLandlordName || 'Not provided'} ${app.currentLandlordPhone ? `(${app.currentLandlordPhone})` : ''}</div></div>
  <div><div class="label">Landlord Rating</div><div class="value">${app.currentLandlordRating > 0 ? `${app.currentLandlordRating}/5` : 'Not contacted'}</div></div>
  <div><div class="label">Reason for Leaving</div><div class="value">${app.reasonForLeaving || 'Not provided'}</div></div>
</div>

<h2>Scoring Breakdown</h2>
${factorsHtml}

${result.greenFlags.length ? `<div style="margin-top:16px"><h3 style="font-size:13px;font-weight:600;color:#059669;margin-bottom:8px">Positive Indicators</h3>${flagsHtml(result.greenFlags, '#059669', '✓')}</div>` : ''}

${result.redFlags.length ? `<div style="margin-top:16px"><h3 style="font-size:13px;font-weight:600;color:#dc2626;margin-bottom:8px">Risk Factors</h3>${flagsHtml(result.redFlags, '#dc2626', '✗')}</div>` : ''}

${conditionsHtml}
${ohioHtml}

<div style="margin-top:24px;border-top:1px solid #e5e7eb;padding-top:12px;display:flex;justify-content:space-between">
  <p style="font-size:10px;color:#9ca3af">Generated by TenantScreener &middot; ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
  <p style="font-size:10px;color:#9ca3af">This report is for informational purposes only. Verify all information independently.</p>
</div>

</body></html>`;

  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); w.setTimeout(() => w.print(), 300); }
}

// ── Adverse Action Letter (Ohio-compliant) ──────────────────────────────────

export function printAdverseAction(app: Applicant, result: ScreeningResult) {
  const html = `<!DOCTYPE html><html><head><title>Adverse Action Notice</title>
<style>body{font-family:-apple-system,sans-serif;max-width:700px;margin:40px auto;color:#111;font-size:14px;line-height:1.6}@media print{body{margin:20px}}</style></head><body>
<p style="text-align:right">${new Date().toLocaleDateString()}</p>
<p>${app.firstName} ${app.lastName}<br>${app.currentAddress || '[Applicant Address]'}</p>
<p><strong>Re: Application for ${app.propertyAddress || '[Property Address]'}</strong></p>
<p>Dear ${app.firstName} ${app.lastName},</p>
<p>Thank you for your interest in renting the property at ${app.propertyAddress || '[Property Address]'}. After careful review of your application, we regret to inform you that we are unable to approve your tenancy at this time.</p>
<p><strong>Reason(s) for denial:</strong></p>
<ul>${result.redFlags.map(f => `<li>${f}</li>`).join('')}</ul>
<p>This decision was made based on our standard screening criteria, which are applied consistently to all applicants in accordance with Ohio Fair Housing law and federal guidelines.</p>
<p><strong>Your Rights:</strong></p>
<ul>
<li>Under the Fair Credit Reporting Act (FCRA), you have the right to obtain a free copy of any consumer report used in this decision within 60 days.</li>
<li>You have the right to dispute the accuracy of any information in such reports.</li>
<li>If you believe this decision was made in violation of the Fair Housing Act, you may file a complaint with HUD at 1-800-669-9777 or the Ohio Civil Rights Commission.</li>
</ul>
<p>If you have questions about this decision, please contact us.</p>
<p>Sincerely,<br><br>_____________________________<br>Landlord / Property Manager</p>
<p style="font-size:10px;color:#9ca3af;margin-top:40px">Generated by TenantScreener &middot; This is a template. Consult with an attorney for your specific situation.</p>
</body></html>`;

  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); w.setTimeout(() => w.print(), 300); }
}

// ── Landlord Reference Check Form ───────────────────────────────────────────

export function printReferenceForm(app: Applicant, which: 'current' | 'previous') {
  const landlordName = which === 'current' ? app.currentLandlordName : app.previousLandlordName;
  const landlordPhone = which === 'current' ? app.currentLandlordPhone : app.previousLandlordPhone;
  const address = which === 'current' ? app.currentAddress : app.previousAddress;

  const html = `<!DOCTYPE html><html><head><title>Landlord Reference Check</title>
<style>body{font-family:-apple-system,sans-serif;max-width:700px;margin:40px auto;color:#111;font-size:14px;line-height:1.8}@media print{body{margin:20px}}.field{border-bottom:1px solid #000;min-width:200px;display:inline-block;margin:0 4px}</style></head><body>
<h1 style="font-size:18px">Landlord Reference Verification</h1>
<p><strong>Applicant:</strong> ${app.firstName} ${app.lastName}<br>
<strong>Applying for:</strong> ${app.propertyAddress || '[Property]'}<br>
<strong>${which === 'current' ? 'Current' : 'Previous'} Address:</strong> ${address || '[Address]'}<br>
<strong>Landlord:</strong> ${landlordName || '[Name]'} &middot; ${landlordPhone || '[Phone]'}</p>
<hr>
<p><strong>Questions to ask:</strong></p>
<ol>
<li>Can you confirm that ${app.firstName} ${app.lastName} is/was a tenant at ${address || 'this address'}?<br>Response: <span class="field">&nbsp;</span></li>
<li>What are/were the dates of tenancy?<br>Response: <span class="field">&nbsp;</span></li>
<li>What is/was the monthly rent amount?<br>Response: <span class="field">&nbsp;</span></li>
<li>Does/did the tenant pay rent on time? <span class="field">&nbsp;</span></li>
<li>Has the tenant caused any property damage? <span class="field">&nbsp;</span></li>
<li>Have there been any lease violations or complaints? <span class="field">&nbsp;</span></li>
<li>Has the tenant received any notices (late payment, noise, etc.)? <span class="field">&nbsp;</span></li>
<li>What is the reason for the tenant leaving? <span class="field">&nbsp;</span></li>
<li>Would you rent to this tenant again? <span class="field">&nbsp;</span></li>
<li>Overall rating (1-5): <span class="field">&nbsp;</span></li>
</ol>
<p style="margin-top:24px"><strong>Verified by:</strong> <span class="field" style="min-width:300px">&nbsp;</span> <strong>Date:</strong> <span class="field">&nbsp;</span></p>
<p style="font-size:10px;color:#9ca3af;margin-top:40px">Generated by TenantScreener</p>
</body></html>`;

  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); w.setTimeout(() => w.print(), 300); }
}
