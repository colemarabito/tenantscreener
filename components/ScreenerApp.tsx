'use client';

import { useState, useEffect, useCallback } from 'react';
import { Applicant, ScreeningResult, emptyApplicant } from '@/lib/types';
import { screenApplicant } from '@/lib/scoring';
import { getApplicants, saveApplicant, deleteApplicant, clearAllData } from '@/lib/storage';
import { printScreeningReport, printAdverseAction, printReferenceForm } from '@/lib/report';

function genId() { return Math.random().toString(36).slice(2, 10); }
function fmt(n: number) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }); }

type View = 'list' | 'form' | 'result';
type FormStep = 'basics' | 'income' | 'rental' | 'background' | 'references';

const STEPS: { key: FormStep; label: string }[] = [
  { key: 'basics', label: 'Applicant Info' },
  { key: 'income', label: 'Income & Employment' },
  { key: 'rental', label: 'Rental History' },
  { key: 'background', label: 'Background' },
  { key: 'references', label: 'References' },
];

export default function ScreenerApp() {
  const [view, setView] = useState<View>('list');
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [current, setCurrent] = useState<Applicant>(emptyApplicant());
  const [result, setResult] = useState<ScreeningResult | null>(null);
  const [step, setStep] = useState<FormStep>('basics');
  const [flash, setFlash] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => { setApplicants(getApplicants()); }, []);

  const showFlash = useCallback((msg: string) => { setFlash(msg); setTimeout(() => setFlash(''), 5000); }, []);

  const startNew = () => {
    const app = emptyApplicant();
    app.id = genId();
    app.createdAt = new Date().toISOString();
    setCurrent(app);
    setStep('basics');
    setResult(null);
    setView('form');
  };

  const editApplicant = (app: Applicant) => {
    setCurrent({ ...app });
    setStep('basics');
    setResult(null);
    setView('form');
  };

  const viewResult = (app: Applicant) => {
    setCurrent({ ...app });
    setResult(screenApplicant(app));
    setView('result');
  };

  const update = (field: keyof Applicant, value: unknown) => {
    setCurrent(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    saveApplicant(current);
    setApplicants(getApplicants());
    showFlash('Applicant saved.');
  };

  const handleScreen = () => {
    saveApplicant(current);
    setApplicants(getApplicants());
    const r = screenApplicant(current);
    setResult(r);
    setView('result');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this applicant?')) {
      deleteApplicant(id);
      setApplicants(getApplicants());
    }
  };

  const stepIdx = STEPS.findIndex(s => s.key === step);
  const nextStep = () => { if (stepIdx < STEPS.length - 1) setStep(STEPS[stepIdx + 1].key); };
  const prevStep = () => { if (stepIdx > 0) setStep(STEPS[stepIdx - 1].key); };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="bg-gray-900 border-b border-gray-800 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-white">TenantScreener</h1>
            <p className="text-[10px] sm:text-xs text-gray-500 hidden sm:block">Ohio-compliant tenant screening &middot; Free &middot; No signup</p>
          </div>
          <div className="flex gap-1.5">
            {view !== 'list' && (
              <button onClick={() => setView('list')} className="text-[11px] sm:text-xs px-2 sm:px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white transition-colors">&larr; All Applicants</button>
            )}
            <div className="relative">
              <button onClick={() => setShowMenu(!showMenu)} className="text-xs px-2 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white">&#8942;</button>
              {showMenu && (
                <div className="absolute right-0 mt-1 w-44 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-40 py-1">
                  <a href="https://fcr.courtclerk.org/cases" target="_blank" rel="noopener" className="block px-3 py-2 text-xs text-gray-300 hover:bg-gray-700">Ohio Court Records Search</a>
                  <a href="https://www.icrimewatch.net/index.php?AgencyID=55149" target="_blank" rel="noopener" className="block px-3 py-2 text-xs text-gray-300 hover:bg-gray-700">Ohio Sex Offender Registry</a>
                  <button onClick={() => { clearAllData(); setApplicants([]); setView('list'); setShowMenu(false); showFlash('All data cleared.'); }} className="w-full text-left px-3 py-2 text-xs text-red-400 hover:bg-gray-700">Clear All Data</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {flash && (
        <div className="max-w-4xl mx-auto px-3 sm:px-6 mt-3">
          <div className="bg-blue-900/50 border border-blue-700 text-blue-300 px-3 py-2 rounded-lg text-xs sm:text-sm">{flash}</div>
        </div>
      )}
      {showMenu && <div className="fixed inset-0 z-20" onClick={() => setShowMenu(false)} />}

      <main className="max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6">

        {/* ── Applicant List ──────────────────────────────────────── */}
        {view === 'list' && (
          <>
            <button onClick={startNew} className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl p-4 sm:p-5 text-center transition-colors mb-4">
              <div className="text-2xl mb-1 opacity-70">+</div>
              <p className="text-sm font-semibold">New Applicant Screening</p>
              <p className="text-xs text-blue-200 mt-0.5">Start a comprehensive tenant evaluation</p>
            </button>

            {applicants.length > 0 && (
              <div className="space-y-2">
                {applicants.map(app => {
                  const r = screenApplicant(app);
                  const recColor = r.recommendation === 'approve' ? 'text-emerald-400' : r.recommendation === 'approve-conditional' ? 'text-amber-400' : 'text-red-400';
                  const recLabel = r.recommendation === 'approve' ? 'Approve' : r.recommendation === 'approve-conditional' ? 'Conditional' : 'Deny';
                  return (
                    <div key={app.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors group relative">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm text-white">{app.firstName} {app.lastName}</p>
                            <span className={`text-[10px] font-bold ${recColor}`}>{recLabel} ({r.percentage}%)</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {app.propertyAddress || 'No property'} &middot; {fmt(app.monthlyRent)}/mo &middot;
                            {new Date(app.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => viewResult(app)} className="text-[11px] px-2 py-1 rounded-lg bg-gray-800 text-gray-400 hover:text-white">Report</button>
                          <button onClick={() => editApplicant(app)} className="text-[11px] px-2 py-1 rounded-lg bg-gray-800 text-gray-400 hover:text-white">Edit</button>
                        </div>
                      </div>
                      <button onClick={() => handleDelete(app.id)} className="absolute top-2 right-2 text-gray-700 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity text-sm">&times;</button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Resources */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a href="https://fcr.courtclerk.org/cases" target="_blank" rel="noopener" className="bg-gray-900 border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                <p className="text-xs font-semibold text-gray-300">Ohio Court Records</p>
                <p className="text-[10px] text-gray-600 mt-0.5">Search eviction &amp; criminal cases</p>
              </a>
              <a href="https://www.icrimewatch.net/index.php?AgencyID=55149" target="_blank" rel="noopener" className="bg-gray-900 border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                <p className="text-xs font-semibold text-gray-300">Sex Offender Registry</p>
                <p className="text-[10px] text-gray-600 mt-0.5">Ohio eSORN search</p>
              </a>
              <a href="https://codes.ohio.gov/ohio-revised-code/chapter-5321" target="_blank" rel="noopener" className="bg-gray-900 border border-gray-800 rounded-lg p-3 hover:border-gray-700 transition-colors">
                <p className="text-xs font-semibold text-gray-300">Ohio Landlord-Tenant Law</p>
                <p className="text-[10px] text-gray-600 mt-0.5">ORC Chapter 5321</p>
              </a>
            </div>

            <p className="text-center text-[10px] text-gray-700 mt-6">Free &middot; No signup &middot; Your data stays in your browser &middot; Ohio-compliant screening criteria</p>
          </>
        )}

        {/* ── Application Form ────────────────────────────────────── */}
        {view === 'form' && (
          <>
            {/* Step indicator */}
            <div className="flex gap-1 mb-6 overflow-x-auto">
              {STEPS.map((s, i) => (
                <button key={s.key} onClick={() => setStep(s.key)} className={`text-[10px] sm:text-xs px-2 sm:px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors ${step === s.key ? 'bg-blue-600 text-white' : i <= stepIdx ? 'bg-gray-800 text-gray-300' : 'bg-gray-900 text-gray-600'}`}>
                  {i + 1}. {s.label}
                </button>
              ))}
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 sm:p-6">

              {/* Step: Basics */}
              {step === 'basics' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-white mb-3">Applicant Information</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="First Name" value={current.firstName} onChange={v => update('firstName', v)} />
                    <Input label="Last Name" value={current.lastName} onChange={v => update('lastName', v)} />
                    <Input label="Email" value={current.email} onChange={v => update('email', v)} type="email" />
                    <Input label="Phone" value={current.phone} onChange={v => update('phone', v)} type="tel" />
                    <Input label="Date of Birth" value={current.dateOfBirth} onChange={v => update('dateOfBirth', v)} type="date" />
                    <Input label="Last 4 SSN" value={current.ssn4} onChange={v => update('ssn4', v)} maxLength={4} />
                  </div>
                  <h3 className="text-xs font-semibold text-gray-400 mt-4">Property</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Property Address" value={current.propertyAddress} onChange={v => update('propertyAddress', v)} />
                    <Input label="Monthly Rent" value={current.monthlyRent || ''} onChange={v => update('monthlyRent', Number(v) || 0)} type="number" prefix="$" />
                    <Input label="Desired Move-in Date" value={current.desiredMoveIn} onChange={v => update('desiredMoveIn', v)} type="date" />
                    <Input label="Number of Occupants" value={current.occupants || ''} onChange={v => update('occupants', Number(v) || 1)} type="number" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Toggle label="Pets" value={current.pets} onChange={v => update('pets', v)} />
                    {current.pets && <Input label="Pet Details" value={current.petDetails} onChange={v => update('petDetails', v)} className="sm:col-span-2" />}
                    <Toggle label="Smoker" value={current.smoker} onChange={v => update('smoker', v)} />
                    <Input label="Vehicles" value={current.vehicleCount || ''} onChange={v => update('vehicleCount', Number(v) || 0)} type="number" />
                  </div>
                </div>
              )}

              {/* Step: Income */}
              {step === 'income' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-white mb-3">Income & Employment</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Employer" value={current.employer} onChange={v => update('employer', v)} />
                    <Input label="Job Title" value={current.jobTitle} onChange={v => update('jobTitle', v)} />
                    <Input label="Employment Start Date" value={current.employmentStartDate} onChange={v => update('employmentStartDate', v)} type="date" />
                    <Toggle label="Self-Employed" value={current.selfEmployed} onChange={v => update('selfEmployed', v)} />
                    <Input label="Monthly Gross Income" value={current.monthlyGrossIncome || ''} onChange={v => update('monthlyGrossIncome', Number(v) || 0)} type="number" prefix="$" />
                    <Input label="Additional Monthly Income" value={current.additionalIncome || ''} onChange={v => update('additionalIncome', Number(v) || 0)} type="number" prefix="$" />
                    {Number(current.additionalIncome) > 0 && (
                      <Input label="Source of Additional Income" value={current.additionalIncomeSource} onChange={v => update('additionalIncomeSource', v)} />
                    )}
                  </div>
                  {current.monthlyRent > 0 && (current.monthlyGrossIncome > 0 || current.additionalIncome > 0) && (
                    <div className="bg-gray-800 rounded-lg p-3 mt-2">
                      <p className="text-xs text-gray-400">Income-to-Rent Ratio: <span className={`font-bold ${((current.monthlyGrossIncome + current.additionalIncome) / current.monthlyRent) >= 3 ? 'text-emerald-400' : ((current.monthlyGrossIncome + current.additionalIncome) / current.monthlyRent) >= 2 ? 'text-amber-400' : 'text-red-400'}`}>
                        {((current.monthlyGrossIncome + current.additionalIncome) / current.monthlyRent).toFixed(1)}x
                      </span> <span className="text-gray-600">(industry standard: 3x)</span></p>
                    </div>
                  )}
                </div>
              )}

              {/* Step: Rental History */}
              {step === 'rental' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-white mb-3">Rental History</h2>
                  <h3 className="text-xs font-semibold text-gray-400">Current Residence</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Current Address" value={current.currentAddress} onChange={v => update('currentAddress', v)} />
                    <Input label="Monthly Rent" value={current.currentRent || ''} onChange={v => update('currentRent', Number(v) || 0)} type="number" prefix="$" />
                    <Input label="Duration (months)" value={current.currentDuration || ''} onChange={v => update('currentDuration', Number(v) || 0)} type="number" />
                    <Input label="Reason for Leaving" value={current.reasonForLeaving} onChange={v => update('reasonForLeaving', v)} />
                    <Input label="Landlord Name" value={current.currentLandlordName} onChange={v => update('currentLandlordName', v)} />
                    <Input label="Landlord Phone" value={current.currentLandlordPhone} onChange={v => update('currentLandlordPhone', v)} type="tel" />
                  </div>
                  <h3 className="text-xs font-semibold text-gray-400 mt-4">Previous Residence</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Previous Address" value={current.previousAddress} onChange={v => update('previousAddress', v)} />
                    <Input label="Duration (months)" value={current.previousDuration || ''} onChange={v => update('previousDuration', Number(v) || 0)} type="number" />
                    <Input label="Landlord Name" value={current.previousLandlordName} onChange={v => update('previousLandlordName', v)} />
                    <Input label="Landlord Phone" value={current.previousLandlordPhone} onChange={v => update('previousLandlordPhone', v)} type="tel" />
                  </div>
                </div>
              )}

              {/* Step: Background */}
              {step === 'background' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-white mb-3">Background Check</h2>
                  <p className="text-xs text-gray-500 mb-3">Search Ohio court records and sex offender registry, then enter findings below.</p>
                  <div className="flex gap-2 mb-4">
                    <a href="https://fcr.courtclerk.org/cases" target="_blank" rel="noopener" className="text-[11px] px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500">Search Ohio Courts</a>
                    <a href="https://www.icrimewatch.net/index.php?AgencyID=55149" target="_blank" rel="noopener" className="text-[11px] px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white border border-gray-700">Sex Offender Registry</a>
                  </div>
                  <div className="space-y-3">
                    <Toggle label="Eviction History" value={current.evictionHistory} onChange={v => update('evictionHistory', v)} />
                    {current.evictionHistory && <Input label="Eviction Details" value={current.evictionDetails} onChange={v => update('evictionDetails', v)} />}
                    <Toggle label="Felony Conviction" value={current.felonyHistory} onChange={v => update('felonyHistory', v)} />
                    {current.felonyHistory && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 ml-4">
                        <Input label="Details" value={current.felonyDetails} onChange={v => update('felonyDetails', v)} />
                        <Input label="Years Ago" value={current.felonyYearsAgo || ''} onChange={v => update('felonyYearsAgo', Number(v) || 0)} type="number" />
                      </div>
                    )}
                    <Toggle label="Sex Offender Registry Match" value={current.sexOffender} onChange={v => update('sexOffender', v)} />
                  </div>
                  <h3 className="text-xs font-semibold text-gray-400 mt-4">Credit (if available)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Input label="Credit Score" value={current.creditScore || ''} onChange={v => update('creditScore', Number(v) || 0)} type="number" placeholder="e.g. 680" />
                    <Toggle label="Bankruptcy" value={current.bankruptcyHistory} onChange={v => update('bankruptcyHistory', v)} />
                    <Input label="Collections Count" value={current.collectionsCount || ''} onChange={v => update('collectionsCount', Number(v) || 0)} type="number" />
                  </div>
                </div>
              )}

              {/* Step: References */}
              {step === 'references' && (
                <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-white mb-3">Landlord Reference Checks</h2>
                  <p className="text-xs text-gray-500 mb-3">Call the landlords listed above and record their responses. Print reference forms for documentation.</p>
                  <div className="flex gap-2 mb-4">
                    {current.currentLandlordName && <button onClick={() => printReferenceForm(current, 'current')} className="text-[11px] px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white border border-gray-700">Print Current Landlord Form</button>}
                    {current.previousLandlordName && <button onClick={() => printReferenceForm(current, 'previous')} className="text-[11px] px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:text-white border border-gray-700">Print Previous Landlord Form</button>}
                  </div>

                  <h3 className="text-xs font-semibold text-gray-400">Current Landlord: {current.currentLandlordName || '(not provided)'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <RatingInput label="Overall Rating" value={current.currentLandlordRating} onChange={v => update('currentLandlordRating', v)} />
                    <Toggle label="Pays Rent On Time" value={current.currentPayOnTime ?? false} onChange={v => update('currentPayOnTime', v)} />
                    <Toggle label="Property Damage" value={current.currentPropertyDamage ?? false} onChange={v => update('currentPropertyDamage', v)} />
                    <Toggle label="Lease Violations" value={current.currentLeaseViolations ?? false} onChange={v => update('currentLeaseViolations', v)} />
                    <Toggle label="Would Rent Again" value={current.currentWouldRentAgain ?? false} onChange={v => update('currentWouldRentAgain', v)} />
                  </div>

                  <h3 className="text-xs font-semibold text-gray-400 mt-4">Previous Landlord: {current.previousLandlordName || '(not provided)'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <RatingInput label="Overall Rating" value={current.previousLandlordRating} onChange={v => update('previousLandlordRating', v)} />
                    <Toggle label="Pays Rent On Time" value={current.previousPayOnTime ?? false} onChange={v => update('previousPayOnTime', v)} />
                    <Toggle label="Would Rent Again" value={current.previousWouldRentAgain ?? false} onChange={v => update('previousWouldRentAgain', v)} />
                  </div>

                  <Input label="Additional Notes" value={current.notes} onChange={v => update('notes', v)} />
                </div>
              )}

              {/* Navigation */}
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-800">
                <button onClick={prevStep} disabled={stepIdx === 0} className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed">&larr; Back</button>
                <button onClick={handleSave} className="text-xs px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white">Save Draft</button>
                {stepIdx < STEPS.length - 1 ? (
                  <button onClick={nextStep} className="text-xs px-4 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500">Next &rarr;</button>
                ) : (
                  <button onClick={handleScreen} className="text-xs px-4 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-semibold">Run Screening</button>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Screening Result ────────────────────────────────────── */}
        {view === 'result' && result && (
          <>
            {/* Recommendation banner */}
            <div className={`rounded-xl p-4 sm:p-6 mb-4 border-2 ${result.recommendation === 'approve' ? 'bg-emerald-950/30 border-emerald-600' : result.recommendation === 'approve-conditional' ? 'bg-amber-950/30 border-amber-600' : 'bg-red-950/30 border-red-600'}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className={`text-xl sm:text-2xl font-bold ${result.recommendation === 'approve' ? 'text-emerald-400' : result.recommendation === 'approve-conditional' ? 'text-amber-400' : 'text-red-400'}`}>
                    {result.recommendation === 'approve' ? 'APPROVED' : result.recommendation === 'approve-conditional' ? 'CONDITIONAL APPROVAL' : 'DENIED'}
                  </h2>
                  <p className="text-sm text-gray-400 mt-1">{current.firstName} {current.lastName} &middot; {current.propertyAddress} &middot; {fmt(current.monthlyRent)}/mo</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-white tabular-nums">{result.percentage}%</p>
                  <p className="text-xs text-gray-500">{result.totalScore}/{result.maxScore} points</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              <button onClick={() => printScreeningReport(current, result)} className="text-[11px] px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500">Print Report</button>
              {result.recommendation === 'deny' && (
                <button onClick={() => printAdverseAction(current, result)} className="text-[11px] px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-500">Print Adverse Action Letter</button>
              )}
              <button onClick={() => editApplicant(current)} className="text-[11px] px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white">Edit Application</button>
            </div>

            {/* Scoring factors */}
            <div className="space-y-3 mb-4">
              {result.factors.map(f => (
                <div key={f.name} className="bg-gray-900 border border-gray-800 rounded-lg p-3 sm:p-4">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-semibold text-white">{f.name}</span>
                    <span className={`text-sm font-bold tabular-nums ${f.status === 'pass' ? 'text-emerald-400' : f.status === 'warn' ? 'text-amber-400' : 'text-red-400'}`}>{f.score}/{f.maxScore}</span>
                  </div>
                  <div className="bg-gray-800 rounded-full h-2 mb-1.5 overflow-hidden">
                    <div className={`h-full rounded-full ${f.status === 'pass' ? 'bg-emerald-500' : f.status === 'warn' ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${(f.score / f.maxScore) * 100}%` }} />
                  </div>
                  <p className="text-xs text-gray-500">{f.detail}</p>
                </div>
              ))}
            </div>

            {/* Flags */}
            {result.greenFlags.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 sm:p-4 mb-3">
                <h3 className="text-xs font-semibold text-emerald-400 mb-2">Positive Indicators</h3>
                {result.greenFlags.map((f, i) => <p key={i} className="text-xs text-gray-300 mb-1">&#10003; {f}</p>)}
              </div>
            )}
            {result.redFlags.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 sm:p-4 mb-3">
                <h3 className="text-xs font-semibold text-red-400 mb-2">Risk Factors</h3>
                {result.redFlags.map((f, i) => <p key={i} className="text-xs text-gray-300 mb-1">&#10007; {f}</p>)}
              </div>
            )}
            {result.conditions.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 sm:p-4 mb-3">
                <h3 className="text-xs font-semibold text-amber-400 mb-2">Conditions</h3>
                {result.conditions.map((c, i) => <p key={i} className="text-xs text-gray-300 mb-1">&#8226; {c}</p>)}
              </div>
            )}
            {result.ohioNotes.length > 0 && (
              <div className="bg-blue-950/30 border border-blue-800 rounded-lg p-3 sm:p-4">
                <h3 className="text-xs font-semibold text-blue-400 mb-2">Ohio Legal Notes</h3>
                {result.ohioNotes.map((n, i) => <p key={i} className="text-[11px] text-blue-300/80 mb-2">{n}</p>)}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

// ── Form Components ─────────────────────────────────────────────────────────

function Input({ label, value, onChange, type = 'text', prefix, placeholder, maxLength, className = '' }: {
  label: string; value: string | number; onChange: (v: string) => void; type?: string; prefix?: string; placeholder?: string; maxLength?: number; className?: string;
}) {
  return (
    <div className={className}>
      <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
      <div className="flex">
        {prefix && <span className="bg-gray-800 border border-r-0 border-gray-700 rounded-l-lg px-2 py-1.5 text-sm text-gray-500">{prefix}</span>}
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength}
          className={`flex-1 bg-gray-800 border border-gray-700 ${prefix ? 'rounded-r-lg' : 'rounded-lg'} px-3 py-1.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500`} />
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <div className={`w-8 h-5 rounded-full transition-colors relative ${value ? 'bg-blue-600' : 'bg-gray-700'}`} onClick={() => onChange(!value)}>
        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${value ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
      </div>
      <span className="text-xs text-gray-300">{label}</span>
    </label>
  );
}

function RatingInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="block text-[10px] text-gray-500 mb-1 uppercase tracking-wide">{label}</label>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5].map(n => (
          <button key={n} onClick={() => onChange(n)} className={`px-2 py-1 text-xs rounded ${value === n ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-500 hover:text-white'}`}>
            {n === 0 ? 'N/A' : n}
          </button>
        ))}
      </div>
    </div>
  );
}
