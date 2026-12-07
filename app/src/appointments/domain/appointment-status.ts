export function occupiesSchedule(status: string): boolean {
  return status !== 'CANCELLED';
}
