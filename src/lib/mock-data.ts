import { User, Client, Contract, WorkOrder, InspectionReport, Service } from './types';

export const MOCK_USERS: User[] = [
  { id: '1', name: 'Marco Rossi', email: 'marco.rossi@example.com', role: 'superadmin' },
  { id: '2', name: 'Laura Bianchi', email: 'laura.bianchi@example.com', role: 'capo area' },
  { id: '3', name: 'Giuseppe Verdi', email: 'giuseppe.verdi@example.com', role: 'consulente' },
  { id: '4', name: 'Sofia Neri', email: 'sofia.neri@example.com', role: 'ufficio' },
];

export const MOCK_CLIENTS: Client[] = [
  {
    id: 'c1',
    name: 'Tech Solutions SpA',
    vatNumber: 'IT12345678901',
    address: 'Via Roma 10, Milano',
    email: 'info@techsolutions.it',
    phone: '+39 02 1234567',
    contractIds: ['ctr1'],
  },
  {
    id: 'c2',
    name: 'Green Energy Ltd',
    vatNumber: 'IT98765432109',
    address: 'Piazza Dante 5, Torino',
    email: 'contact@greenenergy.com',
    phone: '+39 011 7654321',
    contractIds: ['ctr2'],
  },
];

export const MOCK_CONTRACTS: Contract[] = [
  {
    id: 'ctr1',
    clientId: 'c1',
    title: 'Software Development Agreement',
    status: 'active',
    type: 'Service Agreement',
    startDate: '2024-01-01',
    endDate: '2024-12-31',
    value: 150000,
    clauses: [
      'Confidentiality: The parties shall maintain strict confidentiality...',
      'Termination: Either party may terminate with 30 days notice.',
    ],
  },
  {
    id: 'ctr2',
    clientId: 'c2',
    title: 'Consultancy Service Contract',
    status: 'draft',
    type: 'NDA',
    startDate: '2024-03-01',
    endDate: '2024-09-01',
    value: 45000,
    clauses: [],
  },
];

export const MOCK_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'wo1',
    contractId: 'ctr1',
    title: 'Frontend Implementation Phase 1',
    status: 'in_progress',
    assignedTo: '3',
    dueDate: '2024-06-30',
  },
];

export const MOCK_REPORTS: InspectionReport[] = [
  {
    id: 'rep1',
    contractId: 'ctr1',
    workOrderId: 'wo1',
    date: '2024-05-15',
    inspectorId: '3',
    content: 'All systems operational. Minor bugs identified in the navigation module.',
    status: 'finalized',
  },
];

export const MOCK_SERVICES: Service[] = [
  {
    id: 's1',
    name: 'Audit Sicurezza Livello 1',
    price: 500,
    taxRate: 22,
    duration: '4 ore',
    type: 'visita ispettiva'
  },
  {
    id: 's2',
    name: 'Corso Antincendio Rischio Medio',
    price: 1200,
    taxRate: 22,
    duration: '8 ore',
    type: 'formazione'
  }
];
