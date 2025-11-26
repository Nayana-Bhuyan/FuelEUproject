import { ComplianceModel } from '../models/ComplianceModel';
import { ComplianceData } from '../types/compliance';

export class BankingService {
  /**
   * Bank surplus compliance balance
   * If cb_before > 0, add cb_before to banked and set cb_after = 0
   */
  static bank(year: number): ComplianceData {
    const record = ComplianceModel.ensureExists(year);

    if (record.cb_before <= 0) {
      throw new Error('Cannot bank: cb_before must be greater than 0');
    }

    const updated: ComplianceData = {
      year: record.year,
      cb_before: record.cb_before,
      cb_after: 0,
      banked: record.banked + record.cb_before,
      applied: record.applied,
    };

    return ComplianceModel.update(updated);
  }

  /**
   * Apply banked credits to offset deficit
   * If there is a deficit (cb_before < 0) AND banked > 0:
   *   - applied = min(abs(cb_before), banked)
   *   - cb_after = cb_before + applied
   *   - banked -= applied
   */
  static apply(year: number): ComplianceData {
    const record = ComplianceModel.ensureExists(year);

    if (record.banked <= 0) {
      throw new Error('Cannot apply: banked must be greater than 0');
    }

    if (record.cb_before >= 0) {
      throw new Error('Cannot apply: cb_before must be less than 0 (deficit required)');
    }

    const deficit = Math.abs(record.cb_before);
    const applied = Math.min(deficit, record.banked);
    const newBanked = record.banked - applied;
    const newCbAfter = record.cb_before + applied;

    const updated: ComplianceData = {
      year: record.year,
      cb_before: record.cb_before,
      cb_after: newCbAfter,
      banked: newBanked,
      applied: record.applied + applied,
    };

    return ComplianceModel.update(updated);
  }
}

