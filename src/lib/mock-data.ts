
import { User, Client, Contract, WorkOrder, InspectionReport, Service, InspectionSettings } from './types';

export const MOCK_USERS: User[] = [
  { id: 'admin-1', name: 'Vinsystem Admin', email: 'vinsystem@chemichal.net', role: 'superadmin' },
  { id: '1', name: 'Marco Rossi', email: 'marco.rossi@example.com', password: 'password123', role: 'superadmin' },
  { id: '2', name: 'Laura Bianchi', email: 'laura.bianchi@example.com', password: 'password123', role: 'capo area' },
  { id: '3', name: 'Giuseppe Verdi', email: 'giuseppe.verdi@example.com', password: 'password123', role: 'consulente' },
  { id: '4', name: 'Sofia Neri', email: 'sofia.neri@example.com', password: 'password123', role: 'ufficio' },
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
