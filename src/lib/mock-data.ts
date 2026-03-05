import { User, Client, Contract, WorkOrder, InspectionReport, Service, InspectionSettings } from './types';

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
    id: 'PRT-2024-001',
    clientId: 'c1',
    title: 'Adeguamento 81/08',
    status: 'active',
    type: 'Nuovo Contratto',
    startDate: '2024-01-01',
    endDate: '2024-12-31',
    value: 1500,
    clauses: [
      'Confidentiality: The parties shall maintain strict confidentiality...',
      'Termination: Either party may terminate with 30 days notice.',
    ],
    paymentStatus: 'saldato'
  },
  {
    id: 'PRT-2024-002',
    clientId: 'c2',
    title: 'Rinnovo Consulenza Annuale',
    status: 'draft',
    type: 'Rinnovo Contratto',
    startDate: '2024-03-01',
    endDate: '2024-09-01',
    value: 2450,
    clauses: [],
    paymentStatus: 'parziale'
  },
  {
    id: 'PRT-2024-003',
    clientId: 'c1',
    title: 'Visita Ispettiva Trimestrale',
    status: 'active',
    type: 'Visita Ispettiva',
    startDate: '2024-05-01',
    endDate: '2024-05-01',
    value: 450,
    clauses: [],
    paymentStatus: 'non_saldato'
  },
];

export const MOCK_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'wo1',
    contractId: 'PRT-2024-001',
    title: 'Frontend Implementation Phase 1',
    status: 'in_progress',
    assignedTo: '3',
    dueDate: '2024-06-30',
  },
];

export const MOCK_REPORTS: InspectionReport[] = [
  {
    id: 'rep1',
    contractId: 'PRT-2024-001',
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
    type: 'visita ispettiva',
    category: 'Sicurezza sul Lavoro',
    subcategory: 'Audit'
  },
  {
    id: 's2',
    name: 'Corso Antincendio Rischio Medio',
    price: 1200,
    taxRate: 22,
    duration: '8 ore',
    type: 'formazione',
    category: 'Sicurezza sul Lavoro',
    subcategory: 'Antincendio'
  }
];

export const MOCK_INSPECTION_SETTINGS: InspectionSettings = {
  tamponi: [
    { id: 't1', name: 'Carica Batterica Totale (CBT)' },
    { id: 't2', name: 'Listeria monocytogenes' },
    { id: 't3', name: 'Salmonella spp.' },
    { id: 't4', name: 'Enterobatteriacee' },
  ],
  acqua: [
    { id: 'w1', name: 'Potabilità Chimica' },
    { id: 'w2', name: 'Potabilità Microbiologica' },
    { id: 'w3', name: 'Legionella pneumophila' },
  ],
  alimenti: [
    { id: 'f1', name: 'Ricerca Salmonella' },
    { id: 'f2', name: 'Ricerca Listeria' },
    { id: 'f3', name: 'Escherichia coli' },
    { id: 'f4', name: 'Stafilococchi coagulasi positivi' },
  ]
};
