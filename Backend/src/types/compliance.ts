export interface ComplianceData {
  year: number;
  cb_before: number;
  cb_after: number;
  banked: number;
  applied: number;
}

export interface ComplianceResponse {
  success: boolean;
  data: ComplianceData | null;
  error: string | null;
}

export interface BankingRequest {
  year: number;
}

