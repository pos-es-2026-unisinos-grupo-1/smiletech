import { SetMetadata } from '@nestjs/common';

export const ALLOW_PATIENT_KEY = 'allowPatient';
export const AllowPatient = () => SetMetadata(ALLOW_PATIENT_KEY, true);
