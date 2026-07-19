/**
 * Generates the static QR Code value for patient check-in at a clinic.
 * Format: smiletech-checkin:{clinicId}
 * 
 * @param clinicId The UUID of the clinic
 * @returns The formatted string for QR Code scanning
 */
export function generateCheckinQrValue(clinicId: string): string {
  if (!clinicId) return '';
  const cleanId = clinicId.trim();
  if (!cleanId) return '';
  return `smiletech-checkin:${cleanId}`;
}
