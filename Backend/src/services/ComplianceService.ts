import { ComplianceModel } from '../models/ComplianceModel';
import { ComplianceData } from '../types/compliance';

export class ComplianceService {
  static getComplianceByYear(year: number): ComplianceData {
    const record = ComplianceModel.ensureExists(year);
    return record;
  }
}

