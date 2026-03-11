
import { User, Client, Contract, WorkOrder, InspectionReport, Service, InspectionSettings } from './types';

export const MOCK_USERS: User[] = [
  { id: 'admin-primary', name: 'Superadmin Vinsystem', email: 'vinsystem@chemichal.net', role: 'superadmin', canViewSchedule: true },
];

export const MOCK_CLIENTS: Client[] = [];
export const MOCK_CONTRACTS: Contract[] = [];
export const MOCK_WORK_ORDERS: WorkOrder[] = [];
export const MOCK_REPORTS: InspectionReport[] = [];
export const MOCK_SERVICES: Service[] = [];
export const MOCK_INSPECTION_SETTINGS: InspectionSettings = {
  tamponi: [],
  acqua: [],
  alimenti: []
};
