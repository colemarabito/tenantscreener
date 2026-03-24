export interface Applicant {
  // Basic info
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  ssn4: string; // last 4 only — for record keeping, not credit check

  // Property applying for
  propertyAddress: string;
  monthlyRent: number;
  desiredMoveIn: string;

  // Income & Employment
  employer: string;
  jobTitle: string;
  employmentStartDate: string;
  monthlyGrossIncome: number;
  additionalIncome: number;
  additionalIncomeSource: string;
  selfEmployed: boolean;
  incomeVerified: boolean; // pay stub uploaded

  // Rental History
  currentAddress: string;
  currentLandlordName: string;
  currentLandlordPhone: string;
  currentRent: number;
  currentDuration: number; // months
  reasonForLeaving: string;
  previousAddress: string;
  previousLandlordName: string;
  previousLandlordPhone: string;
  previousDuration: number;

  // Landlord reference ratings (filled in after calling)
  currentLandlordRating: number; // 0 = not contacted, 1-5
  previousLandlordRating: number;
  currentPayOnTime: boolean | null;
  currentPropertyDamage: boolean | null;
  currentLeaseViolations: boolean | null;
  currentWouldRentAgain: boolean | null;
  previousPayOnTime: boolean | null;
  previousWouldRentAgain: boolean | null;

  // Background
  evictionHistory: boolean;
  evictionDetails: string;
  felonyHistory: boolean;
  felonyDetails: string;
  felonyYearsAgo: number;
  sexOffender: boolean;

  // Credit (user-entered, not pulled)
  creditScore: number; // 0 = not provided
  bankruptcyHistory: boolean;
  collectionsCount: number;

  // Other
  occupants: number;
  pets: boolean;
  petDetails: string;
  smoker: boolean;
  vehicleCount: number;

  // Internal
  id: string;
  createdAt: string;
  notes: string;
}

export interface ScoreFactor {
  name: string;
  score: number;
  maxScore: number;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface ScreeningResult {
  totalScore: number;
  maxScore: number;
  percentage: number;
  recommendation: 'approve' | 'approve-conditional' | 'deny';
  factors: ScoreFactor[];
  redFlags: string[];
  greenFlags: string[];
  conditions: string[];
  ohioNotes: string[];
}

export function emptyApplicant(): Applicant {
  return {
    firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '', ssn4: '',
    propertyAddress: '', monthlyRent: 0, desiredMoveIn: '',
    employer: '', jobTitle: '', employmentStartDate: '', monthlyGrossIncome: 0,
    additionalIncome: 0, additionalIncomeSource: '', selfEmployed: false, incomeVerified: false,
    currentAddress: '', currentLandlordName: '', currentLandlordPhone: '', currentRent: 0,
    currentDuration: 0, reasonForLeaving: '', previousAddress: '', previousLandlordName: '',
    previousLandlordPhone: '', previousDuration: 0,
    currentLandlordRating: 0, previousLandlordRating: 0,
    currentPayOnTime: null, currentPropertyDamage: null, currentLeaseViolations: null,
    currentWouldRentAgain: null, previousPayOnTime: null, previousWouldRentAgain: null,
    evictionHistory: false, evictionDetails: '', felonyHistory: false, felonyDetails: '',
    felonyYearsAgo: 0, sexOffender: false,
    creditScore: 0, bankruptcyHistory: false, collectionsCount: 0,
    occupants: 1, pets: false, petDetails: '', smoker: false, vehicleCount: 0,
    id: '', createdAt: '', notes: '',
  };
}
